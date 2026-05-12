import mongoose from "mongoose";

const bookingSchema = new mongoose.Schema(
  {
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    therapistId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    service: {
      name: { type: String, required: true },
      duration: { type: Number }, // in minutes
      price: { type: Number, required: true },
    },
    schedule: {
      date: { type: Date, required: true },
      startTime: { type: String, required: true }, // e.g., "14:00"
    },
    location: {
      address: { type: String, required: true },
      coordinates: {
        type: [Number], // [longitude, latitude]
        index: "2dsphere",
      },
    },
    status: {
      type: String,
      enum: [
        "pending",
        "confirmed",
        "completed",
        "cancelled",
        "failed",
        "rejected",
        "disputed",
        "under_review",
      ],
      default: "pending",
    },
    paymentStatus: {
      type: String,
      enum: ["unpaid", "locked", "released", "refunded"],
      default: "unpaid",
    },
    totalAmount: { type: Number, required: true },
    disputedAt: { type: Date },
    counterClaimedAt: { type: Date },
  },
  { timestamps: true },
);

const Booking = mongoose.model("Booking", bookingSchema);

export default Booking;
