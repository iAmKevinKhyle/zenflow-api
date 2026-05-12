import TherapistProfile from "../models/therapist-profile.model.js";
import User from "../models/user.model.js";
import TopUpRequest from "../models/top-up.model.js";
import Transaction from "../models/transaction.model.js";
import Settings from "../models/setting.model.js";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { sendStatusEmail } from "../utils/send-email.js";
import {
  createApplicationStatusEmail,
  createDisputeStatusEmail,
  createPayoutStatusEmail,
  createTopUpStatusEmail,
} from "../utils/email-templates.js";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import Dispute from "../models/dispute.model.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// @desc    verify therapist
// @route   PATCH /api/v1/admin/verify/:id
export const verifyTherapist = async (req, res, next) => {
  try {
    const { status, adminNotes } = req.body;
    const therapistId = req.params.id;

    const user = await User.findById(therapistId);
    if (!user) return res.status(404).json({ message: "User not found" });
    // todo: check if already verified

    // Update User status
    const isApproved = status === "approve";
    user.status = status === "approve" ? "active" : "rejected";
    await user.save();

    // Update Profile verification details
    await TherapistProfile.findOneAndUpdate(
      { userId: therapistId },
      {
        isVerified: status === "approve",
        verificationDate: status === "approve" ? Date.now() : null,
      },
    );

    // --- EMAIL LOGIC ---
    const emailTemplate = createApplicationStatusEmail({
      isApproved,
      email: user.email,
      adminNotes,
    });

    const subject = emailTemplate.subject;

    const html = emailTemplate.html;

    try {
      await sendStatusEmail({ email: user.email, subject, html });
    } catch (err) {
      console.error("Email could not be sent:", err);
    }

    res.status(200).json({
      success: true,
      message: `Therapist ${status === "approve" ? "approved" : "rejected"} successfully.`,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    process customers balance top up
// @route   PATCH /api/v1/admin/topup/:id
export const processTopUp = async (req, res, next) => {
  try {
    const { action } = req.body; // 'approve' or 'reject'
    const requestId = req.params.id;

    const topUp = await TopUpRequest.findById(requestId);
    if (!topUp || topUp.status !== "pending") {
      return res
        .status(400)
        .json({ message: "Invalid or already processed request" });
    }
    const user = await User.findById(topUp.customerId);

    if (action === "approve") {
      // 1. Update User's Wallet Balance
      user.walletBalance += topUp.amount;
      await user.save();

      // 2. Create a Transaction Record
      await Transaction.create({
        userId: topUp.customerId,
        type: "topup",
        amount: topUp.amount,
        status: "completed",
        externalRef: topUp.referenceNumber,
      });

      topUp.status = "approved";
    } else {
      await Transaction.create({
        userId: topUp.customerId,
        type: "topup",
        amount: topUp.amount,
        status: "rejected",
        externalRef: topUp.referenceNumber,
      });

      topUp.status = "rejected";
    }

    const emailTemplate = createTopUpStatusEmail({
      isApproved: action === "approve",
      email: user.email,
      amount: topUp.amount,
      referenceNumber: topUp.referenceNumber,
    });

    const subject = emailTemplate.subject;

    const html = emailTemplate.html;

    try {
      await sendStatusEmail({ email: user.email, subject, html });
    } catch (err) {
      console.error("Email could not be sent:", err);
    }

    await topUp.save();
    res
      .status(200)
      .json({ success: true, message: `Top-up ${action}d successfully.` });
  } catch (error) {
    next(error);
  }
};

// @desc    Get Platform Financial Stats
// @route   GET /api/v1/admin/stats
export const getPlatformStats = async (req, res, next) => {
  try {
    // Calculate total revenue from transactions where type is 'payment'
    const revenueData = await Transaction.aggregate([
      { $match: { type: "payment", status: "completed" } },
      {
        $group: {
          _id: null,
          totalCommission: { $sum: "$commission" },
          totalGMV: { $sum: "$amount" },
        },
      },
    ]);

    const stats = revenueData[0] || { totalCommission: 0, totalGMV: 0 };
    const userCount = await User.countDocuments();
    const pendingVerifications = await User.countDocuments({
      status: "pending_verification",
    });

    // todo: add active booking count

    res.status(200).json({
      success: true,
      data: {
        totalGMV: stats.totalGMV,
        totalRevenue: stats.totalCommission,
        totalUsers: userCount,
        pendingVerifications,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Securely view therapist document
// @route   GET /api/v1/admin/documents/:therapistId
// todo:    create a  separate file router and controller
export const viewDocument = async (req, res, next) => {
  try {
    const { type } = req.query;
    const { therapistId } = req.params;

    // Validate type
    if (!["id", "license"].includes(type)) {
      return res.status(400).json({
        success: false,
        message: "Invalid or missing document type",
      });
    }

    const profile = await TherapistProfile.findOne({ userId: therapistId });

    if (!profile) {
      return res.status(404).json({
        success: false,
        message: "Therapist profile not found",
      });
    }

    // Select correct document
    const relativePath =
      type === "id" ? profile.governmentIdUrl : profile.licenseUrl;

    if (!relativePath) {
      return res.status(404).json({
        success: false,
        message: "Requested document not found",
      });
    }

    // Resolve safe absolute path
    const uploadsDir = path.resolve(__dirname, "..");
    const filePath = path.resolve(uploadsDir, relativePath);

    // Prevent path traversal
    if (!filePath.startsWith(uploadsDir)) {
      return res.status(403).json({
        success: false,
        message: "Access to this file is not allowed",
      });
    }

    // Check file existence (async)
    await fs.promises.access(filePath);

    // Send file safely
    return res.sendFile(filePath, (err) => {
      if (err) {
        console.error("File send error:", err);
        return next(err);
      }
    });
  } catch (error) {
    if (error.code === "ENOENT") {
      return res.status(404).json({
        success: false,
        message: "File does not exist on server",
      });
    }
    next(error);
  }
};

// @desc    Generate Revenue Report
// @route   GET /api/v1/admin/reports/revenue?startDate=2026-04-01&endDate=2026-04-30
export const getRevenueReport = async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query;

    // 1. Create a date filter
    const dateQuery = {};
    if (startDate || endDate) {
      dateQuery.createdAt = {};
      if (startDate) dateQuery.createdAt.$gte = new Date(startDate);
      if (endDate) dateQuery.createdAt.$lte = new Date(endDate);
    }

    // 2. Aggregate Data
    const report = await Transaction.aggregate([
      {
        $match: {
          ...dateQuery,
          type: "payment", // We only care about service payments for revenue
          status: "completed",
        },
      },
      {
        $group: {
          _id: null,
          totalGMV: { $sum: "$amount" },
          totalRevenue: { $sum: "$commission" },
          totalBookings: { $sum: 1 },
          avgBookingValue: { $avg: "$amount" },
        },
      },
      {
        $project: {
          _id: 0,
          totalGMV: 1,
          totalRevenue: 1,
          totalBookings: 1,
          avgBookingValue: { $round: ["$avgBookingValue", 2] },
          therapistEarnings: { $subtract: ["$totalGMV", "$totalRevenue"] },
        },
      },
    ]);

    // 3. Get Top-up stats (Cash Flow In)
    const topUpStats = await Transaction.aggregate([
      { $match: { ...dateQuery, type: "topup", status: "completed" } },
      { $group: { _id: null, totalCashIn: { $sum: "$amount" } } },
    ]);

    res.status(200).json({
      success: true,
      data: {
        metrics: report[0] || {
          totalGMV: 0,
          totalRevenue: 0,
          totalBookings: 0,
          therapistEarnings: 0,
        },
        cashFlow: topUpStats[0] || { totalCashIn: 0 },
        period: {
          start: startDate || "All Time",
          end: endDate || "Now",
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get dashboard analytics
// @route   GET /api/admin/topup
export const getDashboardAnalytics = async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query;

    // 📅 Date filter
    const dateQuery = {};
    if (startDate || endDate) {
      dateQuery.createdAt = {};
      if (startDate) dateQuery.createdAt.$gte = new Date(startDate);
      if (endDate) dateQuery.createdAt.$lte = new Date(endDate);
    }

    // 💰 Revenue + Booking Metrics
    const revenueReport = await Transaction.aggregate([
      {
        $match: {
          ...dateQuery,
          type: "payment",
          status: "completed",
        },
      },
      {
        $group: {
          _id: null,
          totalGMV: { $sum: "$amount" },
          totalRevenue: { $sum: "$commission" },
          totalBookings: { $sum: 1 },
          avgBookingValue: { $avg: "$amount" },
        },
      },
      {
        $project: {
          _id: 0,
          totalGMV: 1,
          totalRevenue: 1,
          totalBookings: 1,
          avgBookingValue: { $round: ["$avgBookingValue", 2] },
          therapistEarnings: { $subtract: ["$totalGMV", "$totalRevenue"] },
        },
      },
    ]);

    // 💸 Cash Flow (Top-ups)
    const cashFlow = await Transaction.aggregate([
      {
        $match: {
          ...dateQuery,
          type: "topup",
          status: "completed",
        },
      },
      {
        $group: {
          _id: null,
          totalCashIn: { $sum: "$amount" },
        },
      },
    ]);

    // 👥 Platform Stats
    const [totalUsers, pendingVerifications] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ status: "pending_verification" }),
    ]);

    // 📊 Normalize results
    const metrics = revenueReport[0] || {
      totalGMV: 0,
      totalRevenue: 0,
      totalBookings: 0,
      avgBookingValue: 0,
      therapistEarnings: 0,
    };

    const topupStats = cashFlow[0] || { totalCashIn: 0 };

    // 🚀 Response
    res.status(200).json({
      success: true,
      data: {
        overview: {
          totalUsers,
          pendingVerifications,
        },
        revenue: metrics,
        cashFlow: topupStats,
        period: {
          start: startDate || "All Time",
          end: endDate || "Now",
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Toggle Maintenance Mode
// @route   PATCH /api/v1/admin/settings/maintenance
export const toggleMaintenance = async (req, res, next) => {
  try {
    const { maintenanceMode, message } = req.body;

    let settings = await Settings.findOne();
    if (!settings) {
      settings = new Settings();
    }

    settings.maintenanceMode = maintenanceMode;
    if (message) settings.maintenanceMessage = message;

    await settings.save();

    res.status(200).json({
      success: true,
      message: `System mode updated: ${maintenanceMode ? "Maintenance" : "Live"}`,
      data: settings,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all top-up requests
// @route   GET /api/admin/topup
export const getAllTopUpRequests = async (req, res, next) => {
  try {
    const requests = await TopUpRequest.find().sort("-createdAt");

    res.status(200).json({
      success: true,
      count: requests.length,
      data: requests,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get top-up requests by id
// @route   GET /api/admin/topup/:id
export const getTopUpRequest = async (req, res, next) => {
  try {
    const { id } = req.params;

    const requests = await TopUpRequest.findOne({ _id: id }).populate(
      "customerId",
      "firstName lastName",
    );

    res.status(200).json({
      success: true,
      data: requests,
    });
  } catch (error) {
    next(error);
  }
};

// 1. Get all Payout Requests (Admin)
export const getAllPayoutRequests = async (req, res) => {
  try {
    const { page = 1, limit = 10, status } = req.query;
    const query = { type: "payout" };

    if (status) query.status = status;

    const payouts = await Transaction.find(query)
      .populate("userId", "firstName lastName email profileUrl")
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Transaction.countDocuments(query);

    res.status(200).json({
      success: true,
      data: payouts,
      pagination: {
        total,
        page: parseInt(page),
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 2. Get Single Payout Details
export const getPayoutById = async (req, res) => {
  try {
    const payout = await Transaction.findById(req.params.id).populate(
      "userId",
      "firstName lastName email walletBalance",
    );

    if (!payout || payout.type !== "payout") {
      return res
        .status(404)
        .json({ success: false, message: "Payout request not found" });
    }

    res.status(200).json({ success: true, data: payout });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 3. Process Payout (Approve/Reject)
export const processPayoutRequest = async (req, res) => {
  const { status, externalRef } = req.body; // status: 'completed' or 'rejected'
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const payout = await Transaction.findById(req.params.id).session(session);

    if (!payout || payout.status !== "pending") {
      throw new Error("Invalid payout request or already processed.");
    }

    const therapist = await User.findById(payout.userId).session(session);

    if (status === "completed") {
      // ADMIN APPROVED: Money was already deducted from wallet when requested.
      // We just update the status and save the bank reference number.
      if (!externalRef)
        throw new Error("Reference number is required for approval.");

      payout.status = "completed";
      payout.externalRef = `PAID: ${externalRef}`;
    } else if (status === "rejected") {
      // ADMIN REJECTED: We must give the money back to the therapist's wallet.
      therapist.walletBalance += payout.amount;

      await therapist.save({ session });
      payout.status = "rejected";
    }

    const emailTemplate = createPayoutStatusEmail({
      isApproved: status === "completed",
      email: therapist.email,
      amount: payout.amount,
      referenceNumber: payout.externalRef,
    });

    const subject = emailTemplate.subject;

    const html = emailTemplate.html;

    try {
      await sendStatusEmail({ email: therapist.email, subject, html });
    } catch (err) {
      console.error("Email could not be sent:", err);
    }

    await payout.save({ session });
    await session.commitTransaction();

    res.status(200).json({
      success: true,
      message: `Payout successfully ${status === "completed" ? "approved" : "rejected"}.`,
    });
  } catch (error) {
    await session.abortTransaction();
    res.status(400).json({ success: false, message: error.message });
  } finally {
    session.endSession();
  }
};

export const addNewUser = async (req, res, next) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const {
      email,
      password,
      role,
      firstName,
      lastName,
      phoneNumber,
      ...profileData
    } = req.body;

    // 1. Check if user already exists
    const userExists = await User.findOne({ email });
    if (userExists) {
      return res
        .status(400)
        .json({ success: false, message: "User already exists" });
    }

    // 2. Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // 3. Create the User (Part of the transaction)
    const user = await User.create(
      [
        {
          email,
          password: hashedPassword,
          role,
          firstName,
          lastName,
          phoneNumber,
          status: role === "therapist" ? "pending_verification" : "active",
          walletBalance: 0,
        },
      ],
      { session },
    );

    const newUser = user[0];

    // 4. Create associated profile based on role
    if (role === "therapist") {
      await TherapistProfile.create(
        [
          {
            userId: newUser._id,
            experience: profileData.experience || 0,
            specialties: [{ name: "General Practice", price: 700 }],
            bio: profileData.bio || "",
          },
        ],
        { session },
      );
    }

    // 5. Commit the transaction
    await session.commitTransaction();
    session.endSession();

    res.status(201).json({
      success: true,
      data: {
        _id: newUser._id,
        email: newUser.email,
        role: newUser.role,
        status: newUser.status,
      },
      message: "New user has been added successfully",
    });
  } catch (error) {
    // 6. Abort transaction on error
    await session.abortTransaction();
    session.endSession();
    next(error);
  }
};

// @desc    Get All Users by ID
// @route   GET /api/admin/:id
export const getUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).select("-password");

    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }

    // If the user is a therapist, we might want to manually populate their profile
    let profile = null;
    if (user.role === "therapist") {
      profile = await TherapistProfile.findOne({ userId: user._id });
    }

    res.status(200).json({
      success: true,
      data: user,
      profile: profile,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Suspend user by ID
// @route   GET /api/admin/suspend/:id
export const suspendUser = async (req, res, next) => {
  try {
    const userId = req.params.id;

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: "User not found" });

    // Update User status
    user.status = "suspended";
    await user.save();

    res.status(200).json({
      success: true,
      message: "User suspended successfully.",
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Activate user by ID
// @route   GET /api/admin/suspend/:id
export const activateUser = async (req, res, next) => {
  try {
    const userId = req.params.id;

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: "User not found" });

    // Update User status
    user.status = "active";
    await user.save();

    res.status(200).json({
      success: true,
      message: "User activated successfully.",
    });
  } catch (error) {
    next(error);
  }
};

// @desc    change password
// @route   PATCH /api/admin/change-password
export const changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const userId = req.user._id;

  try {
    // 1. Fetch user (ensure password field is included)
    const user = await User.findById(userId).select("+password");

    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }

    // 2. Verify current password
    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "The current password you entered is incorrect.",
      });
    }

    // 3. Prevent using the same password
    const isSameAsOld = await bcrypt.compare(newPassword, user.password);
    if (isSameAsOld) {
      return res.status(400).json({
        success: false,
        message: "New password cannot be the same as the old password.",
      });
    }

    // 4. MANUAL HASHING (Since you don't have a pre-save hook)
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    // 5. Update and save
    user.password = hashedPassword;
    await user.save();

    res.status(200).json({
      success: true,
      message: "Password updated successfully.",
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Admin resolves a dispute
// @route   POST /api/admin/disputes/:disputeId/resolve
export const resolveDispute = async (req, res) => {
  const { disputeId } = req.params;
  const { verdict, adminNotes } = req.body; // verdict: 'refund_customer' or 'pay_therapist'

  try {
    const dispute = await Dispute.findById(disputeId)
      .populate("bookingId")
      .populate("therapistId", "firstName email")
      .populate("customerId", "firstName email");
    if (!dispute) return res.status(404).json({ message: "Dispute not found" });
    if (dispute.status === "resolved")
      return res.status(400).json({ message: "Already resolved" });

    const booking = dispute.bookingId;

    if (verdict === "refund_customer") {
      // Return money to Customer
      await User.findByIdAndUpdate(booking.customerId._id, {
        $inc: { walletBalance: booking.totalAmount },
      });

      await Transaction.create({
        userId: booking.customerId._id,
        type: "refund",
        amount: booking.totalAmount,
        bookingId: booking._id,
        status: "completed",
        externalRef: `DISPUTE-REFUND-${booking._id}`,
      });

      booking.status = "cancelled";
      booking.paymentStatus = "refunded";
    } else if (verdict === "pay_therapist") {
      // Release money to Therapist
      await User.findByIdAndUpdate(booking.therapistId._id, {
        $inc: { walletBalance: booking.totalAmount },
      });

      await Transaction.create({
        userId: booking.therapistId._id,
        type: "payment",
        amount: booking.totalAmount,
        bookingId: booking._id,
        status: "completed",
        externalRef: `DISPUTE-PAYMENT-${booking._id}`,
      });

      booking.status = "completed";
      booking.paymentStatus = "released";
    }

    // Update Dispute Record
    dispute.adminDecision = {
      verdict,
      adminNotes,
      resolvedAt: new Date(),
    };
    dispute.status = "resolved";

    await booking.save();
    await dispute.save();

    const emailData = {
      type: "dispute_resolved",
      reporterName: dispute.customerId.firstName,
      therapistName: dispute.therapistId.firstName,
      serviceName: booking.service.name,
      bookingId: booking._id,
      verdict: verdict, // e.g., 'refund_customer'
      amount: booking.totalAmount,
      adminNotes: adminNotes,
    };

    // Notify Customer
    await sendStatusEmail({
      email: dispute.customerId.email,
      ...createDisputeStatusEmail({
        ...emailData,
        recipientName: dispute.customerId.firstName,
      }),
    });

    // Notify Therapist
    await sendStatusEmail({
      email: dispute.therapistId.email,
      ...createDisputeStatusEmail({
        ...emailData,
        recipientName: dispute.therapistId.firstName,
      }),
    });

    res
      .status(200)
      .json({ success: true, message: `Dispute resolved: ${verdict}` });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
