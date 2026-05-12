import mongoose from "mongoose";

const disputeSchema = new mongoose.Schema({
  bookingId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Booking",
    required: true,
    unique: true // One dispute per booking
  },
  customerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  therapistId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  // Stage 1: Customer's side
  customerReport: {
    reason: { type: String, required: true },
    description: { type: String, required: true },
    attachments: [{ type: String }], // Array of URLs to images/evidence
    createdAt: { type: Date, default: Date.now }
  },
  // Stage 2: Therapist's side
  therapistCounter: {
    description: { type: String },
    attachments: [{ type: String }],
    createdAt: { type: Date }
  },
  // Stage 3: Admin decision
  adminDecision: {
    verdict: { 
      type: String, 
      enum: ['refund_customer', 'pay_therapist', 'split_payment'], 
    },
    adminNotes: { type: String },
    resolvedAt: { type: Date }
  },
  status: {
    type: String,
    enum: ['waiting_for_counter', 'under_review', 'resolved'],
    default: 'waiting_for_counter'
  }
}, { timestamps: true });

const Dispute = mongoose.model("Dispute", disputeSchema);
export default Dispute;