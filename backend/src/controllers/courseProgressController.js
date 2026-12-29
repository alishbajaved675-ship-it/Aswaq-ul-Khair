import { z } from "zod";
import { pool } from "../config/db.js";
import { AppError } from "../utils/AppError.js";
import { todayIso } from "../utils/validation.js";

const lessonSchema = z.object({
  courseId: z.string().trim().min(1).max(30),
  subject: z.string().trim().min(2).max(120),
  date: z.iso.date(),
  topic: z.string().trim().min(2).max(160),
  description: z.string().trim().max(2000).optional().default(""),
  homework: z.string().trim().max(1000).optional().default(""),
  coveragePercent: z.coerce.number().int().min(0).max(100),
});

const sevenDaysAgo = () => {
  const date = new Date(`${todayIso()}T00:00:00`);
  date.setDate(date.getDate() - 7);
  return date.toISOString().slice(0, 10);
};

export async function list(req, res) {
  const params = [];
  let extraJoin = "";
  let where = "";
  if (req.user.role === "student") { where = "WHERE s.user_id=?"; params.push(req.user.id); }
  if (req.user.role === "parent") {
    extraJoin = "JOIN student_guardians sg ON sg.student_id=s.id";
    where = "WHERE sg.parent_user_id=?";
    params.push(req.user.id);
  }
  if (req.user.role === "teacher") {
    extraJoin = "JOIN (SELECT DISTINCT course_id FROM timetable_entries WHERE teacher_id=? AND course_id IS NOT NULL) assigned ON assigned.course_id=c.id";
    params.push(req.user.id);
  }
  const [enrollments] = await pool.execute(
    `SELECT e.id,s.roll_no AS studentId,s.name AS studentName,c.id AS internalCourseId,c.code AS courseId,
      c.name AS courseName,c.description,DATE_FORMAT(e.enrolled_at,'%Y-%m-%d') AS enrolledAt,e.status
     FROM student_course_enrollments e JOIN students s ON s.id=e.student_id JOIN courses c ON c.id=e.course_id
     ${extraJoin} ${where} ORDER BY s.name,c.name`, params,
  );
  if (!enrollments.length) return res.json([]);
  const courseIds = [...new Set(enrollments.map((row) => row.internalCourseId))];
  const [lessons] = await pool.query(
    `SELECT l.id,l.course_id,l.subject,DATE_FORMAT(l.lesson_date,'%Y-%m-%d') AS date,l.topic,l.description,l.homework,
      l.coverage_percent AS coveragePercent,u.name AS teacherName,u.public_id AS teacherId
     FROM course_lessons l JOIN users u ON u.id=l.teacher_id WHERE l.course_id IN (?)
     ORDER BY l.lesson_date DESC,l.id DESC`, [courseIds],
  );
  const [teachers] = await pool.query(
    `SELECT t.course_id,GROUP_CONCAT(DISTINCT COALESCE(u.name,t.teacher_name) ORDER BY COALESCE(u.name,t.teacher_name) SEPARATOR ', ') AS teacherNames
     FROM timetable_entries t LEFT JOIN users u ON u.id=t.teacher_id WHERE t.course_id IN (?) GROUP BY t.course_id`, [courseIds],
  );
  const subjectSql = req.user.role === "teacher"
    ? `SELECT DISTINCT cs.course_id,cs.name,cs.display_order FROM course_subjects cs
       JOIN timetable_entries t ON t.course_id=cs.course_id AND t.subject=cs.name
       WHERE cs.course_id IN (?) AND t.teacher_id=? ORDER BY cs.display_order,cs.name`
    : `SELECT course_id,name,display_order FROM course_subjects WHERE course_id IN (?) ORDER BY display_order,name`;
  const [subjects] = await pool.query(subjectSql, req.user.role === "teacher" ? [courseIds,req.user.id] : [courseIds]);
  res.json(enrollments.map(({ internalCourseId, ...row }) => {
    const courseSubjects = subjects.filter((subject)=>subject.course_id===internalCourseId).map((subject)=>subject.name);
    const courseLessons = lessons.filter((lesson) => lesson.course_id === internalCourseId && courseSubjects.includes(lesson.subject)).map(({ course_id, ...lesson }) => ({ ...lesson, id: String(lesson.id) }));
    const subjectProgress = courseSubjects.map((subject) => { const subjectLessons=courseLessons.filter((lesson)=>lesson.subject===subject); return { subject,lessons:subjectLessons,progress:subjectLessons.length?Number(subjectLessons[0].coveragePercent):0 }; });
    return { ...row, id: String(row.id), subjects: courseSubjects, subjectProgress, progress: subjectProgress.length ? Math.round(subjectProgress.reduce((sum,item)=>sum+item.progress,0)/subjectProgress.length) : 0,
      teacherNames: teachers.find((entry) => entry.course_id === internalCourseId)?.teacherNames || "Teacher not assigned", lessons: courseLessons };
  }));
}

export async function createLesson(req, res) {
  const input = lessonSchema.parse(req.body);
  if (input.date > todayIso()) throw new AppError(422, "A completed lesson cannot be dated in the future.");
  if (input.date < sevenDaysAgo()) throw new AppError(422, "Lesson records can only be entered or corrected within seven days.");
  const [[course]] = await pool.execute("SELECT id FROM courses WHERE code=?", [input.courseId]);
  if (!course) throw new AppError(422, "Selected course does not exist.");
  const [[validSubject]] = await pool.execute('SELECT id FROM course_subjects WHERE course_id=? AND name=?', [course.id,input.subject]);
  if (!validSubject) throw new AppError(422, "Select a subject configured for this class.");
  if (req.user.role === "teacher") {
    const [[assigned]] = await pool.execute("SELECT id FROM timetable_entries WHERE course_id=? AND subject=? AND teacher_id=? LIMIT 1", [course.id,input.subject,req.user.id]);
    if (!assigned) throw new AppError(403, "You may record progress only for a subject assigned to you.");
  }
  const [[previous]] = await pool.execute("SELECT MAX(coverage_percent) AS value FROM course_lessons WHERE course_id=? AND subject=? AND lesson_date<=?", [course.id,input.subject,input.date]);
  const [[next]] = await pool.execute("SELECT MIN(coverage_percent) AS value FROM course_lessons WHERE course_id=? AND subject=? AND lesson_date>?", [course.id,input.subject,input.date]);
  if (previous.value !== null && input.coveragePercent < Number(previous.value)) throw new AppError(422, `Coverage cannot be lower than the previous ${previous.value}% record.`);
  if (next.value !== null && input.coveragePercent > Number(next.value)) throw new AppError(422, `Coverage cannot exceed the later ${next.value}% record.`);
  const [result] = await pool.execute(
    `INSERT INTO course_lessons (course_id,teacher_id,subject,lesson_date,topic,description,homework,coverage_percent)
     VALUES (?,?,?,?,?,?,?,?)`, [course.id,req.user.id,input.subject,input.date,input.topic,input.description || null,input.homework || null,input.coveragePercent],
  );
  res.status(201).json({ id: String(result.insertId), message: "Lesson progress published to students and parents." });
}

export async function removeLesson(req, res) {
  const params = [req.params.id];
  let owner = "";
  if (req.user.role === "teacher") { owner = " AND teacher_id=?"; params.push(req.user.id); }
  const [result] = await pool.execute(`DELETE FROM course_lessons WHERE id=? AND lesson_date>=DATE_SUB(CURDATE(),INTERVAL 7 DAY)${owner}`, params);
  if (!result.affectedRows) throw new AppError(404, "Lesson not found, not owned by you, or older than seven days.");
  res.status(204).end();
}
