import { z } from 'zod';
import { pool, withTransaction } from '../config/db.js';
import { AppError } from '../utils/AppError.js';

const assessmentTypes = ['Assignment', 'Quiz', 'Midterm Exam', 'Final Exam'];
const gradeFor = (percentage) => percentage >= 90 ? 'A+' : percentage >= 80 ? 'A' : percentage >= 70 ? 'B' : percentage >= 60 ? 'C' : 'F';
const percentageFor = (obtained, total) => Number(((obtained / total) * 100).toFixed(2));

const select = `SELECT r.id,s.roll_no AS studentId,s.name AS student,c.code AS courseId,c.name AS className,
  r.subject,r.marks,r.obtained_marks AS obtainedMarks,r.total_marks AS totalMarks,
  r.assessment_type AS assessmentType,r.assessment_title AS assessmentTitle,r.grade,r.status,
  DATE_FORMAT(r.created_at,'%Y-%m-%d') AS recordedDate,
  (r.created_at>=DATE_SUB(NOW(),INTERVAL 7 DAY)) AS editable,r.recorded_by AS recordedBy
  FROM results r JOIN students s ON s.id=r.student_id JOIN courses c ON c.id=COALESCE(r.course_id,s.course_id)
  JOIN course_subjects cs ON cs.course_id=c.id AND cs.name=r.subject`;

export async function list(req, res) {
  let where = '';
  const params = [];
  if (req.user.role === 'student') { where = " WHERE s.user_id=? AND r.status='Published'"; params.push(req.user.id); }
  if (req.user.role === 'parent') { where = " JOIN student_guardians sg ON sg.student_id=s.id WHERE sg.parent_user_id=? AND r.status='Published'"; params.push(req.user.id); }
  if (req.user.role === 'teacher') { where = ' WHERE EXISTS (SELECT 1 FROM timetable_entries t WHERE t.course_id=COALESCE(r.course_id,s.course_id) AND t.subject=r.subject AND t.teacher_id=?)'; params.push(req.user.id); }
  if (req.user.role === 'donor') return res.json([]);
  const [rows] = await pool.execute(`${select}${where} ORDER BY r.created_at DESC,r.id DESC`, params);
  res.json(rows.map(({ recordedBy, ...result }) => ({
    ...result,
    id: String(result.id),
    marks: Number(result.marks),
    obtainedMarks: Number(result.obtainedMarks ?? result.marks),
    totalMarks: Number(result.totalMarks || 100),
    editable: Boolean(result.editable) && (req.user.role !== 'teacher' || recordedBy === req.user.id),
  })));
}

async function resolveAssignedCourse(connection, courseId, subject, teacherId, role) {
  const [[course]] = await connection.execute('SELECT id,name FROM courses WHERE code=?', [courseId]);
  if (!course) throw new AppError(422, 'Selected class does not exist.');
  const [[validSubject]] = await connection.execute('SELECT id FROM course_subjects WHERE course_id=? AND name=?', [course.id, subject]);
  if (!validSubject) throw new AppError(422, 'Select a subject configured for this class.');
  if (role === 'teacher') {
    const [[assigned]] = await connection.execute('SELECT id FROM timetable_entries WHERE course_id=? AND subject=? AND teacher_id=? LIMIT 1', [course.id, subject, teacherId]);
    if (!assigned) throw new AppError(403, 'You can record results only for a subject assigned to you.');
  }
  return course;
}

export async function createBulk(req, res) {
  const input = z.object({
    courseId: z.string().min(1).max(30),
    subject: z.string().min(1).max(120),
    assessmentType: z.enum(assessmentTypes),
    assessmentTitle: z.string().trim().max(160).optional().default(''),
    totalMarks: z.coerce.number().positive().max(1000),
    status: z.enum(['Draft', 'Published']).optional().default('Published'),
    results: z.array(z.object({ studentId: z.string().min(1), obtainedMarks: z.coerce.number().min(0) })).min(1),
  }).parse(req.body);
  if (input.results.some((item) => item.obtainedMarks > input.totalMarks)) throw new AppError(422, 'Obtained marks cannot exceed total marks.');
  const count = await withTransaction(async (connection) => {
    const course = await resolveAssignedCourse(connection, input.courseId, input.subject, req.user.id, req.user.role);
    let saved = 0;
    for (const item of input.results) {
      const [[student]] = await connection.execute(`SELECT id FROM students WHERE roll_no=? AND course_id=? AND status='Active'`, [item.studentId, course.id]);
      if (!student) throw new AppError(422, `Student ${item.studentId} is not actively enrolled in the selected class.`);
      const percentage = percentageFor(item.obtainedMarks, input.totalMarks);
      await connection.execute(
        `INSERT INTO results (student_id,course_id,subject,marks,obtained_marks,total_marks,assessment_type,assessment_title,grade,status,recorded_by)
         VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
        [student.id,course.id,input.subject,percentage,item.obtainedMarks,input.totalMarks,input.assessmentType,input.assessmentTitle || null,gradeFor(percentage),input.status,req.user.id],
      );
      saved += 1;
    }
    return saved;
  });
  res.status(201).json({ count, message: `${count} student results saved successfully.` });
}

export async function create(req, res) {
  const input = z.object({
    studentId: z.string(),subject: z.string().min(1).max(120),marks: z.coerce.number().min(0).max(100),
    assessmentType: z.enum(assessmentTypes).optional().default('Assignment'),
    status: z.enum(['Draft','Published']).optional().default('Published'),
  }).parse(req.body);
  const [[student]] = await pool.execute("SELECT s.id,s.course_id,c.code AS courseId FROM students s JOIN courses c ON c.id=s.course_id WHERE s.roll_no=? AND s.status='Active'", [input.studentId]);
  if (!student) throw new AppError(422, 'Student not found.');
  await resolveAssignedCourse(pool, student.courseId, input.subject, req.user.id, req.user.role);
  const [result] = await pool.execute(
    `INSERT INTO results (student_id,course_id,subject,marks,obtained_marks,total_marks,assessment_type,grade,status,recorded_by)
     VALUES (?,?,?,?,?,100,?,?,?,?)`,
    [student.id,student.course_id,input.subject,input.marks,input.marks,input.assessmentType,gradeFor(input.marks),input.status,req.user.id],
  );
  res.status(201).json({ id: String(result.insertId) });
}

export async function update(req, res) {
  const input = z.object({
    obtainedMarks: z.coerce.number().min(0).optional(),marks: z.coerce.number().min(0).optional(),
    totalMarks: z.coerce.number().positive().max(1000).optional(),status: z.enum(['Draft','Published']).optional().default('Published'),
  }).refine((value) => value.obtainedMarks !== undefined || value.marks !== undefined, 'Enter obtained marks.').parse(req.body);
  const [[existing]] = await pool.execute('SELECT obtained_marks AS obtainedMarks,total_marks AS totalMarks FROM results WHERE id=?', [req.params.id]);
  if (!existing) throw new AppError(404, 'Result not found.');
  const obtained = Number(input.obtainedMarks ?? input.marks);
  const total = Number(input.totalMarks ?? existing.totalMarks ?? 100);
  if (obtained > total) throw new AppError(422, 'Obtained marks cannot exceed total marks.');
  const percentage = percentageFor(obtained, total);
  const ownerClause = req.user.role === 'teacher' ? ' AND recorded_by=? AND created_at>=DATE_SUB(NOW(),INTERVAL 7 DAY)' : '';
  const [result] = await pool.execute(`UPDATE results SET marks=?,obtained_marks=?,total_marks=?,grade=?,status=? WHERE id=?${ownerClause}`,
    [percentage,obtained,total,gradeFor(percentage),input.status,req.params.id,...(req.user.role === 'teacher' ? [req.user.id] : [])]);
  if (!result.affectedRows) throw new AppError(404, 'Result not found, not owned by you, or older than seven days.');
  res.json({ message: 'Result updated successfully.' });
}

export async function remove(req, res) {
  const ownerClause = req.user.role === 'teacher' ? ' AND recorded_by=? AND created_at>=DATE_SUB(NOW(),INTERVAL 7 DAY)' : '';
  const [result] = await pool.execute(`DELETE FROM results WHERE id=?${ownerClause}`, [req.params.id,...(req.user.role === 'teacher' ? [req.user.id] : [])]);
  if (!result.affectedRows) throw new AppError(404, 'Result not found, not owned by you, or older than seven days.');
  res.status(204).end();
}
