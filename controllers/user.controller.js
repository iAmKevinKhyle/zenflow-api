import User from "../models/user.model.js";
import TherapistProfile from "../models/therapist-profile.model.js";
import { deleteUploadedFileAsync } from "../middlewares/upload.middleware.js";

// @desc    Get All Users
// @route   GET /api/users
export const getAllUsers = async (req, res, next) => {
  try {
    const { role, status } = req.query;
    const query = {};

    if (role) query.role = role;
    if (status) query.status = status;

    const users = await User.find(query).select("-password").sort("-createdAt");

    res.status(200).json({ success: true, count: users.length, data: users });
  } catch (error) {
    next(error);
  }
};

// @desc    Get All Users by ID
// @route   GET /api/users/:id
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
// @route   GET /api/users/suspend/:id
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
// @route   GET /api/users/suspend/:id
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

// @desc    Suspend user by ID
// @route   GET /api/users/profile/upload
export const uploadProfilePicture = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "Please upload an image." });
    }

    // 1. Get current user (before update)
    const existingUser = await User.findById(req.user._id);

    if (!existingUser) {
      return res.status(404).json({ message: "User not found" });
    }

    // 2. Delete old profile picture
    if (existingUser.profileUrl) {
      await deleteUploadedFileAsync(existingUser.profileUrl);
    }

    // 3. Update with new file
    existingUser.profileUrl = req.file.path;
    await existingUser.save();

    res.status(200).json({
      success: true,
      message: "Profile picture updated",
      data: { profileUrl: existingUser.profileUrl },
    });

  } catch (error) {
    next(error);
  }
};
