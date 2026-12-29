import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import multer from "multer";
import { AppError } from "../utils/AppError.js";

export const feeProofRoot = fileURLToPath(new URL("../../uploads/fee-proofs/", import.meta.url));
mkdirSync(feeProofRoot, { recursive: true });

const allowed = new Map([
  [".pdf", "application/pdf"],
  [".png", "image/png"],
  [".jpg", "image/jpeg"],
  [".jpeg", "image/jpeg"],
]);

const upload = multer({
  storage: multer.diskStorage({
    destination: feeProofRoot,
    filename: (req, file, done) => done(null, `${randomUUID()}${path.extname(file.originalname).toLowerCase()}`),
  }),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, done) => {
    const expected = allowed.get(path.extname(file.originalname).toLowerCase());
    if (!expected || expected !== file.mimetype)
      return done(new AppError(415, "Payment proof must be a PDF, PNG, or JPG file."));
    done(null, true);
  },
}).single("proof");

export function uploadFeeProof(req, res, next) {
  upload(req, res, (error) => {
    if (error?.code === "LIMIT_FILE_SIZE") return next(new AppError(413, "Payment proof must not exceed 5 MB."));
    next(error || undefined);
  });
}
