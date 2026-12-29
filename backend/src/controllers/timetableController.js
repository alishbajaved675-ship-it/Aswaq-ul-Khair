import { z } from "zod";
import { pool } from "../config/db.js";
import { AppError } from "../utils/AppError.js";
const schema = z.object({
  courseId: z.string().trim().min(1).max(30),
  subject: z.string().min(1).max(120),
  teacher: z.string().max(120).optional().default(""),
  teacherId: z.string().uuid().optional().or(z.literal("")),
  day: z.enum([
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday",
  ]),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Enter a valid time in 24-hour HH:MM format."),
  room: z.string().max(50).optional().default(""),
});
function normalizeTime(value) {
  const match = value.match(/^(\d{2}):(\d{2})$/);
  let hour = Number(match[1]);
  const minute = match[2];
  return `${String(hour).padStart(2, "0")}:${minute}:00`;
}
export async function list(req, res) {
  let where = "";
  const params = [];
  if (req.user.role === "teacher") {
    where = " WHERE (t.teacher_id=? OR t.teacher_name=?)";
    params.push(req.user.id, req.user.name);
  } else if (req.user.role === "student") {
    where = ` WHERE EXISTS (SELECT 1 FROM student_course_enrollments e
      JOIN students s ON s.id=e.student_id
      WHERE e.course_id=t.course_id AND e.status='Active' AND s.user_id=?)`;
    params.push(req.user.id);
  } else if (req.user.role === "parent") {
    where = ` WHERE EXISTS (SELECT 1 FROM student_course_enrollments e
      JOIN student_guardians sg ON sg.student_id=e.student_id
      WHERE e.course_id=t.course_id AND e.status='Active' AND sg.parent_user_id=?)`;
    params.push(req.user.id);
  } else if (req.user.role === "donor") {
    return res.json([]);
  }
  const [rows] = await pool.execute(
    `SELECT t.id,c.id AS internalCourseId,t.subject,COALESCE(u.name,t.teacher_name) AS teacher,u.public_id AS teacherId,c.code AS courseId,c.name AS courseName,t.day_of_week AS day,TIME_FORMAT(t.start_time,'%H:%i') AS time,t.room FROM timetable_entries t LEFT JOIN users u ON u.id=t.teacher_id LEFT JOIN courses c ON c.id=t.course_id${where} ORDER BY FIELD(t.day_of_week,'Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'),t.start_time`,
    params,
  );
  let linkedStudents = [];
  if (req.user.role === "parent") {
    [linkedStudents] = await pool.execute(
      `SELECT e.course_id,s.roll_no AS id,s.name FROM student_course_enrollments e
       JOIN students s ON s.id=e.student_id JOIN student_guardians sg ON sg.student_id=s.id
       WHERE e.status='Active' AND sg.parent_user_id=? ORDER BY s.name`, [req.user.id],
    );
  }
  res.json(rows.map(({ internalCourseId, ...row }) => ({ ...row, id: String(row.id),
    ...(req.user.role === "parent" ? { students: linkedStudents.filter((student) => student.course_id === internalCourseId).map(({ course_id, ...student }) => student) } : {}) })));
}
async function teacherInternal(publicId) {
  if (!publicId) return null;
  const [[u]] = await pool.execute(
    "SELECT id FROM users WHERE public_id=? AND role='teacher'",
    [publicId],
  );
  return u?.id || null;
}
export async function create(req, res) {
  const i = schema.parse(req.body);
  const [[course]] = await pool.execute("SELECT id FROM courses WHERE code=?", [i.courseId]);
  if (!course) throw new AppError(422, "Selected course does not exist.");
  const [[subject]] = await pool.execute('SELECT id FROM course_subjects WHERE course_id=? AND name=?', [course.id,i.subject]);
  if (!subject) throw new AppError(422, 'Select a subject configured for this class.');
  const teacherId =
    req.user.role === "teacher"
      ? req.user.id
      : await teacherInternal(i.teacherId);
  const teacherName = req.user.role === "teacher" ? req.user.name : i.teacher;
  const [result] = await pool.execute(
    "INSERT INTO timetable_entries (course_id,subject,teacher_id,teacher_name,day_of_week,start_time,room) VALUES (?,?,?,?,?,?,?)",
    [course.id, i.subject, teacherId, teacherName, i.day, normalizeTime(i.time), i.room],
  );
  res.status(201).json({ id: String(result.insertId) });
}
export async function update(req, res) {
  const i = schema.parse(req.body);
  const [[course]] = await pool.execute("SELECT id FROM courses WHERE code=?", [i.courseId]);
  if (!course) throw new AppError(422, "Selected course does not exist.");
  const [[subject]] = await pool.execute('SELECT id FROM course_subjects WHERE course_id=? AND name=?', [course.id,i.subject]);
  if (!subject) throw new AppError(422, 'Select a subject configured for this class.');
  const teacherId =
    req.user.role === "teacher"
      ? req.user.id
      : await teacherInternal(i.teacherId);
  const teacherName = req.user.role === "teacher" ? req.user.name : i.teacher;
  const ownerClause =
    req.user.role === "teacher"
      ? " AND (teacher_id = ? OR teacher_name = ?)"
      : "";
  const [result] = await pool.execute(
    `UPDATE timetable_entries SET course_id=?,subject=?,teacher_id=?,teacher_name=?,day_of_week=?,start_time=?,room=? WHERE id=?${ownerClause}`,
    [
      course.id,
      i.subject,
      teacherId,
      teacherName,
      i.day,
      normalizeTime(i.time),
      i.room,
      req.params.id,
      ...(req.user.role === "teacher" ? [req.user.id, req.user.name] : []),
    ],
  );
  if (!result.affectedRows)
    throw new AppError(404, "Timetable entry not found.");
  res.json({ message: "Timetable updated." });
}
export async function remove(req, res) {
  const ownerClause =
    req.user.role === "teacher"
      ? " AND (teacher_id = ? OR teacher_name = ?)"
      : "";
  const [x] = await pool.execute(
    `DELETE FROM timetable_entries WHERE id=?${ownerClause}`,
    [
      req.params.id,
      ...(req.user.role === "teacher" ? [req.user.id, req.user.name] : []),
    ],
  );
  if (!x.affectedRows) throw new AppError(404, "Timetable entry not found.");
  res.status(204).end();
}
