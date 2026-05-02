import { Router } from "express";
import protect, { restrictTo } from "../middlewares/auth.middleware.js";
import { rateLimiter } from "../middlewares/rateLimiter.middleware.js";
import {
  getAllTopUpRequests,
  getDashboardAnalytics,
  getRevenueReport,
  getTopUpRequest,
  isMaintenance,
  processTopUp,
  toggleMaintenance,
  verifyTherapist,
  viewDocument,
} from "../controllers/admin.controller.js";
import TopUpRequest from "../models/top-up.model.js";
import advancedResults from "../middlewares/advanced-results.middleware.js";

const adminRouter = Router();

adminRouter.use(protect);
adminRouter.use(restrictTo("admin"));
adminRouter.use(rateLimiter);

adminRouter.patch("/verify/:id", verifyTherapist);
adminRouter.get("/topup", advancedResults(TopUpRequest, "customerId", "firstName lastName"), (req, res) => {res.status(200).json(res.advancedResults)});
adminRouter.get("/topup/:id", getTopUpRequest);
adminRouter.patch("/topup/:id", processTopUp);
adminRouter.get("/stats", getDashboardAnalytics);
adminRouter.patch("/settings/maintenance", toggleMaintenance);
adminRouter.get("/reports/revenue", getRevenueReport);
adminRouter.get("/documents/:therapistId", viewDocument);
adminRouter.get("/maintenance", isMaintenance);

export default adminRouter;
