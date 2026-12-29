import { unlink } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { pool } from "../config/db.js";
import { assignmentUploadRoot } from "../middleware/assignmentUpload.js";
import { AppError } from "../utils/AppError.js";
import { todayIso } from "../utils/validation.js";

const storedFilePath = (folder, storedName) =>
  path.join(assignmentUploadRoot, folder, path.basename(storedName));

async function removeUploadedFile(folder, storedName) {
  if (!storedName) return;
  await unlink(storedFilePath(folder, storedName)).catch(() => {});
}

export async function list(req, res) {
  if (req.user.role === "donor" || req.user.role === "parent")
    return res.json([]);
  const params=[]; let where='';
  if (req.user.role === 'student') { where='WHERE EXISTS (SELECT 1 FROM students s WHERE s.course_id=a.course_id AND s.user_id=?)'; params.push(req.user.id); }
  if (req.user.role === 'teacher') { where='WHERE a.teacher_id=?'; params.push(req.user.id); }
  const [assignments] = await pool.execute(
    `SELECT a.id,a.title,a.subject,a.description,DATE(a.created_at) AS startDate,a.due_date AS dueDate,a.teacher_id,c.code AS courseId,c.name AS courseName,
      a.attachment_original_name AS attachmentName,a.attachment_mime_type AS attachmentType,
      a.attachment_size AS attachmentSize
     FROM assignments a JOIN courses c ON c.id=a.course_id ${where} ORDER BY a.due_date DESC`, params,
  );
  if (!assignments.length) return res.json([]);
  const [submissions] = await pool.query(
    `SELECT sub.assignment_id,st.roll_no AS studentId,st.name AS studentName,st.user_id,
      sub.file_original_name AS fileName,sub.file_mime_type AS fileType,
      sub.file_size AS fileSize,sub.submitted_at AS submittedAt
     FROM assignment_submissions sub
     JOIN students st ON st.id=sub.student_id
     WHERE sub.assignment_id IN (?)`,
    [assignments.map((assignment) => assignment.id)],
  );
  res.json(
    assignments.map(({ teacher_id, ...assignment }) => ({
      ...assignment,
      id: String(assignment.id),
      attachmentUrl: assignment.attachmentName
        ? `/assignments/${assignment.id}/attachment`
        : null,
      submissions: submissions
        .filter(
          (submission) =>
            submission.assignment_id === assignment.id &&
            (req.user.role !== "student" ||
              submission.user_id === req.user.id),
        )
        .map(({ assignment_id, user_id, ...submission }) => ({
          ...submission,
          downloadUrl: `/assignments/${assignment.id}/submissions/${encodeURIComponent(submission.studentId)}/file`,
        })),
    })),
  );
}

export async function create(req, res) {
  try {
    const input = z
      .object({
        title: z.string().min(2).max(160),
        subject: z.string().min(1).max(120),
        courseId: z.string().min(1).max(30),
        description: z.string().max(5000).optional().default(""),
        dueDate: z.iso.date(),
      })
      .parse(req.body);
    if (input.dueDate < todayIso())
      throw new AppError(422, "Assignment due date cannot be in the past.");
    const [[course]] = await pool.execute('SELECT id FROM courses WHERE code=?', [input.courseId]);
    if (!course) throw new AppError(422, 'Selected class does not exist.');
    const [[subject]] = await pool.execute('SELECT id FROM course_subjects WHERE course_id=? AND name=?', [course.id,input.subject]);
    if (!subject) throw new AppError(422, 'Select a subject configured for this class.');
    const [[assigned]] = await pool.execute('SELECT id FROM timetable_entries WHERE course_id=? AND subject=? AND teacher_id=? LIMIT 1', [course.id,input.subject,req.user.id]);
    if (req.user.role === 'teacher' && !assigned) throw new AppError(403, 'You may publish assignments only for a subject assigned to you.');
    const [result] = await pool.execute(
      `INSERT INTO assignments
       (title,subject,description,due_date,teacher_id,course_id,attachment_stored_name,
        attachment_original_name,attachment_mime_type,attachment_size)
       VALUES (?,?,?,?,?,?,?,?,?,?)`,
      [
        input.title,
        input.subject,
        input.description,
        input.dueDate,
        req.user.id,
        course.id,
        req.file?.filename || null,
        req.file?.originalname || null,
        req.file?.mimetype || null,
        req.file?.size || null,
      ],
    );
    res.status(201).json({ id: String(result.insertId) });
  } catch (error) {
    await removeUploadedFile("teacher", req.file?.filename);
    throw error;
  }
}

export async function submit(req, res) {
  if (!req.file)
    throw new AppError(422, "Select a PDF or Word document to submit.");
  try {
    const [[assignment]] = await pool.execute(
      "SELECT id,due_date FROM assignments WHERE id=?",
      [req.params.id],
    );
    if (!assignment) throw new AppError(404, "Assignment not found.");
    if (new Date(`${assignment.due_date}T23:59:59`) < new Date())
      throw new AppError(422, "The submission deadline has passed.");

    const [[student]] = await pool.execute(
      "SELECT id,roll_no FROM students WHERE user_id=?",
      [req.user.id],
    );
    if (!student)
      throw new AppError(422, "No student profile is linked to this account.");
    const [[previous]] = await pool.execute(
      "SELECT file_stored_name FROM assignment_submissions WHERE assignment_id=? AND student_id=?",
      [req.params.id, student.id],
    );
    await pool.execute(
      `INSERT INTO assignment_submissions
       (assignment_id,student_id,file_stored_name,file_original_name,file_mime_type,file_size,submitted_at)
       VALUES (?,?,?,?,?,?,NOW())
       ON DUPLICATE KEY UPDATE file_stored_name=VALUES(file_stored_name),
       file_original_name=VALUES(file_original_name),file_mime_type=VALUES(file_mime_type),
       file_size=VALUES(file_size),submitted_at=NOW()`,
      [
        req.params.id,
        student.id,
        req.file.filename,
        req.file.originalname,
        req.file.mimetype,
        req.file.size,
      ],
    );
    await removeUploadedFile("students", previous?.file_stored_name);
    res.status(201).json({ message: "Assignment file submitted." });
  } catch (error) {
    await removeUploadedFile("students", req.file.filename);
    throw error;
  }
}

export async function downloadAttachment(req, res) {
  const [[assignment]] = await pool.execute(
    `SELECT teacher_id,attachment_stored_name,attachment_original_name
     FROM assignments WHERE id=?`,
    [req.params.id],
  );
  if (!assignment) throw new AppError(404, "Assignment not found.");
  if (!assignment.attachment_stored_name)
    throw new AppError(404, "This assignment has no attachment.");
  if (req.user.role === "teacher" && assignment.teacher_id !== req.user.id)
    throw new AppError(403, "You cannot access another teacher's attachment.");
  res.download(
    storedFilePath("teacher", assignment.attachment_stored_name),
    assignment.attachment_original_name,
  );
}

export async function downloadSubmission(req, res) {
  const [[submission]] = await pool.execute(
    `SELECT a.teacher_id,st.user_id,sub.file_stored_name,sub.file_original_name
     FROM assignment_submissions sub
     JOIN assignments a ON a.id=sub.assignment_id
     JOIN students st ON st.id=sub.student_id
     WHERE sub.assignment_id=? AND st.roll_no=?`,
    [req.params.id, req.params.studentId],
  );
  if (!submission?.file_stored_name)
    throw new AppError(404, "Submission file not found.");
  const authorized =
    req.user.role === "admin" ||
    (req.user.role === "teacher" && submission.teacher_id === req.user.id) ||
    (req.user.role === "student" && submission.user_id === req.user.id);
  if (!authorized) throw new AppError(403, "You cannot access this submission.");
  res.download(
    storedFilePath("students", submission.file_stored_name),
    submission.file_original_name,
  );
}

export async function remove(req, res) {
  const [[assignment]] = await pool.execute(
    "SELECT teacher_id,attachment_stored_name FROM assignments WHERE id=?",
    [req.params.id],
  );
  if (!assignment) throw new AppError(404, "Assignment not found.");
  if (req.user.role === "teacher" && assignment.teacher_id !== req.user.id)
    throw new AppError(403, "You cannot delete another teacher's assignment.");
  const [submissions] = await pool.execute(
    "SELECT file_stored_name FROM assignment_submissions WHERE assignment_id=?",
    [req.params.id],
  );
  await pool.execute("DELETE FROM assignments WHERE id=?", [req.params.id]);
  await removeUploadedFile("teacher", assignment.attachment_stored_name);
  await Promise.all(
    submissions.map((submission) =>
      removeUploadedFile("students", submission.file_stored_name),
    ),
  );
  res.status(204).end();
}
