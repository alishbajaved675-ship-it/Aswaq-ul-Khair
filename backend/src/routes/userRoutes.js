import { Router } from "express";
import { authenticate, allow } from "../middleware/auth.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import * as users from "../controllers/userController.js";

const router = Router();
router.use(authenticate);
router.put("/me", asyncHandler(users.updateMe));
router.get("/", allow("admin"), asyncHandler(users.list));
router.post("/", allow("admin"), asyncHandler(users.create));
router.put("/:id", allow("admin"), asyncHandler(users.update));
router.delete("/:id", allow("admin"), asyncHandler(users.remove));
export default router;
