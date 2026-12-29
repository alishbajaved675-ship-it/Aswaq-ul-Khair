import { Router } from "express";
import { authenticate, allow } from "../middleware/auth.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import * as c from "../controllers/settingsController.js";
const r = Router();
r.use(authenticate);
r.get("/", asyncHandler(c.get));
r.put("/", allow("admin"), asyncHandler(c.update));
export default r;
