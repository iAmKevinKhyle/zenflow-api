import jwt from "jsonwebtoken";
import { JWT_SECRET } from "../config/env.js";
import User from "../models/user.model.js";

const protect = async (req, res, next) => {
  try {
    if (!JWT_SECRET) {
      throw new Error("JWT_SECRET is not defined");
    }

    // 1. Extract token safely
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const token = authHeader.split(" ")[1];

    // 2. Verify token
    let decoded;
    try {
      decoded = jwt.verify(token, JWT_SECRET);
    } catch (err) {
      return res.status(401).json({
        message: "Invalid or expired token",
      });
    }

    // 3. Validate payload structure
    if (!decoded?.userId) {
      return res.status(401).json({ message: "Invalid token payload" });
    }

    // 4. Fetch user (lean for performance)
    const user = await User.findById(decoded.userId).select("-password").lean();

    if (!user) {
      return res.status(401).json({ message: "User no longer exists" });
    }

    // 5. Attach user context
    req.user = user;

    next();
  } catch (error) {
    // 6. Avoid leaking internal errors in production
    console.error("Auth middleware error:", error);

    res.status(401).json({
      message: "Unauthorized",
    });
  }
};

export const restrictTo = (...roles) => {
  const allowedRoles = roles.map((r) => r.toLowerCase());

  return (req, res, next) => {
    if (
      !req.user ||
      !req.user.role ||
      !allowedRoles.includes(String(req.user.role).toLowerCase())
    ) {
      return res.status(403).json({ message: "Forbidden" });
    }
    next();
  };
};

export default protect;
