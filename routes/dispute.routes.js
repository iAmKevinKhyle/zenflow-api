import { Router } from "express";
import protect from "../middlewares/auth.middleware.js";
import {
  counterDispute,
  getAllDispute,
  getDispute,
  reportBooking,
} from "../controllers/dispute.controller.js";
import { rateLimiter } from "../middlewares/rateLimiter.middleware.js";

const disputeRouter = Router();

disputeRouter.use(protect);
disputeRouter.use(rateLimiter);

// Secure the route
disputeRouter.get("/", getAllDispute);
disputeRouter.get("/:bookingId", getDispute);
disputeRouter.post("/:bookingId", reportBooking);
disputeRouter.put("/:disputeId/counter", counterDispute);

export default disputeRouter;
