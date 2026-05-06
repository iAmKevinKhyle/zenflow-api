import { Router } from "express";
import { isMaintenance } from "../controllers/maintenance.controller.js";
import { rateLimiter } from "../middlewares/rateLimiter.middleware.js";

const maintenanceRouter = Router();

maintenanceRouter.use(rateLimiter)

maintenanceRouter.get("/maintenance", isMaintenance);

export default maintenanceRouter;
