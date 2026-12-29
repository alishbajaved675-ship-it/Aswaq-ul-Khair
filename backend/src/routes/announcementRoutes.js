import { Router } from "express";
import { authenticate, allow } from "../middleware/auth.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import * as c from "../controllers/announcementController.js";
const r = Router();
r.use(authenticate);
r.get("/", asyncHandler(c.list));
r.post("/", allow("admin", "teacher"), asyncHandler(c.create));
export default r;
