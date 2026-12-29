import { Router } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import { authenticate } from "../middleware/auth.js";
import * as auth from "../controllers/authController.js";

const router = Router();
router.post("/login", asyncHandler(auth.login));
router.post("/register", asyncHandler(auth.register));
router.post("/forgot-password", asyncHandler(auth.forgotPassword));
router.get("/me", authenticate, asyncHandler(auth.me));
router.put("/password", authenticate, asyncHandler(auth.changePassword));
export default router;
