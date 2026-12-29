import { Router } from "express";
import { authenticate, allow } from "../middleware/auth.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import * as controller from "../controllers/academicSessionController.js";

const router = Router();
router.use(authenticate, allow("admin"));
router.get("/progressions", asyncHandler(controller.listProgressions));
router.put("/progressions", asyncHandler(controller.saveProgressions));
router.get("/promotion-candidates", asyncHandler(controller.promotionCandidates));
router.get("/promotions", asyncHandler(controller.promotionHistory));
router.post("/promotions/bulk", asyncHandler(controller.processPromotions));
router.get("/graduates", asyncHandler(controller.graduates));
router.get("/", asyncHandler(controller.listSessions));
router.post("/", asyncHandler(controller.createSession));
router.put("/:id/status", asyncHandler(controller.updateSessionStatus));
export default router;
