import { Router } from "express";
import advancedResults from "../middlewares/advanced-results.middleware.js";
import { getTopRatedTherapists, isMaintenance } from "../controllers/public.controller.js";
import User from "../models/user.model.js";

const publicRouter = Router();

publicRouter.get("/top/therapist", getTopRatedTherapists);
publicRouter.get("/maintenance", isMaintenance);

export default publicRouter;
