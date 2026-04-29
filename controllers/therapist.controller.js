import TherapistProfile from "../models/therapist-profile.model.js";

// @desc    Get current therapist profile
// @route   GET /api/therapist/profile
export const getMyProfile = async (req, res, next) => {
  try {
    // req.user.id comes from the 'protect' middleware
    const profile = await TherapistProfile.findOne({ userId: req.user._id }).populate('userId', 'firstName lastName email status');

    if (!profile) {
      return res.status(404).json({ success: false, message: 'Profile not found' });
    }

    res.status(200).json({ success: true, data: profile });
  } catch (error) {
    next(error);
  }
};

// @desc    Update profile and toggle working status
// @route   PATCH /api/therapist/profile
export const updateMyProfile = async (req, res, next) => {
  try {
    const { bio, specialties, experience, availability, isAcceptingBookings } = req.body;

    // Filter fields to prevent therapists from self-verifying or changing their rating
    const updateData = {};
    if (bio !== undefined) updateData.bio = bio;
    if (specialties) updateData.specialties = specialties;
    if (experience) updateData.experience = experience;
    if (availability) updateData.availability = availability;
    if (isAcceptingBookings !== undefined) updateData.isAcceptingBookings = isAcceptingBookings;

    const profile = await TherapistProfile.findOneAndUpdate(
      { userId: req.user._id },
      { $set: updateData },
      { returnDocument: 'after', runValidators: true }
    );

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      data: profile
    });
  } catch (error) {
    next(error);
  }
};