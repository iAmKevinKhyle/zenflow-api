import Settings from "../models/setting.model.js";
import Therapist from "../models/therapist-profile.model.js";

// @desc    is maintenance
// @route   GET /api/maintenance
export const isMaintenance = async (req, res, next) => {
  try {
    const settings = await Settings.findOne();

    res.status(200).json({
      success: true,
      isMaintenance: settings.maintenanceMode,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get top 6 rated therapists with user details
 * @route   GET /api/v1/public (filtered by rating)
 * @access  Public
 */
export const getTopRatedTherapists = async (req, res) => {
  try {
    const therapists = await Therapist.find({ 
        isVerified: true, 
        isAcceptingBookings: true 
      })
      .populate({
        path: "userId",
        select: "firstName lastName profileUrl",
      })
      .sort({ ratingAverage: -1 }) // Sort by highest rating first
      .limit(6); // Keep it to the top 6

    res.status(200).json({
      success: true,
      count: therapists.length,
      data: therapists,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server Error: Could not retrieve top therapists",
      error: error.message,
    });
  }
};