import { Router } from "express";
import protect, { restrictTo } from "../middlewares/auth.middleware.js";
import { rateLimiter } from "../middlewares/rateLimiter.middleware.js";
import {
  activateUser,
  addNewUser,
  changePassword,
  getAllPayoutRequests,
  getAllTopUpRequests,
  getDashboardAnalytics,
  getPayoutById,
  getRevenueReport,
  getTopUpRequest,
  getUser,
  processPayoutRequest,
  processTopUp,
  resolveDispute,
  suspendUser,
  toggleMaintenance,
  verifyTherapist,
  viewDocument,
} from "../controllers/admin.controller.js";
import TopUpRequest from "../models/top-up.model.js";
import advancedResults from "../middlewares/advanced-results.middleware.js";
import Transaction from "../models/transaction.model.js";
import { validateUser } from "../middlewares/validator.middleware.js";
import User from "../models/user.model.js";

const adminRouter = Router();

adminRouter.use(protect);
adminRouter.use(restrictTo("admin"));
adminRouter.use(rateLimiter);

adminRouter.get("/", advancedResults(User), (req, res) => {res.status(200).json(res.advancedResults)});
adminRouter.patch("/verify/:id", verifyTherapist);
adminRouter.get("/topup", advancedResults(TopUpRequest, "customerId", "firstName lastName"), (req, res) => {res.status(200).json(res.advancedResults)});
adminRouter.get("/topup/:id", getTopUpRequest);
adminRouter.patch("/topup/:id", processTopUp);
adminRouter.get("/stats", getDashboardAnalytics);
adminRouter.patch("/settings/maintenance", toggleMaintenance);
adminRouter.get("/reports/revenue", getRevenueReport);
adminRouter.get("/documents/:therapistId", viewDocument);

// adminRouter.get("/payout", advancedResults(Transaction, "customerId", "firstName lastName"), (req, res) => {res.status(200).json(res.advancedResults)});
adminRouter.get("/payout", getAllPayoutRequests);
adminRouter.get("/payout/:id", getPayoutById);
adminRouter.patch("/payout/:id", processPayoutRequest);

adminRouter.post("/create-user", validateUser, addNewUser);
adminRouter.get("/users/:id", getUser);
adminRouter.patch("/users/suspend/:id", suspendUser);
adminRouter.patch("/users/activate/:id", activateUser);
adminRouter.patch("/change-password", changePassword);
adminRouter.post("/disputes/:disputeId/resolve", resolveDispute);

export default adminRouter;
