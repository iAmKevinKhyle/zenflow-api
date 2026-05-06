import { Router } from "express";
import { authLimiter, rateLimiter } from "../middlewares/rateLimiter.middleware.js";
import { validateUser } from "../middlewares/validator.middleware.js";
import { changePassword, createUser, loginUser } from "../controllers/auth.controller.js";
import protect from "../middlewares/auth.middleware.js";

const authRouter = Router();

authRouter.post("/sign-in", authLimiter, loginUser);
authRouter.post("/sign-up", authLimiter, validateUser, createUser);
authRouter.patch("/change-password", protect, authLimiter, changePassword);

export default authRouter;
