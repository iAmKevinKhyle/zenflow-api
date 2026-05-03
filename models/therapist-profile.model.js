import mongoose from "mongoose";

const therapistSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    bio: {
      type: String,
      trim: true,
      maxLength: 500,
    },
    specialties: [
      {
        name: {
          type: String
        },
        price: {
          type: Number,
          default: 0
        }
      }
    ],
    experience: {
      type: Number,
      required: true,
    },
    governmentIdUrl: { type: String },
    licenseUrl: { type: String },
    isVerified: {
      type: Boolean,
      default: false,
    },
    isAcceptingBookings: {
      type: Boolean,
      default: false
    },
    verificationDate: { type: Date },
    ratingAverage: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    availability: [
      {
        day: {
          type: String,
          enum: [
            "Monday",
            "Tuesday",
            "Wednesday",
            "Thursday",
            "Friday",
            "Saturday",
            "Sunday",
          ],
        },
        slots: [String], // e.g., ["09:00", "10:00", "13:00"]
      },
    ],
  },
  { timestamps: true },
);

const TherapistProfile = mongoose.model("TherapistProfile", therapistSchema);

export default TherapistProfile;
