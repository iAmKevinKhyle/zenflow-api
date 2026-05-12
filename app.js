import express from "express";
import cors from "cors"

import { PORT } from "./config/env.js";

import errorMiddleware from "./middlewares/error.middleware.js";
import cookieParser from "cookie-parser";
import connectToDatabase from "./database/mongoose.js";
import authorize from "./middlewares/auth.middleware.js";
import authRouter from "./routes/auth.routes.js";
import userRouter from "./routes/user.routes.js";
import adminRouter from "./routes/admin.routes.js";
import checkMaintenance from "./middlewares/maintenance.middleware.js";
import therapistRouter from "./routes/therapist.routes.js";
import scheduleRouter from "./routes/schedule.routes.js";
import customerRouter from "./routes/customer.routes.js";
import fileRouter from "./routes/file.routes.js";
import publicRouter from "./routes/public.routes.js";
import maintenanceRouter from "./routes/maintenance.routes.js";
import startBookingCleanupTask from "./jobs/booking-cleanup.js";
import disputeRouter from "./routes/dispute.routes.js";

const app = express();

// Middlewares
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());

// route pass maintenance check
app.use("/api/v1/", maintenanceRouter);
app.use("/api/v1/files", fileRouter);

// Global Maintenance Check
app.use(checkMaintenance);

// Routes
app.use("/api/v1/public", publicRouter);
app.use("/api/v1/auth", authRouter);
app.use("/api/v1/users", userRouter);
app.use("/api/v1/admin", adminRouter);
app.use("/api/v1/therapist", therapistRouter);
app.use("/api/v1/customer", customerRouter);
app.use("/api/v1/schedule", scheduleRouter);
app.use("/api/v1/disputes", disputeRouter);

// Jobs
startBookingCleanupTask();

// Error Middleware
app.use(errorMiddleware);

app.listen(PORT, async () => {
  console.log(`Server is running on  http://localhost:${PORT}`);

  await connectToDatabase();
});

export default app;
