import { Parser } from "json2csv";
import TherapistProfile from "../models/therapist-profile.model.js";
import Transaction from "../models/transaction.model.js";
import User from "../models/user.model.js";
import Booking from "../models/booking.model.js";
import mongoose from "mongoose";
import { deleteUploadedFileAsync } from "../middlewares/upload.middleware.js";
import { createBookingStatusEmail } from "../utils/email-templates.js";
import { sendStatusEmail } from "../utils/send-email.js";
import ScheduleBlock from "../models/schedule-block.model.js";

// @desc    Get current therapist profile
// @route   GET /api/therapist/profile
export const getMyProfile = async (req, res, next) => {
  try {
    // req.user.id comes from the 'protect' middleware
    const profile = await TherapistProfile.findOne({
      userId: req.user._id,
    }).populate(
      "userId",
      "firstName lastName email status walletBalance, phoneNumber profileUrl addresses",
    );

    if (!profile) {
      return res
        .status(404)
        .json({ success: false, message: "Profile not found" });
    }

    res.status(200).json({ success: true, data: profile });
  } catch (error) {
    next(error);
  }
};

// @desc    Update profile and toggle working status
// @route   PATCH /api/therapist/profile
export const updateMyProfile = async (req, res, next) => {
  // 1. Start a Session for the Transaction
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const {
      bio,
      specialties,
      experience,
      availability,
      isAcceptingBookings,
      firstName,
      lastName,
      phoneNumber,
    } = req.body;

    // --- PART A: Update User Model ---
    const userUpdateData = {};
    if (firstName) userUpdateData.firstName = firstName;
    if (lastName) userUpdateData.lastName = lastName;
    if (phoneNumber) userUpdateData.phoneNumber = phoneNumber;

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      { $set: userUpdateData },
      { session, returnDocument: "after", runValidators: true },
    );

    if (!updatedUser) {
      throw new Error("User account not found");
    }

    // --- PART B: Update TherapistProfile Model ---
    const therapistUpdateData = {};

    if (bio !== undefined) therapistUpdateData.bio = bio;
    if (specialties) therapistUpdateData.specialties = specialties;
    if (experience) therapistUpdateData.experience = experience;
    if (availability) therapistUpdateData.availability = availability;
    if (isAcceptingBookings !== undefined) {
      therapistUpdateData.isAcceptingBookings = isAcceptingBookings;
    }

    // Only check when trying to enable bookings
    if (isAcceptingBookings === true) {
      const existingProfile = await TherapistProfile.findOne(
        { userId: req.user._id },
        "isVerified",
        { session },
      );

      if (!existingProfile?.isVerified) {
        throw new Error(
          "Therapist must be verified before accepting bookings.",
        );
      }
    }

    const profile = await TherapistProfile.findOneAndUpdate(
      { userId: req.user._id },
      { $set: therapistUpdateData },
      { session, returnDocument: "after", runValidators: true },
    );

    // 2. Commit the changes
    await session.commitTransaction();
    session.endSession();

    res.status(200).json({
      success: true,
      message: "Profile and Account updated successfully",
      data: {
        user: updatedUser,
        therapist: profile,
      },
    });
  } catch (error) {
    // 3. Rollback if anything goes wrong
    await session.abortTransaction();
    session.endSession();
    next(error);
  }
};

// @desc    Get therapist transaction history
// @route   GET /api/therapist/transactions
export const getMyTransactions = async (req, res, next) => {
  try {
    const { type, status, startDate, endDate } = req.query;

    const query = { userId: req.user._id };

    if (type) query.type = type;
    if (status) query.status = status;
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }

    const transactions = await Transaction.find(query)
      .sort("-createdAt")
      .populate("bookingId", "service schedule");

    res.status(200).json({
      success: true,
      count: transactions.length,
      data: transactions,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Export transactions to CSV
// @route   GET /api/therapist/transactions/export
export const exportTransactionsCSV = async (req, res, next) => {
  try {
    const transactions = await Transaction.find({ userId: req.user.id }).sort(
      "-createdAt",
    );

    if (!transactions.length) {
      return res
        .status(404)
        .json({ success: false, message: "No transactions to export" });
    }

    const fields = [
      { label: "Date", value: (row) => row.createdAt.toLocaleDateString() },
      { label: "Type", value: "type" },
      { label: "Amount", value: "amount" },
      { label: "Commission", value: "commission" },
      { label: "Status", value: "status" },
      { label: "Reference", value: "externalRef" },
    ];

    const json2csvParser = new Parser({ fields });
    const csv = json2csvParser.parse(transactions);

    res.header("Content-Type", "text/csv");
    res.attachment(
      `earnings_report_${new Date().toISOString().split("T")[0]}.csv`,
    );
    return res.send(csv);
  } catch (error) {
    next(error);
  }
};

// @desc    Request a withdrawal (Payout)
// @route   POST /api/therapist/withdraw
export const requestWithdrawal = async (req, res, next) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { amount, bankDetails } = req.body; // bankDetails: { accountName, accountNumber, bankName }

    // 1. Basic Validation
    if (amount < 500) {
      // Example minimum withdrawal
      return res
        .status(400)
        .json({ success: false, message: "Minimum withdrawal is 500 PHP." });
    }

    // 2. Check current balance
    const user = await User.findById(req.user._id).session(session);
    if (user.walletBalance < amount) {
      return res
        .status(400)
        .json({ success: false, message: "Insufficient balance." });
    }

    // 3. Deduct from wallet immediately (Lock the funds)
    user.walletBalance -= amount;
    await user.save({ session });

    // 4. Create a Payout Transaction
    const transaction = await Transaction.create(
      [
        {
          userId: req.user._id,
          type: "payout",
          amount: amount,
          status: "pending",
          externalRef: `PAYOUT-${bankDetails.bankName}-${bankDetails.accountNumber.slice(-4)}`,
        },
      ],
      { session },
    );

    await session.commitTransaction();
    session.endSession();

    res.status(200).json({
      success: true,
      message:
        "Withdrawal request submitted. Funds are currently on hold for review.",
      newBalance: user.walletBalance,
    });
  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    next(error);
  }
};

// @desc    Get upcoming confirmed bookings
// @route   GET /api/therapist/bookings/upcoming
export const getUpcomingBookings = async (req, res, next) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const bookings = await Booking.find({
      therapistId: req.user._id,
      status: { $in: ["pending", "confirmed"] },
      "schedule.date": { $gte: today },
    })
      .populate("customerId", "firstName lastName phoneNumber")
      .sort("schedule.date schedule.startTime");

    // Add a helper field for Google Maps URLs
    const enhancedBookings = bookings.map((booking) => {
      const b = booking.toObject();
      if (b.location && b.location.coordinates) {
        const [lng, lat] = b.location.coordinates;
        // Format: https://www.google.com/maps/search/?api=1&query=lat,lng
        b.googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
      }
      return b;
    });

    res.status(200).json({
      success: true,
      count: enhancedBookings.length,
      data: enhancedBookings,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get therapist dashboard stats
// @route   GET /api/therapist/stats
export const getTherapistStats = async (req, res, next) => {
  try {
    const therapistId = req.user._id;
    const therapistObjectId = new mongoose.Types.ObjectId(therapistId);

    // -------------------------
    // 📅 Time Ranges
    // -------------------------
    const now = new Date();

    const startOfToday = new Date(now.setHours(0, 0, 0, 0));

    const startOfWeek = new Date(startOfToday);
    startOfWeek.setDate(startOfToday.getDate() - startOfToday.getDay());

    const startOfLastWeek = new Date(startOfWeek);
    startOfLastWeek.setDate(startOfWeek.getDate() - 7);

    const firstDayOfMonth = new Date(
      startOfToday.getFullYear(),
      startOfToday.getMonth(),
      1,
    );

    // -------------------------
    // 👤 Profile
    // -------------------------
    const profile = await TherapistProfile.findOne({
      userId: therapistId,
    }).populate("userId", "walletBalance firstName lastName");

    if (!profile) {
      return res
        .status(404)
        .json({ success: false, message: "Profile not found" });
    }

    // -------------------------
    // 📊 Parallel Queries (faster)
    // -------------------------
    const [todaysBookings, transactionStats, monthlyStats] = await Promise.all([
      Booking.countDocuments({
        therapistId,
        "schedule.date": { $gte: startOfToday },
        status: { $ne: "cancelled" },
      }),

      Transaction.aggregate([
        { $match: { userId: therapistObjectId } },
        {
          $group: {
            _id: null,

            todayEarnings: {
              $sum: {
                $cond: [
                  {
                    $and: [
                      { $eq: ["$type", "payment"] },
                      { $eq: ["$status", "completed"] },
                      { $gte: ["$createdAt", startOfToday] },
                    ],
                  },
                  { $subtract: ["$amount", "$commission"] },
                  0,
                ],
              },
            },

            weekEarnings: {
              $sum: {
                $cond: [
                  {
                    $and: [
                      { $eq: ["$type", "payment"] },
                      { $eq: ["$status", "completed"] },
                      { $gte: ["$createdAt", startOfWeek] },
                    ],
                  },
                  { $subtract: ["$amount", "$commission"] },
                  0,
                ],
              },
            },

            lifetimeEarnings: {
              $sum: {
                $cond: [
                  {
                    $and: [
                      { $eq: ["$type", "payment"] },
                      { $eq: ["$status", "completed"] },
                    ],
                  },
                  { $subtract: ["$amount", "$commission"] },
                  0,
                ],
              },
            },

            pendingPayout: {
              $sum: {
                $cond: [
                  {
                    $and: [
                      { $eq: ["$type", "payout"] },
                      { $eq: ["$status", "pending"] },
                    ],
                  },
                  "$amount",
                  0,
                ],
              },
            },

            previousWeekEarnings: {
              $sum: {
                $cond: [
                  {
                    $and: [
                      { $eq: ["$type", "payment"] },
                      { $eq: ["$status", "completed"] },
                      { $gte: ["$createdAt", startOfLastWeek] },
                      { $lt: ["$createdAt", startOfWeek] },
                    ],
                  },
                  { $subtract: ["$amount", "$commission"] },
                  0,
                ],
              },
            },
          },
        },
      ]),

      Booking.aggregate([
        {
          $match: {
            therapistId: therapistObjectId,
            "schedule.date": { $gte: firstDayOfMonth },
          },
        },
        {
          $group: {
            _id: null,
            total: { $sum: 1 },
            completed: {
              $sum: {
                $cond: [{ $eq: ["$status", "completed"] }, 1, 0],
              },
            },
          },
        },
      ]),
    ]);

    // -------------------------
    // 📦 Safe Defaults
    // -------------------------
    const statsData = transactionStats[0] ?? {
      todayEarnings: 0,
      weekEarnings: 0,
      lifetimeEarnings: 0,
      pendingPayout: 0,
    };

    const computeTrend = (current, previous) => {
      if (previous === 0) {
        if (current === 0) return "0%";
        return "+100%"; // or "New"
      }

      const change = ((current - previous) / previous) * 100;
      const rounded = Math.round(change);

      return `${rounded > 0 ? "+" : ""}${rounded}%`;
    };

    const weeklyTrend = computeTrend(
      statsData.weekEarnings,
      statsData.previousWeekEarnings,
    );

    const mStats = monthlyStats[0] ?? { total: 0, completed: 0 };

    // -------------------------
    // 🧠 Derived Values
    // -------------------------
    const fullName = `${profile.userId.firstName} ${profile.userId.lastName}`;

    const monthlyCompletionRate =
      mStats.total > 0
        ? Math.round((mStats.completed / mStats.total) * 100)
        : 100;

    const formatPeso = (amount) => `₱${amount.toLocaleString()}`;

    // -------------------------
    // 📤 Response
    // -------------------------
    res.status(200).json({
      success: true,
      data: {
        walletBalance: profile.userId.walletBalance,
        fullName,
        rating: profile.ratingAverage,

        today: {
          bookings: todaysBookings,
          earnings: statsData.todayEarnings,
        },

        performance: {
          monthlyCompletionRate,
        },

        isAcceptingBookings: profile.isAcceptingBookings,

        stats: [
          {
            label: "This Week",
            amount: formatPeso(statsData.weekEarnings),
            trend: weeklyTrend,
          },
          {
            label: "Pending Payout",
            amount: formatPeso(statsData.pendingPayout),
            trend: "Processing",
          },
          {
            label: "Total Earned",
            amount: formatPeso(statsData.lifetimeEarnings),
            trend: "Lifetime",
          },
        ],
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Therapist accepts a pending booking
// @route   PATCH /api/therapist/bookings/:id/confirm
export const confirmBooking = async (req, res, next) => {
  try {
    const booking = await Booking.findOneAndUpdate(
      { _id: req.params.id, therapistId: req.user._id, status: "pending" },
      { status: "confirmed" },
      { returnDocument: "after" },
    )
      .populate("customerId", "firstName lastName email")
      .populate("therapistId", "firstName lastName email");

    if (!booking) {
      return res
        .status(404)
        .json({ success: false, message: "Pending booking not found." });
    }

    const customerFullName = `${booking.customerId.firstName} ${booking.customerId.lastName}`;
    const therapistFullName = `${booking.therapistId.firstName} ${booking.therapistId.lastName}`;

    const customerEmail = createBookingStatusEmail({
      type: "therapist_confirmed",
      recipientName: customerFullName,
      therapistName: therapistFullName,
      serviceName: booking.service.name,
      bookingDate: booking.schedule.date,
      startTime: booking.schedule.startTime,
      amount: booking.totalAmount,
    });

    await sendStatusEmail({
      email: booking.customerId.email,
      subject: customerEmail.subject,
      html: customerEmail.html,
    });

    res
      .status(200)
      .json({ success: true, message: "Booking confirmed!", data: booking });
  } catch (error) {
    next(error);
  }
};

// @desc    Cancel a booking and refund wallet
// @route   PATCH /api/therapist/bookings/:id/cancel
export const cancelBooking = async (req, res, next) => {
  const session = await mongoose.startSession();

  try {
    session.startTransaction();

    const booking = await Booking.findOne({
      _id: req.params.id,
      therapistId: req.user._id,
    })
      .populate("therapistId", "firstName lastName email")
      .populate("customerId", "firstName lastName email walletBalance")
      .session(session);

    if (!booking) {
      await session.abortTransaction();

      return res.status(404).json({
        success: false,
        message: "Booking not found",
      });
    }

    // Prevent invalid actions
    if (booking.status === "completed") {
      await session.abortTransaction();

      return res.status(400).json({
        success: false,
        message: "Cannot cancel a completed booking.",
      });
    }

    if (booking.status === "cancelled") {
      await session.abortTransaction();

      return res.status(400).json({
        success: false,
        message: "Booking is already cancelled.",
      });
    }

    // 1. Update booking
    booking.status = "cancelled";
    booking.paymentStatus = "refunded";

    await booking.save({ session });

    // 2. Remove schedule block
    await ScheduleBlock.findOneAndDelete({
      bookingId: booking._id,
    }).session(session);

    // 3. Refund customer wallet
    const customer = booking.customerId;

    customer.walletBalance += booking.totalAmount;

    await customer.save({ session });

    // 4. Create refund transaction
    await Transaction.create(
      [
        {
          userId: customer._id,
          type: "refund",
          amount: booking.totalAmount,
          status: "completed",
          bookingId: booking._id,
          externalRef: `REFUND-${booking._id.toString().slice(-6)}`,
        },
      ],
      { session },
    );

    // 5. Send email notification
    const customerFullName = `${customer.firstName} ${customer.lastName}`;

    const therapistFullName = `${booking.therapistId.firstName} ${booking.therapistId.lastName}`;

    const customerEmail = createBookingStatusEmail({
      type: "therapist_cancelled",
      recipientName: customerFullName,
      therapistName: therapistFullName,
      serviceName: booking.service.name,
      bookingDate: booking.schedule.date,
      startTime: booking.schedule.startTime,
      amount: booking.totalAmount,
    });

    await sendStatusEmail({
      email: customer.email,
      subject: customerEmail.subject,
      html: customerEmail.html,
    });

    await session.commitTransaction();

    res.status(200).json({
      success: true,
      message: "Booking cancelled. Funds have been returned to customer.",
      newBalance: customer.walletBalance,
    });
  } catch (error) {
    await session.abortTransaction();

    next(error);
  } finally {
    session.endSession();
  }
};

// @desc    Cancel a booking and refund wallet
// @route   PATCH /api/therapist/bookings/:id/reject
export const rejectBooking = async (req, res, next) => {
  const session = await mongoose.startSession();

  try {
    session.startTransaction();

    const booking = await Booking.findOne({
      _id: req.params.id,
      therapistId: req.user._id,
    })
      .populate("therapistId", "firstName lastName email")
      .populate("customerId", "firstName lastName email walletBalance")
      .session(session);

    if (!booking) {
      await session.abortTransaction();

      return res.status(404).json({
        success: false,
        message: "Booking not found",
      });
    }

    // Prevent invalid actions
    if (booking.status === "completed") {
      await session.abortTransaction();

      return res.status(400).json({
        success: false,
        message: "Cannot reject a completed booking.",
      });
    }

    if (booking.status === "rejected") {
      await session.abortTransaction();

      return res.status(400).json({
        success: false,
        message: "Booking is already rejected.",
      });
    }

    // 1. Update booking
    booking.status = "rejected";
    booking.paymentStatus = "refunded";

    await booking.save({ session });

    // 2. Remove schedule block
    await ScheduleBlock.findOneAndDelete({
      bookingId: booking._id,
    }).session(session);

    // 3. Refund customer wallet
    const customer = booking.customerId;

    customer.walletBalance += booking.totalAmount;

    await customer.save({ session });

    // 4. Create refund transaction
    await Transaction.create(
      [
        {
          userId: customer._id,
          type: "refund",
          amount: booking.totalAmount,
          status: "completed",
          bookingId: booking._id,
          externalRef: `REFUND-${booking._id.toString().slice(-6)}`,
        },
      ],
      { session },
    );

    // 5. Send email notification
    const customerFullName = `${customer.firstName} ${customer.lastName}`;
    const therapistFullName = `${booking.therapistId.firstName} ${booking.therapistId.lastName}`;

    const customerEmail = createBookingStatusEmail({
      type: "therapist_rejected",
      recipientName: customerFullName,
      therapistName: therapistFullName,
      serviceName: booking.service.name,
      bookingDate: booking.schedule.date,
      startTime: booking.schedule.startTime,
      amount: booking.totalAmount,
    });

    await sendStatusEmail({
      email: customer.email,
      subject: customerEmail.subject,
      html: customerEmail.html,
    });

    await session.commitTransaction();

    res.status(200).json({
      success: true,
      message: "Booking rejected. Funds have been returned to customer.",
      newBalance: customer.walletBalance,
    });
  } catch (error) {
    await session.abortTransaction();

    next(error);
  } finally {
    session.endSession();
  }
};

// @desc    upload therapist license
// @route   post /api/therapist/upload-license
export const uploadLicense = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "Please upload a license." });
    }

    // 1. Fetch existing profile
    const profile = await TherapistProfile.findOne({
      userId: req.user._id,
    });

    if (!profile) {
      return res.status(404).json({ message: "Therapist profile not found." });
    }

    // 2. Delete old license (if exists)
    if (profile.licenseUrl) {
      await deleteUploadedFileAsync(profile.licenseUrl);
    }

    // 3. Save new license
    profile.licenseUrl = req.file.path;
    await profile.save();

    res.status(200).json({
      success: true,
      message: "License successfully updated",
      data: { licenseUrl: profile.licenseUrl },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    upload therapist government id
// @route   post /api/therapist/upload-id
export const uploadGovernmentId = async (req, res, next) => {
  try {
    if (!req.file) {
      return res
        .status(400)
        .json({ message: "Please upload a government id." });
    }

    // 1. Get existing profile
    const profile = await TherapistProfile.findOne({
      userId: req.user._id,
    });

    if (!profile) {
      return res.status(404).json({ message: "Therapist profile not found" });
    }

    // 2. Delete old government ID (if exists)
    if (profile.governmentIdUrl) {
      await deleteUploadedFileAsync(profile.governmentIdUrl);
    }

    // 3. Save new file path
    profile.governmentIdUrl = req.file.path;
    await profile.save();

    res.status(200).json({
      success: true,
      message: "Government id successfully updated",
      data: { governmentIdUrl: profile.governmentIdUrl }, // ✅ fixed key
    });
  } catch (error) {
    next(error);
  }
};
