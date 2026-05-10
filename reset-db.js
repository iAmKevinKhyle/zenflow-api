// reset-db.js
// WARNING: Completely deletes the entire database

import mongoose from "mongoose";
import { DB_URI } from "./config/env.js";
import User from "./models/user.model.js";
import bcrypt from "bcryptjs";
import Settings from "./models/setting.model.js";

async function resetDatabase() {
  try {
    await mongoose.connect(DB_URI);

    await mongoose.connection.dropDatabase();

    console.log("Database dropped successfully");

    // create first user
    await createUser();
    await defineSettings();

    process.exit(0);
  } catch (error) {
    console.error("Reset failed:", error);

    process.exit(1);
  }
}

const createUser = async () => {
  try {
    const admin = {
      email: "super.admin@zenflow.ph",
      password: "AdminAccessOnly99",
      role: "admin",
      firstName: "Super",
      lastName: "Admin",
    };

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(admin.password, salt);

    await User.create({
      email: admin.email,
      password: hashedPassword,
      role: admin.role,
      firstName: admin.firstName,
      lastName: admin.lastName,
      status: "active",
      walletBalance: 0,
    });

    console.log("First admin has been inserted");
  } catch (error) {
    console.error("Insert failed", error);
  }
};

const defineSettings = async () => {
  try {
    await Settings.create({
      maintenanceMode: false,
      maintenanceMessage: ""
    })

    console.log("Settings has been initialize");
  } catch (error) {
    console.error("Settings failed", error);
  }
}

resetDatabase();
