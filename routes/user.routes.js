import { Router } from "express";
import protect, { restrictTo } from "../middlewares/auth.middleware.js";
import { rateLimiter } from "../middlewares/rateLimiter.middleware.js";
import {
  activateUser,
  getAllUsers,
  getUser,
  suspendUser,
  uploadProfilePicture,
} from "../controllers/user.controller.js";
import User from "../models/user.model.js";
import advancedUserResults from "../middlewares/advanced-user-result.middleware.js";
import { validateUser } from "../middlewares/validator.middleware.js";
import { createUploader } from "../middlewares/upload.middleware.js";

const userRouter = Router();
const profileUploader = createUploader('profile');

userRouter.use(protect);
userRouter.use(rateLimiter);

userRouter.get("/", restrictTo('admin'), advancedUserResults(User), (req, res) => {res.status(200).json(res.advancedUserResults)});
userRouter.get("/:id", getUser);
userRouter.patch("/suspend/:id", restrictTo('admin'), suspendUser);
userRouter.patch("/activate/:id", restrictTo('admin'), activateUser);
userRouter.post("/upload-avatar", profileUploader.single('image'), uploadProfilePicture);

export default userRouter;
