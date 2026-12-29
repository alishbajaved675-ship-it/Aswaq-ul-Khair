import { Router } from "express";
import { authenticate, allow } from "../middleware/auth.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import * as students from "../controllers/studentController.js";

const router = Router();
router.use(authenticate);
router.get("/", asyncHandler(students.list));
router.get("/me/siblings", allow("student"), asyncHandler(students.siblings));
router.post("/", allow("admin"), asyncHandler(students.create));
router.put("/:id", allow("admin"), asyncHandler(students.update));
router.delete("/:id", allow("admin"), asyncHandler(students.remove));
export default router;
