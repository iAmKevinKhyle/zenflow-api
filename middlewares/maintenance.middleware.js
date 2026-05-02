import Settings from "../models/setting.model.js";

const checkMaintenance = async (req, res, next) => {
  try {
    const settings = await Settings.findOne();

    // If settings don't exist or maintenance is OFF, proceed
    if (!settings || !settings.maintenanceMode) {
      return next();
    }

    // ALWAYS allow Admin routes to bypass maintenance so you don't lock yourself out!
    // Also allow the login route so admins can authenticate.
    if (
      req.originalUrl.startsWith("/api/v1/admin") ||
      req.originalUrl === "/api/v1/auth/sign-in"
    ) {
      return next();
    }

    // Block everyone else
    res.status(503).json({
      success: false,
      message: settings.maintenanceMessage,
      mode: "maintenance",
    });
  } catch (error) {
    next(error); // Pass DB errors to global handler
  }
};

export default checkMaintenance;
