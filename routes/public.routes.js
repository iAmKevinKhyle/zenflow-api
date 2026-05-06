import { Router } from "express";
import { getAvatar, getTopRatedTherapists } from "../controllers/public.controller.js";
import User from "../models/user.model.js";
import { rateLimiter } from "../middlewares/rateLimiter.middleware.js";

const publicRouter = Router();

publicRouter.use(rateLimiter)

publicRouter.get("/top/therapist", getTopRatedTherapists);
publicRouter.get('/avatar/:filename', getAvatar);

export default publicRouter;
