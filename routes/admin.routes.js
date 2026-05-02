import { Router } from "express";
import protect, { restrictTo } from "../middlewares/auth.middleware.js";
import { rateLimiter } from "../middlewares/rateLimiter.middleware.js";
import {
  getAllTopUpRequests,
  getPlatformStats,
  getRevenueReport,
  getTopUpRequest,
  processTopUp,
  toggleMaintenance,
  verifyTherapist,
  viewDocument,
} from "../controllers/admin.controller.js";

const adminRouter = Router();

adminRouter.use(protect);
adminRouter.use(restrictTo("admin"));
adminRouter.use(rateLimiter);

adminRouter.patch("/verify/:id", verifyTherapist);
adminRouter.get("/topup", getAllTopUpRequests);
adminRouter.get("/topup/:id", getTopUpRequest);
adminRouter.patch("/topup/:id", processTopUp);
adminRouter.get("/stats", getPlatformStats);
adminRouter.patch("/settings/maintenance", toggleMaintenance);
adminRouter.get("/reports/revenue", getRevenueReport);
adminRouter.get("/documents/:therapistId", viewDocument);

export default adminRouter;
