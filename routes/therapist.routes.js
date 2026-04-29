import { Router } from "express";
import protect, { restrictTo } from "../middlewares/auth.middleware.js";
import { getMyProfile, updateMyProfile } from "../controllers/therapist.controller.js";

const therapistRouter = Router();

therapistRouter.use(protect);
therapistRouter.use(restrictTo('therapist'))

therapistRouter.get("/profile", getMyProfile)
therapistRouter.patch("/profile", updateMyProfile)

export default therapistRouter;