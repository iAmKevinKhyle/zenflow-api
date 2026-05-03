import { Router } from "express";
import advancedResults from "../middlewares/advanced-results.middleware.js";
import { getAvatar, getTopRatedTherapists, isMaintenance } from "../controllers/public.controller.js";
import User from "../models/user.model.js";

const publicRouter = Router();

publicRouter.get("/top/therapist", getTopRatedTherapists);
publicRouter.get("/maintenance", isMaintenance);
publicRouter.get('/avatar/:filename', getAvatar);

export default publicRouter;
