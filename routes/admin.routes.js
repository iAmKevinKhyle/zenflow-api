import { Router } from "express";
import protect, { restrictTo } from "../middlewares/auth.middleware.js";
import { rateLimiter } from "../middlewares/rateLimiter.middleware.js";
import { getPlatformStats, getRevenueReport, processTopUp, toggleMaintenance, verifyTherapist, viewDocument } from "../controllers/admin.controller.js";

const adminRouter = Router();

// todo: add rate limiter to all routes

adminRouter.patch("/verify/:id", protect, restrictTo("admin"), rateLimiter, verifyTherapist)
adminRouter.patch("/topup/:id", protect, restrictTo("admin"), rateLimiter, processTopUp)
adminRouter.get("/stats", protect, restrictTo("admin"), rateLimiter, getPlatformStats)
adminRouter.patch("/settings/maintenance", protect, restrictTo("admin"), rateLimiter, toggleMaintenance)
adminRouter.get('/reports/revenue', protect, restrictTo('admin'), rateLimiter, getRevenueReport);
adminRouter.get('/documents/:therapistId', protect, restrictTo('admin'), rateLimiter, viewDocument);

export default adminRouter;