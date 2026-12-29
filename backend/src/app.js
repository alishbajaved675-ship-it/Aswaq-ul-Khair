import express from "express";
import cors from "cors";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import { env } from "./config/env.js";
import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import studentRoutes from "./routes/studentRoutes.js";
import studentServicesRoutes from "./routes/studentServicesRoutes.js";
import courseRoutes from "./routes/courseRoutes.js";
import courseProgressRoutes from "./routes/courseProgressRoutes.js";
import courseContentRoutes from "./routes/courseContentRoutes.js";
import resultRoutes from "./routes/resultRoutes.js";
import attendanceRoutes from "./routes/attendanceRoutes.js";
import feeRoutes from "./routes/feeRoutes.js";
import announcementRoutes from "./routes/announcementRoutes.js";
import assignmentRoutes from "./routes/assignmentRoutes.js";
import timetableRoutes from "./routes/timetableRoutes.js";
import hostelRoutes from "./routes/hostelRoutes.js";
import donationRoutes from "./routes/donationRoutes.js";
import settingsRoutes from "./routes/settingsRoutes.js";
import noteRoutes from "./routes/noteRoutes.js";
import academicSessionRoutes from "./routes/academicSessionRoutes.js";
import { errorHandler, notFound } from "./middleware/error.js";

export const app = express();
app.disable("x-powered-by");
app.use(helmet());
app.use(cors({ origin: env.frontendUrl, credentials: false }));
app.use(express.json({ limit: "1mb" }));
app.use(
  "/api/auth",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 100,
    standardHeaders: "draft-8",
  }),
  authRoutes,
);
app.get("/api/health", (req, res) => res.json({ status: "ok" }));
app.use("/api/users", userRoutes);
app.use("/api/students", studentRoutes);
app.use("/api/student-services", studentServicesRoutes);
app.use("/api/courses", courseRoutes);
app.use("/api/course-progress", courseProgressRoutes);
app.use("/api/course-content", courseContentRoutes);
app.use("/api/results", resultRoutes);
app.use("/api/attendance", attendanceRoutes);
app.use("/api/fees", feeRoutes);
app.use("/api/announcements", announcementRoutes);
app.use("/api/assignments", assignmentRoutes);
app.use("/api/timetables", timetableRoutes);
app.use("/api/hostel-rooms", hostelRoutes);
app.use("/api/donations", donationRoutes);
app.use("/api/settings", settingsRoutes);
app.use("/api/notes", noteRoutes);
app.use("/api/academic-sessions", academicSessionRoutes);
app.use(notFound);
app.use(errorHandler);
