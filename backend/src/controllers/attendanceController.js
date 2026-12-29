import { z } from "zod";
import { pool, withTransaction } from "../config/db.js";
import { AppError } from "../utils/AppError.js";
import { todayIso } from "../utils/validation.js";

export async function list(req, res) {
  const params = [];
  let accessJoin = "";
  let accessWhere = "";
  if (req.user.role === "student") {
    accessJoin =
      " JOIN attendance_records access_ar ON access_ar.session_id = s.id JOIN students access_st ON access_st.id = access_ar.student_id AND access_st.course_id=s.course_id";
    accessWhere = " WHERE access_st.user_id = ?";
    params.push(req.user.id);
  } else if (req.user.role === "parent") {
    accessJoin =
      " JOIN attendance_records access_ar ON access_ar.session_id = s.id JOIN students access_st ON access_st.id=access_ar.student_id AND access_st.course_id=s.course_id JOIN student_guardians access_sg ON access_sg.student_id = access_st.id";
    accessWhere = " WHERE access_sg.parent_user_id = ?";
    params.push(req.user.id);
  } else if (req.user.role === "teacher") {
    accessWhere = ` WHERE EXISTS (SELECT 1 FROM timetable_entries t
      WHERE t.course_id=s.course_id AND t.subject=s.subject AND t.teacher_id=?)`;
    params.push(req.user.id);
  } else if (req.user.role === "donor") return res.json([]);

  const [sessions] = await pool.execute(
    `SELECT DISTINCT s.id, DATE_FORMAT(s.attendance_date,'%Y-%m-%d') AS date, s.class_name AS class,s.subject
     FROM attendance_sessions s${accessJoin}${accessWhere} ORDER BY date DESC`,
    params,
  );
  if (!sessions.length) return res.json([]);
  const recordParams = [sessions.map((s) => s.id)];
  let recordAccess = "";
  if (req.user.role === "student") {
    recordAccess = " AND st.user_id = ?";
    recordParams.push(req.user.id);
  }
  if (req.user.role === "parent") {
    recordAccess =
      " AND EXISTS (SELECT 1 FROM student_guardians sg WHERE sg.student_id = st.id AND sg.parent_user_id = ?)";
    recordParams.push(req.user.id);
  }
  const [records] = await pool.query(
    `SELECT ar.session_id, st.roll_no AS id, st.name, st.roll_no AS roll, ar.status
     FROM attendance_records ar JOIN students st ON st.id = ar.student_id
     WHERE ar.session_id IN (?)${recordAccess} ORDER BY st.roll_no`,
    recordParams,
  );
  res.json(
    sessions.map((session) => ({
      id: String(session.id),
      date: session.date,
      class: session.class,
      subject: session.subject,
      records: records
        .filter((r) => r.session_id === session.id)
        .map(({ session_id, ...record }) => record),
    })),
  );
}

export async function save(req, res) {
  const input = z
    .object({
      class: z.string().min(1).max(120),
      subject: z.string().min(1).max(120),
      date: z.iso.date(),
      records: z
        .array(
          z.object({
            id: z.string(),
            status: z.enum(["present", "absent"]),
          }),
        )
        .min(1)
        .refine((records) => new Set(records.map((record) => record.id)).size === records.length, "Each student may appear only once."),
    })
    .parse(req.body);
  const [[existingSession]] = await pool.execute(
    "SELECT id,attendance_date FROM attendance_sessions WHERE class_name=? AND subject=? AND attendance_date=?",
    [input.class, input.subject, input.date],
  );
  if (!existingSession && input.date !== todayIso())
    throw new AppError(422, "New attendance can only be marked for today.");
  if (existingSession) {
    const ageInDays = Math.floor(
      (Date.now() - new Date(`${input.date}T00:00:00`).getTime()) / 86400000,
    );
    if (ageInDays > 7)
      throw new AppError(
        422,
        "Attendance can only be modified within seven days of the attendance date.",
      );
  }
  const sessionId = await withTransaction(async (connection) => {
    const [[course]] = await connection.execute(
      "SELECT id FROM courses WHERE name = ?",
      [input.class],
    );
    if (!course) throw new AppError(422, "Selected attendance course does not exist.");
    const [[subject]] = await connection.execute('SELECT id FROM course_subjects WHERE course_id=? AND name=?', [course.id,input.subject]);
    if (!subject) throw new AppError(422, 'Select a subject configured for this class.');
    if (req.user.role === 'teacher') {
      const [[assigned]] = await connection.execute('SELECT id FROM timetable_entries WHERE course_id=? AND subject=? AND teacher_id=? LIMIT 1', [course.id,input.subject,req.user.id]);
      if (!assigned) throw new AppError(403, 'You can mark attendance only for a subject assigned to you.');
    }
    await connection.execute(
      `INSERT INTO attendance_sessions (course_id, class_name, subject, attendance_date, marked_by)
       VALUES (?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE marked_by = VALUES(marked_by)`,
      [course?.id || null, input.class, input.subject, input.date, req.user.id],
    );
    const [[session]] = await connection.execute(
      "SELECT id FROM attendance_sessions WHERE class_name = ? AND subject=? AND attendance_date = ?",
      [input.class, input.subject, input.date],
    );
    for (const record of input.records) {
      const [[student]] = await connection.execute(
        `SELECT s.id FROM students s JOIN courses c ON c.id=s.course_id
         WHERE s.roll_no=? AND c.name=? AND s.status='Active'`,
        [record.id, input.class],
      );
      if (!student) throw new AppError(422, `Student ${record.id} is not actively enrolled in ${input.class}.`);
      await connection.execute(
          `INSERT INTO attendance_records (session_id, student_id, status) VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE status = VALUES(status)`,
          [session.id, student.id, record.status],
        );
    }
    return session.id;
  });
  res.status(201).json({ id: String(sessionId) });
}
