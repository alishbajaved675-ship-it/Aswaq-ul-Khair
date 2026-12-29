import { Router } from "express";
import { authenticate, allow } from "../middleware/auth.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import * as controller from "../controllers/resultController.js";
const router = Router();
router.use(authenticate);
router.get("/", asyncHandler(controller.list));
router.post("/bulk", allow("admin", "teacher"), asyncHandler(controller.createBulk));
router.post("/", allow("admin", "teacher"), asyncHandler(controller.create));
router.put("/:id", allow("admin", "teacher"), asyncHandler(controller.update));
router.delete(
  "/:id",
  allow("admin", "teacher"),
  asyncHandler(controller.remove),
);
export default router;
