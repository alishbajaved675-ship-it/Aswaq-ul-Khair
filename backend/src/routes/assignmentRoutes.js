import { Router } from "express";
import { authenticate, allow } from "../middleware/auth.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
  uploadAssignmentFile,
  uploadSubmissionFile,
} from "../middleware/assignmentUpload.js";
import * as c from "../controllers/assignmentController.js";
const r = Router();
r.use(authenticate);
r.get("/", asyncHandler(c.list));
r.post("/", allow("teacher"), uploadAssignmentFile, asyncHandler(c.create));
r.get("/:id/attachment", allow("admin", "teacher", "student"), asyncHandler(c.downloadAttachment));
r.get("/:id/submissions/:studentId/file", allow("admin", "teacher", "student"), asyncHandler(c.downloadSubmission));
r.post("/:id/submissions", allow("student"), uploadSubmissionFile, asyncHandler(c.submit));
r.delete("/:id", allow("admin", "teacher"), asyncHandler(c.remove));
export default r;
