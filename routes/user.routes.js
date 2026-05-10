import { Router } from "express";
import protect, { restrictTo } from "../middlewares/auth.middleware.js";
import { rateLimiter } from "../middlewares/rateLimiter.middleware.js";
import {
  activateUser,
  addAddress,
  getAllUsers,
  getUser,
  removeAddress,
  setDefaultAddress,
  suspendUser,
  uploadProfilePicture,
} from "../controllers/user.controller.js";
import User from "../models/user.model.js";
import advancedResults from "../middlewares/advanced-results.middleware.js";
import { validateUser } from "../middlewares/validator.middleware.js";
import { createUploader } from "../middlewares/upload.middleware.js";
import TherapistProfile from "../models/therapist-profile.model.js";
import catalogResults from "../middlewares/catalog.middleware.js";

const userRouter = Router();
const profileUploader = createUploader('profile');

userRouter.use(protect);
userRouter.use(rateLimiter);

userRouter.get("/", advancedResults(User), (req, res) => {res.status(200).json(res.advancedResults)});
userRouter.get("/catalog", catalogResults(), (req, res) => {res.status(200).json(res.catalogResults)});
userRouter.get("/:id", getUser);
userRouter.patch("/suspend/:id", restrictTo('admin'), suspendUser);
userRouter.patch("/activate/:id", restrictTo('admin'), activateUser);
userRouter.post("/upload-avatar", profileUploader.single('image'), uploadProfilePicture);

userRouter.post("/addresses", addAddress);
userRouter.delete("/addresses/:addressId", removeAddress);
userRouter.patch("/addresses/:addressId/default", setDefaultAddress);

export default userRouter;
