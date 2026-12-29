import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import multer from "multer";
import { AppError } from "../utils/AppError.js";

export const assignmentUploadRoot = fileURLToPath(
  new URL("../../uploads/assignments/", import.meta.url),
);

const allowedFiles = new Map([
  [".pdf", "application/pdf"],
  [".doc", "application/msword"],
  [
    ".docx",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ],
]);

function createUpload(folder) {
  const destination = path.join(assignmentUploadRoot, folder);
  mkdirSync(destination, { recursive: true });
  return multer({
    storage: multer.diskStorage({
      destination,
      filename: (req, file, callback) =>
        callback(null, `${randomUUID()}${path.extname(file.originalname).toLowerCase()}`),
    }),
    limits: { fileSize: 10 * 1024 * 1024, files: 1 },
    fileFilter: (req, file, callback) => {
      const extension = path.extname(file.originalname).toLowerCase();
      const expectedMime = allowedFiles.get(extension);
      if (!expectedMime || file.mimetype !== expectedMime)
        return callback(
          new AppError(415, "Only PDF, DOC, and DOCX files are allowed."),
        );
      callback(null, true);
    },
  }).single("file");
}

function friendlyUpload(upload) {
  return (req, res, next) =>
    upload(req, res, (error) => {
      if (!error) return next();
      if (error.code === "LIMIT_FILE_SIZE")
        return next(new AppError(413, "The file must not exceed 10 MB."));
      return next(error);
    });
}

export const uploadAssignmentFile = friendlyUpload(createUpload("teacher"));
export const uploadSubmissionFile = friendlyUpload(createUpload("students"));
