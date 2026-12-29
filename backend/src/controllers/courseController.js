import { z } from "zod";
import { pool } from "../config/db.js";
import { AppError } from "../utils/AppError.js";

const schema = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(2000).optional().default(""),
  subjects: z.array(z.string().trim().min(2).max(120)).min(1).max(20).optional(),
});

export async function list(req, res) {
  const params = [];
  let where = '';
  if (req.user.role === 'student') { where = 'WHERE EXISTS (SELECT 1 FROM students s WHERE s.course_id=c.id AND s.user_id=?)'; params.push(req.user.id); }
  else if (req.user.role === 'parent') { where = 'WHERE EXISTS (SELECT 1 FROM students s JOIN student_guardians sg ON sg.student_id=s.id WHERE s.course_id=c.id AND sg.parent_user_id=?)'; params.push(req.user.id); }
  else if (req.user.role === 'teacher') { where = 'WHERE EXISTS (SELECT 1 FROM timetable_entries t WHERE t.course_id=c.id AND t.teacher_id=?)'; params.push(req.user.id); }
  else if (req.user.role === 'donor') return res.json([]);
  const [rows] = await pool.execute(`SELECT c.id AS internalId,c.code AS id,c.name,c.description FROM courses c ${where} ORDER BY c.name`, params);
  if (!rows.length) return res.json([]);
  const subjectSql = req.user.role === 'teacher'
    ? `SELECT DISTINCT cs.course_id,cs.name,cs.display_order FROM course_subjects cs JOIN timetable_entries t ON t.course_id=cs.course_id AND t.subject=cs.name WHERE cs.course_id IN (?) AND t.teacher_id=? ORDER BY cs.display_order,cs.name`
    : 'SELECT course_id,name,display_order FROM course_subjects WHERE course_id IN (?) ORDER BY display_order,name';
  const [subjects] = await pool.query(subjectSql, req.user.role === 'teacher' ? [rows.map((row) => row.internalId),req.user.id] : [rows.map((row) => row.internalId)]);
  res.json(rows.map(({ internalId, ...row }) => ({ ...row, subjects: subjects.filter((subject) => subject.course_id === internalId).map((subject) => subject.name) })));
}
export async function create(req, res) {
  const input = schema.parse(req.body);
  const code = `CRS-${Date.now().toString().slice(-8)}`;
  await pool.execute(
    "INSERT INTO courses (code, name, description) VALUES (?, ?, ?)",
    [code, input.name, input.description],
  );
  if (input.subjects?.length) {
    const [[course]] = await pool.execute('SELECT id FROM courses WHERE code=?', [code]);
    for (let index=0; index<input.subjects.length; index+=1) await pool.execute('INSERT INTO course_subjects (course_id,name,display_order) VALUES (?,?,?)', [course.id,input.subjects[index],index+1]);
  }
  res.status(201).json({ id: code });
}
export async function update(req, res) {
  const input = schema.parse(req.body);
  const [result] = await pool.execute(
    "UPDATE courses SET name = ?, description = ? WHERE code = ?",
    [input.name, input.description, req.params.id],
  );
  if (!result.affectedRows) throw new AppError(404, "Course not found.");
  if (input.subjects) {
    const [[course]] = await pool.execute('SELECT id FROM courses WHERE code=?', [req.params.id]);
    await pool.execute('DELETE FROM course_subjects WHERE course_id=?', [course.id]);
    for (let index=0; index<input.subjects.length; index+=1) await pool.execute('INSERT INTO course_subjects (course_id,name,display_order) VALUES (?,?,?)', [course.id,input.subjects[index],index+1]);
  }
  res.json({ message: "Course updated." });
}
export async function remove(req, res) {
  const [result] = await pool.execute("DELETE FROM courses WHERE code = ?", [
    req.params.id,
  ]);
  if (!result.affectedRows) throw new AppError(404, "Course not found.");
  res.status(204).end();
}
