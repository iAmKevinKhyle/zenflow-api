import { Router } from "express";
import protect, { restrictTo } from "../middlewares/auth.middleware.js";
import {
  addAddress,
  cancelBooking,
  completeBooking,
  createBooking,
  getBookingCounts,
  getBookingDetails,
  getBookingHistory,
  getCustomerDashboardOverview,
  getMyBookings,
  getMyTopUpRequests,
  getMyTransactions,
  getProfile,
  getReviewByBooking,
  getTherapistBookingDetails,
  getTopUpFile,
  removeAddress,
  requestTopUp,
  setDefaultAddress,
  updateProfile,
  upsertReview,
} from "../controllers/customer.controller.js";
import { createUploader } from "../middlewares/upload.middleware.js";
import { rateLimiter } from "../middlewares/rateLimiter.middleware.js";
import User from "../models/user.model.js";
import advancedResults from "../middlewares/advanced-results.middleware.js";

const customerRouter = Router();
const proofUploader = createUploader("payment");

customerRouter.use(protect);
customerRouter.use(restrictTo("customer"));
customerRouter.use(rateLimiter);

customerRouter.get("/profile", getProfile);
customerRouter.patch("/profile", updateProfile);
customerRouter.post("/addresses", addAddress);
customerRouter.delete("/addresses/:addressId", removeAddress);
customerRouter.patch("/addresses/:addressId/default", setDefaultAddress);
customerRouter.post("/topup", proofUploader.single("proofImage"), requestTopUp);
customerRouter.get('/topup', getMyTopUpRequests);
customerRouter.get('/topup/file/:requestId', getTopUpFile);
customerRouter.get('/bookings', getMyBookings);
customerRouter.get('/bookings/history', getBookingHistory);
customerRouter.get('/bookings/counts', getBookingCounts);
customerRouter.get('/bookings/:id', getBookingDetails);
customerRouter.post('/bookings', createBooking);
customerRouter.patch('/bookings/:id/cancel', cancelBooking);
customerRouter.patch('/bookings/:id/complete', completeBooking);
customerRouter.post('/reviews', upsertReview);
customerRouter.get('/reviews/booking/:bookingId', getReviewByBooking);
customerRouter.get('/therapist-details/:id', getTherapistBookingDetails);
customerRouter.get('/therapists', advancedResults(User), (req, res) => {res.status(200).json(res.advancedResults)});
customerRouter.get("/overview", getCustomerDashboardOverview);
customerRouter.get("/transactions", getMyTransactions);

export default customerRouter;
