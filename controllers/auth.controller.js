import User from "../models/user.model.js";
import TherapistProfile from "../models/therapist-profile.model.js";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import { JWT_EXPIRES_IN, JWT_SECRET } from "../config/env.js";

export const loginUser = async (req, res, next) => {
  try {
    const { email, password, role } = req.body;

    // 1. Check if email and password exist in request
    if (!email || !password) {
      return res
        .status(400)
        .json({ success: false, message: "Please provide email and password" });
    }

    // 2. Find user and explicitly include password (if you set select: false in schema)
    const user = await User.findOne({ email });
    if (!user) {
      return res
        .status(401)
        .json({ success: false, message: "Invalid credentials" });
    }

    if (role !== user.role) {
      return res
        .status(401)
        .json({ success: false, message: "Invalid email or password" });
    }

    if (!["active", "pending_verification", "rejected"].includes(user.status)) {
      return res.status(403).json({
        success: false,
        message: `Access denied, your account status is ${user.status}`,
      });
    }

    // 3. Check if password matches
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res
        .status(401)
        .json({ success: false, message: "Invalid credentials" });
    }

    // 4. Create Token
    const token = jwt.sign(
      { userId: user._id, role: user.role, email },
      JWT_SECRET,
      {
        expiresIn: JWT_EXPIRES_IN,
      },
    );

    // 5. Respond with user data (excluding password)
    res.status(200).json({
      success: true,
      token,
      user: {
        id: user._id,
        email: user.email,
        role: user.role,
        status: user.status,
        walletBalance: user.walletBalance,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const createUser = async (req, res, next) => {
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
          walletBalance: 0, // Initialize wallet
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
            specialties: profileData.specialties || [],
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
    });
  } catch (error) {
    // 6. Abort transaction on error
    await session.abortTransaction();
    session.endSession();
    next(error);
  }
};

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
