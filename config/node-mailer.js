import { APP_EMAIL, APP_PASSWORD } from "./env.js";
import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: APP_EMAIL,
    pass: APP_PASSWORD,
  },
});

export const accountEmail = APP_EMAIL;

export default transporter;
