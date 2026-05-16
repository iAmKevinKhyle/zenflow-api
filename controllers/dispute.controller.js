import Booking from "../models/booking.model.js";
import Dispute from "../models/dispute.model.js";
import { createDisputeStatusEmail } from "../utils/email-templates.js";
import { sendStatusEmail } from "../utils/send-email.js";

// @desc    Customer files a dispute
// @route   POST /api/disputes/:bookingId
export const reportBooking = async (req, res) => {
  try {
    const { bookingId } = req.params;
    const { reason, description, attachments } = req.body;

    const booking = await Booking.findById(bookingId)
      .populate("therapistId", "firstName email")
      .populate("customerId", "firstName email");

    if (!booking) return res.status(404).json({ message: "Booking not found" });

    // Safety check: Only allow disputes after startTime but before auto-complete
    // (Logic: Current time must be > booking start time)
    // You can add a more strict 24h window check here if needed.

    booking.status = "disputed";
    booking.disputedAt = new Date();
    await booking.save();

    const dispute = await Dispute.create({
      bookingId,
      customerId: booking.customerId._id,
      therapistId: booking.therapistId._id,
      customerReport: {
        reason,
        description,
        attachments,
      },
    });

    const email = createDisputeStatusEmail({
      type: "dispute_filed",
      recipientName: booking.therapistId.firstName,
      reporterName: booking.customerId.firstName,
      therapistName: booking.therapistId.firstName,
      serviceName: booking.service.name,
      bookingId: booking._id,
    });

    await sendStatusEmail({
      email: booking.therapistId.email,
      subject: email.subject,
      html: email.html,
    });

    res.status(201).json({ success: true, data: dispute });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Therapist submits counter-claim
// @route   PUT /api/disputes/:disputeId/counter
export const counterDispute = async (req, res) => {
  try {
    const { disputeId } = req.params;
    const { description, attachments } = req.body;

    const dispute = await Dispute.findById(disputeId)
      .populate("therapistId", "firstName email")
      .populate("customerId", "firstName email")
      .populate("bookingId", "service");
    if (!dispute) return res.status(404).json({ message: "Dispute not found" });

    dispute.therapistCounter = {
      description,
      attachments,
      createdAt: new Date(),
    };
    dispute.status = "under_review";

    await dispute.save();

    // Update booking status so Admin knows it's ready for review
    await Booking.findByIdAndUpdate(dispute.bookingId._id, {
      status: "under_review",
      counterClaimedAt: new Date(),
    });

    const email = createDisputeStatusEmail({
      type: "counter_submitted",
      recipientName: dispute.customerId.firstName, // Customer is notified that therapist countered
      reporterName: dispute.customerId.firstName,
      therapistName: dispute.therapistId.firstName,
      serviceName: dispute.bookingId.service.name,
      bookingId: dispute.bookingId._id,
    });

    await sendStatusEmail({
      email: dispute.customerId.email,
      subject: email.subject,
      html: email.html,
    });

    res.status(200).json({ success: true, message: "Counter-claim submitted" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get dispute by id
// @route   GET /api/disputes/:id
export const getDispute = async (req, res, next) => {
  try {
    const dispute = await Dispute.findOne({ bookingId: req.params.bookingId });

    if (!dispute) {
      return res
        .status(404)
        .json({ success: false, message: "Dispute not found" });
    }

    res.status(200).json({
      success: true,
      data: dispute,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all dispute
// @route   GET /api/disputes
export const getAllDispute = async (req, res, next) => {
  try {
    const { status } = req.query;
    const disputes = await Dispute.find({
      status: { $in: status.split(",") },
    }).populate('customerId', 'firstName');

    if (!disputes) {
      return res
        .status(404)
        .json({ success: false, message: "No dispute found" });
    }

    res.status(200).json({
      success: true,
      data: disputes,
    });
  } catch (error) {
    next(error);
  }
};
