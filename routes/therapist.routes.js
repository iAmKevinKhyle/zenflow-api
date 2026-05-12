import { Router } from "express";
import protect, { restrictTo } from "../middlewares/auth.middleware.js";
import {
  cancelBooking,
  confirmBooking,
  exportTransactionsCSV,
  getMyProfile,
  getMyTransactions,
  getTherapistStats,
  getUpcomingBookings,
  rejectBooking,
  requestWithdrawal,
  updateMyProfile,
  uploadGovernmentId,
  uploadLicense,
} from "../controllers/therapist.controller.js";
import { createUploader } from "../middlewares/upload.middleware.js";
import { rateLimiter } from "../middlewares/rateLimiter.middleware.js";

const therapistRouter = Router();
const docUpload = createUploader("document");

therapistRouter.use(protect);
therapistRouter.use(restrictTo("therapist"));
therapistRouter.use(rateLimiter);

therapistRouter.get("/profile", getMyProfile);
therapistRouter.patch("/profile", updateMyProfile);
therapistRouter.get("/transactions", getMyTransactions);
therapistRouter.get("/transactions/export", exportTransactionsCSV);
therapistRouter.post("/withdraw", requestWithdrawal);
therapistRouter.get("/bookings/upcoming", getUpcomingBookings);
therapistRouter.patch("/bookings/:id/confirm", confirmBooking);
therapistRouter.patch("/bookings/:id/reject", rejectBooking);
therapistRouter.patch("/bookings/:id/cancel", cancelBooking);
therapistRouter.get("/stats", getTherapistStats);
therapistRouter.post("/upload-license", docUpload.single('license'), uploadLicense);
therapistRouter.post("/upload-id", docUpload.single('id'), uploadGovernmentId);

export default therapistRouter;
