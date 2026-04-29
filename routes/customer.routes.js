import { Router } from "express";
import protect, { restrictTo } from "../middlewares/auth.middleware.js";
import {
  addAddress,
  getProfile,
  removeAddress,
  setDefaultAddress,
  updateProfile,
} from "../controllers/customer.controller.js";

const customerRouter = Router();

customerRouter.use(protect);
customerRouter.use(restrictTo("customer"));

customerRouter.get("/profile", getProfile);
customerRouter.patch("/profile", updateProfile);
customerRouter.post("/addresses", addAddress);
customerRouter.delete("/addresses/:addressId", removeAddress);
customerRouter.patch("/addresses/:addressId/default", setDefaultAddress);

export default customerRouter;
