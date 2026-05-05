import { Router } from "express";
import { isMaintenance } from "../controllers/maintenance.controller.js";

const maintenanceRouter = Router();

maintenanceRouter.get("/maintenance", isMaintenance);

export default maintenanceRouter;
