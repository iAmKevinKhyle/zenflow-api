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

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// @desc    Get customer profile & address book
// @route   GET /api/customer/profile
export const getProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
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
    
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { firstName, lastName, phoneNumber, email }
    ).select("-password");

    res.status(200).json({ success: true, message: "Profile has been updated successfully!" });
  } catch (error) {
    next(error);
  }
};

// @desc    Add new address
// @route   POST /api/customer/addresses
export const addAddress = async (req, res, next) => {
  try {
    const { label, address, coordinates } = req.body;

    const user = await User.findById(req.user._id);
    
    // If it's the first address, make it default
    const isDefault = user.addresses.length === 0;

    user.addresses.push({ label, address, coordinates, isDefault });
    await user.save();

    res.status(201).json({ success: true, data: user.addresses });
  } catch (error) {
    next(error);
  }
};

// @desc    Remove an address
// @route   DELETE /api/customer/addresses/:addressId
export const removeAddress = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    user.addresses = user.addresses.filter(addr => addr._id.toString() !== req.params.addressId);
    await user.save();
    
    res.status(200).json({ success: true, message: "Address removed", data: user.addresses });
  } catch (error) {
    next(error);
  }
};

// @desc    Set an address as default
// @route   PATCH /api/customer/addresses/:addressId/default
export const setDefaultAddress = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    
    // Check if the address exists in their list
    const addressExists = user.addresses.id(req.params.addressId);
    if (!addressExists) {
      return res.status(404).json({ success: false, message: "Address not found" });
    }

    // Loop through and update logic
    user.addresses.forEach(addr => {
      if (addr._id.toString() === req.params.addressId) {
        addr.isDefault = true;
      } else {
        addr.isDefault = false;
      }
    });

    await user.save();

    res.status(200).json({ 
      success: true, 
      message: "Default address updated", 
      data: user.addresses 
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
      return res.status(400).json({ success: false, message: "Please upload a proof of payment image." });
    }

    // 2. Prevent duplicate reference numbers
    const existingRequest = await TopUpRequest.findOne({ referenceNumber });
    if (existingRequest) {
      return res.status(400).json({ success: false, message: "This reference number has already been submitted." });
    }

    // 3. Create the request
    const topUp = await TopUpRequest.create({
      customerId: req.user._id,
      amount,
      referenceNumber,
      proofImageUrl: req.file.path, // Path provided by multer
      status: 'pending'
    });

    res.status(201).json({
      success: true,
      message: "Top-up request submitted. Please wait for admin approval.",
      data: topUp
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all top-up requests for the logged-in customer
// @route   GET /api/customer/topup
export const getMyTopUpRequests = async (req, res, next) => {
  try {
    const requests = await TopUpRequest.find({ customerId: req.user._id })
      .sort('-createdAt');

    res.status(200).json({
      success: true,
      count: requests.length,
      data: requests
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
      customerId: req.user._id // Security: Ensure it's theirs
    });

    if (!request || !request.proofImageUrl) {
      return res.status(404).json({ success: false, message: "File not found" });
    }

    const filePath = path.join(__dirname, '..', request.proofImageUrl);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ success: false, message: "File does not exist on server" });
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
      .populate('therapistId', 'firstName lastName')
      .sort('-createdAt');

    // Calculate active counts (pending or confirmed)
    const activeCount = bookings.filter(b => 
      ['pending', 'confirmed'].includes(b.status)
    ).length;

    res.status(200).json({
      success: true,
      activeCount, // Helpful for showing a badge in the UI
      count: bookings.length,
      data: bookings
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
      customerId: req.user._id
    }).populate('therapistId', 'firstName lastName phoneNumber');

    if (!booking) {
      return res.status(404).json({ success: false, message: "Booking not found" });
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
          count: { $sum: 1 }
        }
      }
    ]);

    // Format the aggregation into a readable object
    const stats = {
      upcoming: 0,
      completed: 0,
      cancelled: 0
    };

    counts.forEach(item => {
      if (['pending', 'confirmed'].includes(item._id)) stats.upcoming += item.count;
      if (item._id === 'completed') stats.completed = item.count;
      if (item._id === 'cancelled') stats.cancelled = item.count;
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
    const { therapistId, service, schedule, location } = req.body;
    // schedule: { date: "2026-05-15", startTime: "14:00" }

    // 1. Verify Therapist Exists & is Accepting Bookings
    const therapist = await TherapistProfile.findOne({ userId: therapistId }).session(session);
    if (!therapist || !therapist.isVerified) {
      return res.status(400).json({ message: "Therapist is not available or verified." });
    }

    // 2. Check Customer Wallet Balance
    const customer = await User.findById(req.user._id).session(session);
    if (customer.walletBalance < service.price) {
      return res.status(400).json({ message: "Insufficient wallet balance. Please top up." });
    }

    // 3. Check for Schedule Conflicts
    const bookingDate = new Date(schedule.date);
    const existingBlock = await ScheduleBlock.findOne({
      therapistId,
      date: bookingDate,
      startTime: schedule.startTime
    }).session(session);

    if (existingBlock) {
      return res.status(400).json({ message: "This time slot is already taken." });
    }

    // 4. Create the Booking
    const newBooking = await Booking.create([{
      customerId: req.user._id,
      therapistId,
      service,
      schedule,
      location,
      totalAmount: service.price,
      paymentStatus: 'locked', // Funds are held by the system
      status: 'pending'
    }], { session });

    // 5. Create the Schedule Block to "lock" the time
    // Calculating endTime based on service duration
    const [hours, minutes] = schedule.startTime.split(':').map(Number);
    const endMoment = new Date(0,0,0, hours, minutes + service.duration);
    const endTime = `${String(endMoment.getHours()).padStart(2, '0')}:${String(endMoment.getMinutes()).padStart(2, '0')}`;

    await ScheduleBlock.create([{
      therapistId,
      date: bookingDate,
      startTime: schedule.startTime,
      endTime,
      type: 'booking',
      bookingId: newBooking[0]._id
    }], { session });

    // 6. Deduct funds from Customer Wallet
    customer.walletBalance -= service.price;
    await customer.save({ session });

    await session.commitTransaction();
    session.endSession();

    res.status(201).json({
      success: true,
      message: "Booking successful! Therapist has been notified.",
      data: newBooking[0]
    });

  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    next(error);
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
      customerId: req.user._id
    }).session(session);

    if (!booking) {
      return res.status(404).json({ success: false, message: "Booking not found" });
    }

    // 1. Prevent cancellation of completed or already cancelled bookings
    if (booking.status === 'completed') {
      return res.status(400).json({ message: "Cannot cancel a completed booking." });
    }
    if (booking.status === 'cancelled') {
      return res.status(400).json({ message: "Booking is already cancelled." });
    }

    // 2. Update Booking Status
    booking.status = 'cancelled';
    booking.paymentStatus = 'refunded';
    await booking.save({ session });

    // 3. Remove the Schedule Block to free up the therapist's time
    await ScheduleBlock.findOneAndDelete({ bookingId: booking._id }).session(session);

    // 4. Refund the Customer Wallet
    const customer = await User.findById(req.user._id).session(session);
    customer.walletBalance += booking.totalAmount;
    await customer.save({ session });

    // 5. Create a Transaction record for the refund
    await Transaction.create([{
      userId: req.user._id,
      type: 'refund',
      amount: booking.totalAmount,
      status: 'completed',
      bookingId: booking._id,
      externalRef: `REFUND-${booking._id.toString().slice(-6)}`
    }], { session });

    await session.commitTransaction();
    session.endSession();

    res.status(200).json({
      success: true,
      message: "Booking cancelled. Funds have been returned to your wallet.",
      newBalance: customer.walletBalance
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
      status: 'confirmed'
    }).session(session);

    if (!booking) {
      return res.status(404).json({ success: false, message: "Active booking not found." });
    }

    // 1. Update Booking and Payment Status
    booking.status = 'completed';
    booking.paymentStatus = 'released'; 
    await booking.save({ session });

    // 2. Calculate Commission (e.g., 10%)
    const commissionRate = 0.10; 
    const commission = booking.totalAmount * commissionRate;
    const therapistEarnings = booking.totalAmount - commission;

    // 3. Transfer funds to Therapist Wallet
    const therapist = await User.findById(booking.therapistId).session(session);
    therapist.walletBalance += therapistEarnings;
    await therapist.save({ session });

    // 4. Create Transaction record for the Therapist
    await Transaction.create([{
      userId: booking.therapistId,
      type: 'payment',
      amount: booking.totalAmount,
      commission: commission,
      status: 'completed',
      bookingId: booking._id,
      externalRef: `EARN-${booking._id.toString().slice(-6)}`
    }], { session });

    await session.commitTransaction();
    session.endSession();

    res.status(200).json({ 
      success: true, 
      message: "Service marked as completed. Payment released to therapist." 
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
      status: 'completed'
    }).session(session);

    if (!booking) {
      return res.status(400).json({ 
        success: false, 
        message: "You can only review completed bookings." 
      });
    }

    // 2. Upsert the review (Update if exists, Create if not)
    const review = await Review.findOneAndUpdate(
      { bookingId: bookingId, customerId: req.user._id },
      { 
        therapistId: booking.therapistId,
        rating,
        comment 
      },
      { returnDocument: 'after', upsert: true, runValidators: true , session}
    );

    // 3. Recalculate Therapist Average Rating
    const stats = await Review.aggregate([
      { $match: { therapistId: booking.therapistId } },
      {
        $group: {
          _id: '$therapistId',
          avgRating: { $avg: '$rating' },
          count: { $sum: 1 }
        }
      }
    ]).session(session);

    if (stats.length > 0) {
      await TherapistProfile.findOneAndUpdate(
        { userId: booking.therapistId },
        { 
          ratingAverage: stats[0].avgRating.toFixed(1),
          totalReviews: stats[0].count
        },
        { session }
      );
    }

    await session.commitTransaction();
    session.endSession();

    res.status(201).json({
      success: true,
      message: "Review submitted successfully.",
      data: review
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
      customerId: req.user._id // Security: Ensure they own the review
    });

    if (!review) {
      return res.status(404).json({ 
        success: false, 
        message: "No review found for this booking." 
      });
    }

    res.status(200).json({
      success: true,
      data: review
    });
  } catch (error) {
    next(error);
  }
};