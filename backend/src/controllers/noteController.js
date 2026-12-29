import { z } from "zod";
import { pool, withTransaction } from "../config/db.js";
import { AppError } from "../utils/AppError.js";

const noteInput = z.object({
  studentId: z.string().trim().min(1).max(30).optional(),
  className: z.string().trim().min(1).max(120).optional(),
  title: z.string().trim().min(2).max(160),
  note: z.string().trim().min(2).max(5000),
}).refine((input) => input.studentId || input.className, {
  message: "Select a class or student.",
});

const noteSelect = `
  SELECT n.id, s.roll_no AS studentId, s.name AS studentName, c.name AS className,
         n.title, n.note_text AS note, u.name AS teacherName,
         DATE_FORMAT(n.created_at,'%Y-%m-%d') AS date,
         n.teacher_id AS teacherInternalId
  FROM student_notes n
  JOIN students s ON s.id = n.student_id
  LEFT JOIN courses c ON c.id = s.course_id
  JOIN users u ON u.id = n.teacher_id`;

export async function list(req, res) {
  const clauses = [];
  const params = [];
  if (req.user.role === "teacher") {
    clauses.push("n.teacher_id = ?");
    params.push(req.user.id);
  } else if (req.user.role === "student") {
    clauses.push("s.user_id = ?");
    params.push(req.user.id);
  } else if (req.user.role === "parent") {
    clauses.push(
      "EXISTS (SELECT 1 FROM student_guardians sg WHERE sg.student_id=s.id AND sg.parent_user_id=?)",
    );
    params.push(req.user.id);
  } else if (req.user.role === "donor") return res.json([]);

  const [rows] = await pool.execute(
    `${noteSelect}${clauses.length ? ` WHERE ${clauses.join(" AND ")}` : ""} ORDER BY n.created_at DESC`,
    params,
  );
  res.json(
    rows.map(({ teacherInternalId, ...row }) => ({
      ...row,
      id: String(row.id),
    })),
  );
}

export async function create(req, res) {
  const input = noteInput.parse(req.body);
  if (input.className) {
    const created = await withTransaction(async (connection) => {
      const [students] = await connection.execute(
        `SELECT s.id
         FROM students s
         JOIN courses c ON c.id=s.course_id
         WHERE c.name=? AND s.status <> 'Inactive'`,
        [input.className],
      );
      if (!students.length)
        throw new AppError(422, "No active students were found in the selected class.");
      const placeholders = students.map(() => "(?,?,?,?)").join(",");
      const values = students.flatMap((student) => [
        student.id,
        req.user.id,
        input.title,
        input.note,
      ]);
      await connection.execute(
        `INSERT INTO student_notes (student_id,teacher_id,title,note_text) VALUES ${placeholders}`,
        values,
      );
      return students.length;
    });
    return res.status(201).json({
      className: input.className,
      recipientCount: created,
      message: `Note shared with ${created} student${created === 1 ? "" : "s"}.`,
    });
  }
  const [[student]] = await pool.execute(
    "SELECT id FROM students WHERE roll_no=?",
    [input.studentId],
  );
  if (!student) throw new AppError(404, "Student not found.");
  const [result] = await pool.execute(
    "INSERT INTO student_notes (student_id,teacher_id,title,note_text) VALUES (?,?,?,?)",
    [student.id, req.user.id, input.title, input.note],
  );
  res.status(201).json({ id: String(result.insertId) });
}

export async function update(req, res) {
  const input = z
    .object({
      title: z.string().trim().min(2).max(160),
      note: z.string().trim().min(2).max(5000),
    })
    .parse(req.body);
  const params = [input.title, input.note, req.params.id];
  const authorClause = req.user.role === "admin" ? "" : " AND teacher_id=?";
  if (authorClause) params.push(req.user.id);
  const [result] = await pool.execute(
    `UPDATE student_notes SET title=?,note_text=? WHERE id=?${authorClause}`,
    params,
  );
  if (!result.affectedRows) throw new AppError(404, "Note not found.");
  res.json({ message: "Note updated." });
}

export async function remove(req, res) {
  const params = [req.params.id];
  const authorClause = req.user.role === "admin" ? "" : " AND teacher_id=?";
  if (authorClause) params.push(req.user.id);
  const [result] = await pool.execute(
    `DELETE FROM student_notes WHERE id=?${authorClause}`,
    params,
  );
  if (!result.affectedRows) throw new AppError(404, "Note not found.");
  res.status(204).end();
}
