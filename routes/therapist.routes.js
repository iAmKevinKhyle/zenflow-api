import { Router } from "express";
import protect, { restrictTo } from "../middlewares/auth.middleware.js";
import { exportTransactionsCSV, getMyProfile, getMyTransactions, getUpcomingBookings, requestWithdrawal, updateMyProfile } from "../controllers/therapist.controller.js";

const therapistRouter = Router();

therapistRouter.use(protect);
therapistRouter.use(restrictTo('therapist'))

therapistRouter.get("/profile", getMyProfile)
therapistRouter.patch("/profile", updateMyProfile)
therapistRouter.get("/transactions", getMyTransactions)
therapistRouter.get("/transactions/export", exportTransactionsCSV)
therapistRouter.post("/withdraw", requestWithdrawal)
therapistRouter.get("/bookings/upcoming", getUpcomingBookings)

export default therapistRouter;