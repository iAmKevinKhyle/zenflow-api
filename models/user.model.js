import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
      match: [/\S+@\S+\.\S+/, "Please use a valid email address"],
    },
    profileUrl: { type: String },
    firstName: {
      type: String,
    },
    lastName: {
      type: String,
    },
    phoneNumber: {
      type: String,
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minLength: [6, "Password must be at least 6 characters long"],
    },
    role: {
      type: String,
      enum: ["admin", "therapist", "customer"],
      required: [true, "Role is missing or invalid"],
    },
    status: {
      type: String,
      enum: ["active", "suspended", "pending_verification", "rejected"],
      default: "active",
    },
    addresses: [
      {
        label: { type: String, default: "Home" }, // e.g., Home, Office
        address: { type: String, required: true },
        coordinates: {
          type: [Number], // [lng, lat]
          required: true,
        },
        isDefault: { type: Boolean, default: false },
      },
    ],
    walletBalance: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true },
);

const User = mongoose.model("User", userSchema);

export default User;
