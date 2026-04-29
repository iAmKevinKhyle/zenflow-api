import { Router } from "express";
import protect, { restrictTo } from "../middlewares/auth.middleware.js";
import { rateLimiter } from "../middlewares/rateLimiter.middleware.js";
import {
  getAllUsers,
  getUser,
  suspendUser,
} from "../controllers/user.controller.js";
import User from "../models/user.model.js";
import advancedUserResults from "../middlewares/advanced-user-result.middleware.js";
import { validateUser } from "../middlewares/validator.middleware.js";

const userRouter = Router();

userRouter.get("/", protect, restrictTo('admin'), rateLimiter, advancedUserResults(User), (req, res) => {res.status(200).json(res.advancedUserResults)});
userRouter.get("/:id", protect, rateLimiter, getUser);
userRouter.patch("/suspend/:id", protect, restrictTo('admin'), rateLimiter, suspendUser);
userRouter.delete("/:id", (req, res) => res.send({ title: "DELETE USERS" }));

export default userRouter;
