import { Router } from "express";
import { authenticate, allow } from "../middleware/auth.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import * as notes from "../controllers/noteController.js";

const router = Router();
router.use(authenticate);
router.get("/", asyncHandler(notes.list));
router.post("/", allow("admin", "teacher"), asyncHandler(notes.create));
router.put("/:id", allow("admin", "teacher"), asyncHandler(notes.update));
router.delete("/:id", allow("admin", "teacher"), asyncHandler(notes.remove));

export default router;
