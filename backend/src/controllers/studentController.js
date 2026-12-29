import { z } from "zod";
import bcrypt from "bcryptjs";
import { pool, withTransaction } from "../config/db.js";
import { AppError } from "../utils/AppError.js";
import { createUser } from "../models/userModel.js";
import { strongPassword } from "../utils/validation.js";

const schema = z.object({
  name: z.string().trim().min(2).max(120),
  class: z.string().trim().min(1).max(120),
  age: z.coerce.number().int().min(3).max(100).optional(),
  guardian: z.string().max(120).optional().default(""),
  status: z
    .enum(["Active", "On Leave", "Inactive", "Graduated", "Transferred", "Withdrawn"])
    .optional()
    .default("Active"),
  email: z.string().email().optional().or(z.literal("")),
  password: strongPassword.optional(),
  parentId: z.string().uuid().optional().or(z.literal("")),
  userId: z.string().uuid().optional().or(z.literal("")),
});
const updateSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  class: z.string().trim().min(1).max(120).optional(),
  age: z.coerce.number().int().min(3).max(100).optional(),
  guardian: z.string().max(120).optional(),
  status: z.enum(["Active", "On Leave", "Inactive", "Graduated", "Transferred", "Withdrawn"]).optional(),
  email: z.string().email().optional().or(z.literal("")),
  parentId: z.string().uuid().optional().or(z.literal("")),
});

const selectStudents = `
  SELECT DISTINCT s.id AS internal_id, s.roll_no AS id, s.name, c.name AS class, s.age,
         s.guardian_name AS guardian, s.status, s.email,
         u.public_id AS userId,
         (SELECT linked_parent.public_id FROM student_guardians linked_guardian
          JOIN users linked_parent ON linked_parent.id=linked_guardian.parent_user_id
          WHERE linked_guardian.student_id=s.id ORDER BY linked_guardian.parent_user_id LIMIT 1) AS parentId
  FROM students s
  LEFT JOIN courses c ON c.id = s.course_id
  LEFT JOIN users u ON u.id = s.user_id`;

export async function list(req, res) {
  const clauses = [];
  const params = [];
  if (req.user.role === "parent") {
    clauses.push("EXISTS (SELECT 1 FROM student_guardians parent_access WHERE parent_access.student_id=s.id AND parent_access.parent_user_id=?)");
    params.push(req.user.id);
  }
  if (req.user.role === "student") {
    clauses.push("s.user_id = ?");
    params.push(req.user.id);
  }
  if (req.user.role === "teacher") {
    clauses.push("s.status = 'Active'");
    clauses.push("EXISTS (SELECT 1 FROM timetable_entries t WHERE t.course_id=s.course_id AND t.teacher_id=?)");
    params.push(req.user.id);
  }
  if (req.user.role === "donor") return res.json([]);
  const [rows] = await pool.execute(
    `${selectStudents}${clauses.length ? ` WHERE ${clauses.join(" AND ")}` : ""} ORDER BY s.roll_no`,
    params,
  );
  res.json(rows.map(({ internal_id, ...row }) => row));
}

export async function siblings(req, res) {
  if (req.user.role !== 'student') return res.json([]);
  const [rows] = await pool.execute(`SELECT DISTINCT sibling.roll_no AS id,sibling.name,c.name AS class,
      sibling.status,sibling.email,sibling.age
    FROM students current_student
    JOIN student_guardians current_guardian ON current_guardian.student_id=current_student.id
    JOIN student_guardians shared_guardian ON shared_guardian.parent_user_id=current_guardian.parent_user_id
    JOIN students sibling ON sibling.id=shared_guardian.student_id AND sibling.id<>current_student.id
    LEFT JOIN courses c ON c.id=sibling.course_id
    WHERE current_student.user_id=?
    ORDER BY sibling.name`, [req.user.id]);
  res.json(rows);
}

async function resolveRelations(connection, input) {
  const [[course]] = await connection.execute(
    "SELECT id FROM courses WHERE name = ?",
    [input.class],
  );
  if (!course) throw new AppError(422, "Selected course does not exist.");
  let userId = null;
  if (input.userId) {
    const [[user]] = await connection.execute(
      "SELECT id FROM users WHERE public_id = ? AND role = 'student'",
      [input.userId],
    );
    if (!user) throw new AppError(422, "Student login account does not exist.");
    userId = user.id;
  }
  let parentId = null;
  if (input.parentId) {
    const [[parent]] = await connection.execute(
      "SELECT id FROM users WHERE public_id = ? AND role = 'parent'",
      [input.parentId],
    );
    if (!parent)
      throw new AppError(422, "Selected parent account does not exist.");
    parentId = parent.id;
  }
  return { courseId: course.id, userId, parentId };
}

export async function create(req, res) {
  const input = schema.parse(req.body);
  await withTransaction(async (connection) => {
    const [[sequence]] = await connection.execute("SELECT COALESCE(MAX(CAST(SUBSTRING(roll_no,5) AS UNSIGNED)),0)+1 AS nextNo FROM students WHERE roll_no REGEXP '^STU-[0-9]+$'");
    const rollNo = `STU-${String(sequence.nextNo).padStart(3, "0")}`;
    const links = await resolveRelations(connection, input);
    if (!links.userId && input.email && input.password) {
      const account = await createUser(
        {
          name: input.name,
          email: input.email,
          passwordHash: await bcrypt.hash(input.password, 12),
          role: "student",
          verified: true,
        },
        connection,
      );
      links.userId = account.id;
    }
    const [result] = await connection.execute(
      `INSERT INTO students (roll_no, user_id, course_id, name, age, guardian_name, status, email)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        rollNo,
        links.userId,
        links.courseId,
        input.name,
        input.age || null,
        input.guardian || null,
        input.status,
        input.email || null,
      ],
    );
    if (links.parentId)
      await connection.execute(
        "INSERT INTO student_guardians (student_id, parent_user_id) VALUES (?, ?)",
        [result.insertId, links.parentId],
      );
    await connection.execute(
      "INSERT INTO student_course_enrollments (student_id,course_id,enrolled_at,status) VALUES (?,?,CURDATE(),'Active') ON DUPLICATE KEY UPDATE status='Active'",
      [result.insertId, links.courseId],
    );
  });
  res.status(201).json({ message: "Student created successfully." });
}

export async function update(req, res) {
  const input = updateSchema.parse(req.body);
  await withTransaction(async (connection) => {
    const [[student]] = await connection.execute(
      "SELECT id FROM students WHERE roll_no = ?",
      [req.params.id],
    );
    if (!student) throw new AppError(404, "Student not found.");
    const fields = [];
    const values = [];
    const mapping = {
      name: "name",
      age: "age",
      guardian: "guardian_name",
      status: "status",
      email: "email",
    };
    for (const [key, column] of Object.entries(mapping))
      if (input[key] !== undefined) {
        fields.push(`${column} = ?`);
        values.push(input[key] || null);
      }
    if (input.class) {
      const [[course]] = await connection.execute(
        "SELECT id FROM courses WHERE name = ?",
        [input.class],
      );
      if (!course) throw new AppError(422, "Selected course does not exist.");
      fields.push("course_id = ?");
      values.push(course.id);
      await connection.execute(
        "UPDATE student_course_enrollments SET status='Completed' WHERE student_id=? AND status='Active' AND course_id<>?",
        [student.id, course.id],
      );
      await connection.execute(
        "INSERT INTO student_course_enrollments (student_id,course_id,enrolled_at,status) VALUES (?,?,CURDATE(),'Active') ON DUPLICATE KEY UPDATE status='Active'",
        [student.id, course.id],
      );
    }
    if (fields.length)
      await connection.execute(
        `UPDATE students SET ${fields.join(", ")} WHERE id = ?`,
        [...values, student.id],
      );
    if (input.parentId !== undefined) {
      await connection.execute(
        "DELETE FROM student_guardians WHERE student_id = ?",
        [student.id],
      );
      if (input.parentId) {
        const [[parent]] = await connection.execute(
          "SELECT id FROM users WHERE public_id = ? AND role = 'parent'",
          [input.parentId],
        );
        if (!parent)
          throw new AppError(422, "Selected parent account does not exist.");
        await connection.execute(
          "INSERT INTO student_guardians (student_id, parent_user_id) VALUES (?, ?)",
          [student.id, parent.id],
        );
      }
    }
  });
  res.json({ message: "Student updated." });
}

export async function remove(req, res) {
  const [result] = await pool.execute(
    "DELETE FROM students WHERE roll_no = ?",
    [req.params.id],
  );
  if (!result.affectedRows) throw new AppError(404, "Student not found.");
  res.status(204).end();
}
