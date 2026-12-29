import { Router } from "express";
import { authenticate, allow } from "../middleware/auth.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import * as controller from "../controllers/attendanceController.js";
const router = Router();
router.use(authenticate);
router.get("/", asyncHandler(controller.list));
router.post("/", allow("admin", "teacher"), asyncHandler(controller.save));
export default router;
