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

// @desc    Add new address
// @route   POST /api/users/addresses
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
// @route   DELETE /api/users/addresses/:addressId
export const removeAddress = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    user.addresses = user.addresses.filter(
      (addr) => addr._id.toString() !== req.params.addressId,
    );
    await user.save();

    res.status(200).json({
      success: true,
      message: "Address removed",
      data: user.addresses,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Set an address as default
// @route   PATCH /api/users/addresses/:addressId/default
export const setDefaultAddress = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);

    // Check if the address exists in their list
    const addressExists = user.addresses.id(req.params.addressId);
    if (!addressExists) {
      return res
        .status(404)
        .json({ success: false, message: "Address not found" });
    }

    // Loop through and update logic
    user.addresses.forEach((addr) => {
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
      data: user.addresses,
    });
  } catch (error) {
    next(error);
  }
};