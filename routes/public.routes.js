import { Router } from "express";
import { getAvatar, getTopRatedTherapists } from "../controllers/public.controller.js";
import User from "../models/user.model.js";

const publicRouter = Router();

publicRouter.get("/top/therapist", getTopRatedTherapists);
publicRouter.get('/avatar/:filename', getAvatar);

export default publicRouter;
