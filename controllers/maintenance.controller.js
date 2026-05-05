import Settings from "../models/setting.model.js";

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