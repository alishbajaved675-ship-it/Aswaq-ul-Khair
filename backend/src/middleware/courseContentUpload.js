import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import multer from "multer";
import { AppError } from "../utils/AppError.js";

export const courseContentRoot = fileURLToPath(new URL("../../uploads/course-content/", import.meta.url));
mkdirSync(courseContentRoot, { recursive: true });
const allowed = new Map([
  [".pdf", "application/pdf"], [".doc", "application/msword"],
  [".docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"],
]);
const upload = multer({
  storage: multer.diskStorage({ destination: courseContentRoot, filename: (req,file,done) => done(null,`${randomUUID()}${path.extname(file.originalname).toLowerCase()}`) }),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
  fileFilter: (req,file,done) => {
    const expected = allowed.get(path.extname(file.originalname).toLowerCase());
    if (!expected || expected !== file.mimetype) return done(new AppError(415,"Only PDF, DOC, and DOCX course-content files are allowed."));
    done(null,true);
  },
}).single("file");
export function uploadCourseContent(req,res,next) {
  upload(req,res,error => {
    if (error?.code === "LIMIT_FILE_SIZE") return next(new AppError(413,"Course content must not exceed 10 MB."));
    next(error || undefined);
  });
}
