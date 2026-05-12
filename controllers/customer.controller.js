import TopUpRequest from "../models/top-up.model.js";
import User from "../models/user.model.js";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import Booking from "../models/booking.model.js";
import ScheduleBlock from "../models/schedule-block.model.js";
import TherapistProfile from "../models/therapist-profile.model.js";
import mongoose from "mongoose";
import Transaction from "../models/transaction.model.js";
import Review from "../models/review.model.js";
import { createBookingStatusEmail } from "../utils/email-templates.js";
import { sendStatusEmail } from "../utils/send-email.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// @desc    Get customer profile & address book
// @route   GET /api/customer/profile
export const getProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select("-password");
    res.status(200).json({ success: true, data: user });
  } catch (error) {
    next(error);
  }
};

// @desc    Update personal info
// @route   PATCH /api/customer/profile
export const updateProfile = async (req, res, next) => {
  try {
    const { firstName, lastName, phoneNumber, email } = req.body;

    const user = await User.findByIdAndUpdate(req.user._id, {
      firstName,
      lastName,
      phoneNumber,
      email,
    }).select("-password");

    res.status(200).json({
      success: true,
      message: "Profile has been updated successfully!",
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Submit a top-up request
// @route   POST /api/customer/topup
export const requestTopUp = async (req, res, next) => {
  try {
    const { amount, referenceNumber } = req.body;

    // 1. Check if a file was uploaded
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please upload a proof of payment image.",
      });
    }

    // 2. Prevent duplicate reference numbers
    const existingRequest = await TopUpRequest.findOne({ referenceNumber });
    if (existingRequest) {
      return res.status(400).json({
        success: false,
        message: "This reference number has already been submitted.",
      });
    }

    // 3. Create the request
    const topUp = await TopUpRequest.create({
      customerId: req.user._id,
      amount,
      referenceNumber,
      proofImageUrl: req.file.path, // Path provided by multer
      status: "pending",
    });

    res.status(201).json({
      success: true,
      message: "Top-up request submitted. Please wait for admin approval.",
      data: topUp,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all top-up requests for the logged-in customer
// @route   GET /api/customer/topup
export const getMyTopUpRequests = async (req, res, next) => {
  try {
    const requests = await TopUpRequest.find({ customerId: req.user._id }).sort(
      "-createdAt",
    );

    res.status(200).json({
      success: true,
      count: requests.length,
      data: requests,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Securely view my own top-up proof image
// @route   GET /api/customer/topup/file/:requestId
export const getTopUpFile = async (req, res, next) => {
  try {
    const request = await TopUpRequest.findOne({
      _id: req.params.requestId,
      customerId: req.user._id, // Security: Ensure it's theirs
    });

    if (!request || !request.proofImageUrl) {
      return res
        .status(404)
        .json({ success: false, message: "File not found" });
    }

    const filePath = path.join(__dirname, "..", request.proofImageUrl);

    if (!fs.existsSync(filePath)) {
      return res
        .status(404)
        .json({ success: false, message: "File does not exist on server" });
    }

    res.sendFile(filePath);
  } catch (error) {
    next(error);
  }
};

// @desc    Get all my bookings (History)
// @route   GET /api/customer/bookings
export const getMyBookings = async (req, res, next) => {
  try {
    const bookings = await Booking.find({ customerId: req.user._id })
      .populate("therapistId", "firstName lastName")
      .sort("-createdAt");

    // Calculate active counts (pending or confirmed)
    const activeCount = bookings.filter((b) =>
      ["pending", "confirmed"].includes(b.status),
    ).length;

    res.status(200).json({
      success: true,
      activeCount, // Helpful for showing a badge in the UI
      count: bookings.length,
      data: bookings,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all my bookings (History)
// @route   GET /api/customer/bookings/history
export const getBookingHistory = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const page = parseInt(req.query.page) || 1;
    const limit = 10;
    const skip = (page - 1) * limit;

    // 1. Fetch Bookings
    const history = await Booking.find({
      customerId: userId,
      status: { $in: ["completed", "cancelled", "rejected"] },
    })
      .sort({ "schedule.date": -1 })
      .populate("therapistId", "firstName lastName profileUrl")
      .skip(skip)
      .limit(limit);

    const total = await Booking.countDocuments({
      customerId: userId,
      status: { $in: ["completed", "cancelled", "rejected"] },
    });

    const bookingIds = history.map((b) => b._id);

    // 2. Fetch associated Reviews
    const reviews = await Review.find({
      bookingId: { $in: bookingIds },
    });

    // 3. Create a map for O(1) lookup
    // Key: bookingId (string), Value: the review object
    const reviewsMap = reviews.reduce((acc, review) => {
      acc[review.bookingId.toString()] = review;
      return acc;
    }, {});

    // 4. Merge data
    const formattedHistory = history.map((booking) => {
      const review = reviewsMap[booking._id.toString()] || null;

      return {
        ...booking._doc,
        isReviewed: !!review,
        review: review, // Returns null if no review exists, otherwise the full object
      };
    });

    res.status(200).json({
      success: true,
      data: formattedHistory,
      pagination: {
        total,
        page,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single booking details
// @route   GET /api/customer/bookings/:id
export const getBookingDetails = async (req, res, next) => {
  try {
    const booking = await Booking.findOne({
      _id: req.params.id,
      customerId: req.user._id,
    }).populate("therapistId", "firstName lastName phoneNumber");

    if (!booking) {
      return res
        .status(404)
        .json({ success: false, message: "Booking not found" });
    }

    // Add the Google Maps link for the customer's reference
    const b = booking.toObject();
    if (b.location && b.location.coordinates) {
      const [lng, lat] = b.location.coordinates;
      b.googleMapsUrl = `http://googleusercontent.com/maps.google.com/4${lat},${lng}`;
    }

    res.status(200).json({ success: true, data: b });
  } catch (error) {
    next(error);
  }
};

// @desc    Get counts of upcoming/active sessions only
// @route   GET /api/customer/bookings/counts
export const getBookingCounts = async (req, res, next) => {
  try {
    const counts = await Booking.aggregate([
      { $match: { customerId: new mongoose.Types.ObjectId(req.user._id) } },
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
        },
      },
    ]);

    // Format the aggregation into a readable object
    const stats = {
      upcoming: 0,
      completed: 0,
      cancelled: 0,
    };

    counts.forEach((item) => {
      if (["pending", "confirmed"].includes(item._id))
        stats.upcoming += item.count;
      if (item._id === "completed") stats.completed = item.count;
      if (item._id === "cancelled") stats.cancelled = item.count;
    });

    res.status(200).json({ success: true, data: stats });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new booking
// @route   POST /api/customer/bookings
export const createBooking = async (req, res, next) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { therapistId, service, schedule, location, totalAmount } = req.body;

    // --- FIX: TIMEZONE & DATE HANDLING ---
    // We parse the date string (e.g., "2026-05-06") manually to avoid
    // the Date constructor treating it as local time and shifting it.
    const [year, month, day] = schedule.date.split("-").map(Number);
    const bookingDate = new Date(Date.UTC(year, month - 1, day, 0, 0, 0));

    // 1. Verify Therapist
    const therapist = await TherapistProfile.findOne({
      userId: therapistId,
    })
      .populate("userId", "firstName lastName email")
      .session(session);
    if (!therapist || !therapist.isVerified || !therapist.isAcceptingBookings) {
      throw new Error("Therapist is currently unavailable.");
    }

    // 2. Check Customer Wallet
    const customer = await User.findById(req.user._id).select("firstName lastName walletBalance").session(session);
    if (customer.walletBalance < totalAmount) {
      throw new Error("Insufficient wallet balance.");
    }

    // 3. Check for Schedule Conflicts
    // We check using the UTC-normalized bookingDate
    const existingBlock = await ScheduleBlock.findOne({
      therapistId,
      date: bookingDate,
      startTime: schedule.startTime,
    })
    .session(session);

    if (existingBlock) {
      throw new Error("This time slot was just taken. Please choose another.");
    }

    // 4. Calculate End Time
    const [hours, minutes] = schedule.startTime.split(":").map(Number);
    const dateHelper = new Date();
    dateHelper.setHours(hours, minutes + (service?.duration || 60), 0, 0);
    const endTime = `${String(dateHelper.getHours()).padStart(2, "0")}:${String(dateHelper.getMinutes()).padStart(2, "0")}`;

    // 5. Create the Booking
    const [newBooking] = await Booking.create(
      [
        {
          customerId: req.user._id,
          therapistId,
          service,
          schedule: {
            date: bookingDate, // Saved as UTC Midnight
            startTime: schedule.startTime,
          },
          location,
          totalAmount,
          paymentStatus: "locked",
          status: "pending",
        },
      ],
      { session },
    );

    // 6. Create the Schedule Block
    await ScheduleBlock.create(
      [
        {
          therapistId,
          date: bookingDate,
          startTime: schedule.startTime,
          endTime,
          type: "booking",
          bookingId: newBooking._id,
        },
      ],
      { session },
    );

    // 7. Atomic Wallet Deduction
    customer.walletBalance -= totalAmount;
    await customer.save({ session });

    const customerFullName = `${customer.firstName} ${customer.lastName}`;
    const therapistFullName = `${therapist.userId.firstName} ${therapist.userId.lastName}`;

    const customerEmail = createBookingStatusEmail({
      type: "booking_created",
      recipientName: customerFullName,
      therapistName: therapistFullName,
      serviceName: service.name,
      bookingDate: bookingDate,
      startTime: schedule.startTime,
      amount: totalAmount,
    });

    await sendStatusEmail({
      email: therapist.userId.email,
      subject: customerEmail.subject,
      html: customerEmail.html,
    });

    await session.commitTransaction();

    res.status(201).json({
      success: true,
      message: "Booking confirmed and funds locked.",
      data: newBooking,
    });
  } catch (error) {
    await session.abortTransaction();
    res.status(400).json({ success: false, message: error.message });
  } finally {
    session.endSession();
  }
};

// @desc    Cancel a booking and refund wallet
// @route   PATCH /api/customer/bookings/:id/cancel
export const cancelBooking = async (req, res, next) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const booking = await Booking.findOne({
      _id: req.params.id,
      customerId: req.user._id,
    })
    .populate("therapistId", "firstName lastName email")
    .session(session);

    if (!booking) {
      return res
        .status(404)
        .json({ success: false, message: "Booking not found" });
    }

    // 1. Prevent cancellation of completed or already cancelled bookings
    if (booking.status === "completed") {
      return res
        .status(400)
        .json({ message: "Cannot cancel a completed booking." });
    }
    if (booking.status === "cancelled") {
      return res.status(400).json({ message: "Booking is already cancelled." });
    }

    // 2. Update Booking Status
    booking.status = "cancelled";
    booking.paymentStatus = "refunded";
    await booking.save({ session });

    // 3. Remove the Schedule Block to free up the therapist's time
    await ScheduleBlock.findOneAndDelete({ bookingId: booking._id }).session(
      session,
    );

    // 4. Refund the Customer Wallet
    const customer = await User.findById(req.user._id).session(session);
    customer.walletBalance += booking.totalAmount;
    await customer.save({ session });

    // 5. Create a Transaction record for the refund
    await Transaction.create(
      [
        {
          userId: req.user._id,
          type: "refund",
          amount: booking.totalAmount,
          status: "completed",
          bookingId: booking._id,
          externalRef: `REFUND-${booking._id.toString().slice(-6)}`,
        },
      ],
      { session },
    );

    const customerFullName = `${customer.firstName} ${customer.lastName}`;
    const therapistFullName = `${booking.therapistId.firstName} ${booking.therapistId.lastName}`;

    const customerEmail = createBookingStatusEmail({
      type: "customer_cancelled",
      recipientName: customerFullName,
      therapistName: therapistFullName,
      serviceName: booking.service.name,
      bookingDate: booking.schedule.date,
      startTime: booking.schedule.startTime,
      amount: booking.totalAmount,
    });

    await sendStatusEmail({
      email: booking.therapistId.email,
      subject: customerEmail.subject,
      html: customerEmail.html,
    });

    await session.commitTransaction();
    session.endSession();

    res.status(200).json({
      success: true,
      message: "Booking cancelled. Funds have been returned to your wallet.",
      newBalance: customer.walletBalance,
    });
  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    next(error);
  }
};

// @desc    Customer marks booking as done (Releases funds to therapist)
// @route   PATCH /api/customer/bookings/:id/complete
export const completeBooking = async (req, res, next) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const booking = await Booking.findOne({
      _id: req.params.id,
      customerId: req.user._id,
      status: "confirmed",
    })
    .populate("customerId", "firstName lastName email")
    .session(session);

    if (!booking) {
      return res
        .status(404)
        .json({ success: false, message: "Active booking not found." });
    }

    // 1. Update Booking and Payment Status
    booking.status = "completed";
    booking.paymentStatus = "released";
    await booking.save({ session });

    // 2. Calculate Commission (e.g., 10%)
    const commissionRate = 0.1;
    const commission = booking.totalAmount * commissionRate;
    const therapistEarnings = booking.totalAmount - commission;

    // 3. Transfer funds to Therapist Wallet
    const therapist = await User.findById(booking.therapistId).session(session);
    therapist.walletBalance += therapistEarnings;
    await therapist.save({ session });

    // 4. Create Transaction record for the Therapist
    await Transaction.create(
      [
        {
          userId: booking.therapistId,
          type: "payment",
          amount: booking.totalAmount,
          commission: commission,
          status: "completed",
          bookingId: booking._id,
          externalRef: `EARN-${booking._id.toString().slice(-6)}`,
        },
      ],
      { session },
    );

    const customerFullName = `${booking.customerId.firstName} ${booking.customerId.lastName}`;
    const therapistFullName = `${therapist.firstName} ${therapist.lastName}`;

    const customerEmail = createBookingStatusEmail({
      type: "booking_completed",
      recipientName: customerFullName,
      therapistName: therapistFullName,
      serviceName: booking.service.name,
      bookingDate: booking.schedule.date,
      startTime: booking.schedule.startTime,
      amount: booking.totalAmount,
    });

    await sendStatusEmail({
      email: therapist.email,
      subject: customerEmail.subject,
      html: customerEmail.html,
    });

    await session.commitTransaction();
    session.endSession();

    res.status(200).json({
      success: true,
      message: "Service marked as completed. Payment released to therapist.",
    });
  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    next(error);
  }
};

// @desc    Create or Update a review for a completed booking
// @route   POST /api/customer/reviews
export const upsertReview = async (req, res, next) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { bookingId, rating, comment } = req.body;

    // 1. Verify the booking belongs to the customer and is COMPLETED
    const booking = await Booking.findOne({
      _id: bookingId,
      customerId: req.user._id,
      status: "completed",
    }).session(session);

    if (!booking) {
      return res.status(400).json({
        success: false,
        message: "You can only review completed bookings.",
      });
    }

    // 2. Upsert the review (Update if exists, Create if not)
    const review = await Review.findOneAndUpdate(
      { bookingId: bookingId, customerId: req.user._id },
      {
        therapistId: booking.therapistId,
        rating,
        comment,
      },
      { returnDocument: "after", upsert: true, runValidators: true, session },
    );

    // 3. Recalculate Therapist Average Rating
    const stats = await Review.aggregate([
      { $match: { therapistId: booking.therapistId } },
      {
        $group: {
          _id: "$therapistId",
          avgRating: { $avg: "$rating" },
          count: { $sum: 1 },
        },
      },
    ]).session(session);

    if (stats.length > 0) {
      await TherapistProfile.findOneAndUpdate(
        { userId: booking.therapistId },
        {
          ratingAverage: stats[0].avgRating.toFixed(1),
          totalReviews: stats[0].count,
        },
        { session },
      );
    }

    await session.commitTransaction();
    session.endSession();

    res.status(201).json({
      success: true,
      message: "Review submitted successfully.",
      data: review,
    });
  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    next(error);
  }
};

// @desc    Get review details for a specific booking
// @route   GET /api/customer/reviews/booking/:bookingId
export const getReviewByBooking = async (req, res, next) => {
  try {
    const review = await Review.findOne({
      bookingId: req.params.bookingId,
      customerId: req.user._id, // Security: Ensure they own the review
    });

    if (!review) {
      return res.status(404).json({
        success: false,
        message: "No review found for this booking.",
      });
    }

    res.status(200).json({
      success: true,
      data: review,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get therapist details and schedule
// @route   GET /api/customer/therapist-details/:id
export const getTherapistBookingDetails = async (req, res) => {
  try {
    const { id } = req.params; // therapist userId
    const LEAD_TIME_HOURS = 2;
    const START_HOUR = 9;
    const END_HOUR = 20;

    // 1. Fetch Therapist Profile & Services
    const therapist = await TherapistProfile.findOne({ userId: id }).populate(
      "userId",
      "firstName lastName profileUrl",
    );

    if (!therapist) {
      return res
        .status(404)
        .json({ success: false, message: "Therapist not found" });
    }

    // 2. Fetch all blocks for the next 14 days
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const fourteenDaysLater = new Date(today);
    fourteenDaysLater.setDate(today.getDate() + 14);

    const blocks = await ScheduleBlock.find({
      therapistId: id,
      date: { $gte: today, $lte: fourteenDaysLater },
    });

    // 3. Generate the Bookable Matrix
    const scheduleMatrix = [];
    const now = new Date();

    for (let i = 0; i < 14; i++) {
      const currentDate = new Date(today);
      currentDate.setHours(12, 0, 0, 0);
      currentDate.setDate(today.getDate() + i);
      const dateString = currentDate.toISOString().split("T")[0];

      const daySlots = [];
      for (let hour = START_HOUR; hour <= END_HOUR; hour++) {
        const timeString = `${String(hour).padStart(2, "0")}:00`;

        // Construct a full Date object for this specific slot to check Lead Time
        const slotDateTime = new Date(currentDate);
        slotDateTime.setHours(hour, 0, 0, 0);

        // Check 1: Is it in the past or within Lead Time?
        const leadTimeLimit = new Date(
          now.getTime() + LEAD_TIME_HOURS * 60 * 60 * 1000,
        );
        const isTooSoon = slotDateTime < leadTimeLimit;

        // Check 2: Is it blocked in DB?
        const isBlocked = blocks.some(
          (block) =>
            block.date.toISOString().split("T")[0] === dateString &&
            block.startTime === timeString,
        );

        daySlots.push({
          time: timeString,
          isAvailable: !isTooSoon && !isBlocked,
          reason: isTooSoon ? "Lead Time" : isBlocked ? "Occupied" : null,
        });
      }

      scheduleMatrix.push({
        date: dateString,
        displayDate: currentDate.toLocaleDateString("en-PH", {
          weekday: "short",
          month: "short",
          day: "numeric",
        }),
        slots: daySlots,
      });
    }

    res.status(200).json({
      success: true,
      therapist,
      scheduleMatrix,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get customer transactions
// @route   GET /api/customer/transactions
export const getMyTransactions = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const transactions = await Transaction.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("bookingId", "service.name"); // Optional: show service name in ledger

    const total = await Transaction.countDocuments({ userId: req.user._id });

    res.status(200).json({
      success: true,
      data: transactions,
      pagination: {
        total,
        page,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get customer overview
// @route   GET /api/customer/overview
export const getCustomerDashboardOverview = async (req, res, next) => {
  try {
    const userId = req.user._id;

    // 1. Get User Profile (Wallet & Meta)
    const user = await User.findById(userId).select(
      "firstName walletBalance profileUrl",
    );

    // 2. Get Upcoming Bookings (Pending or Confirmed)
    const upcomingBookings = await Booking.find({
      customerId: userId,
      status: { $in: ["pending", "confirmed"] },
    })
      .sort({ "schedule.date": 1 })
      .populate("therapistId", "firstName profileUrl"); // To show who they booked

    // 3. Get Recent Transactions (Just the top 5 for the mini-ledger)
    const recentTransactions = await Transaction.find({ userId })
      .sort({ createdAt: -1 })
      .limit(5);

    res.status(200).json({
      success: true,
      data: {
        user,
        upcomingBookings,
        recentTransactions,
      },
    });
  } catch (error) {
    next(error);
  }
};
