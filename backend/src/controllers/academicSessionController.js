import { z } from "zod";
import { pool, withTransaction } from "../config/db.js";
import { AppError } from "../utils/AppError.js";

const decisions = ["Promoted", "Repeat Class", "Graduated", "Transferred", "Withdrawn", "Result Pending"];
const sessionInput = z.object({
  name: z.string().trim().min(4).max(80),
  startDate: z.iso.date(),
  endDate: z.iso.date(),
}).refine((value) => value.endDate > value.startDate, { message: "Session end date must be after its start date.", path: ["endDate"] });

export async function listSessions(req, res) {
  const [rows] = await pool.execute(`SELECT s.id,s.name,DATE_FORMAT(s.start_date,'%Y-%m-%d') AS startDate,
    DATE_FORMAT(s.end_date,'%Y-%m-%d') AS endDate,s.status,DATE_FORMAT(s.created_at,'%Y-%m-%d') AS createdDate,
    COUNT(p.id) AS processedStudents,SUM(p.decision='Promoted') AS promotedStudents,SUM(p.decision='Graduated') AS graduatedStudents
    FROM academic_sessions s LEFT JOIN student_promotions p ON p.session_id=s.id
    GROUP BY s.id ORDER BY s.start_date DESC,s.id DESC`);
  res.json(rows.map((row) => ({ ...row, id: String(row.id), processedStudents: Number(row.processedStudents || 0), promotedStudents: Number(row.promotedStudents || 0), graduatedStudents: Number(row.graduatedStudents || 0) })));
}

export async function createSession(req, res) {
  const input = sessionInput.parse(req.body);
  const [overlap] = await pool.execute("SELECT id FROM academic_sessions WHERE start_date<=? AND end_date>=? LIMIT 1", [input.endDate, input.startDate]);
  if (overlap.length) throw new AppError(422, "These dates overlap an existing academic session.");
  const [result] = await pool.execute("INSERT INTO academic_sessions (name,start_date,end_date,created_by) VALUES (?,?,?,?)", [input.name, input.startDate, input.endDate, req.user.id]);
  res.status(201).json({ id: String(result.insertId), message: "Academic session created." });
}

export async function updateSessionStatus(req, res) {
  const input = z.object({ status: z.enum(["Planned", "Active", "Closed"]) }).parse(req.body);
  await withTransaction(async (connection) => {
    const [[session]] = await connection.execute("SELECT id,status FROM academic_sessions WHERE id=? FOR UPDATE", [req.params.id]);
    if (!session) throw new AppError(404, "Academic session not found.");
    if (session.status === "Closed") throw new AppError(422, "A closed academic session cannot be reopened.");
    if (input.status === "Active") {
      const [[active]] = await connection.execute("SELECT id FROM academic_sessions WHERE status='Active' AND id<>? LIMIT 1", [session.id]);
      if (active) throw new AppError(422, "Close the current active session before activating another session.");
    }
    if (input.status === "Closed" && session.status !== "Active") throw new AppError(422, "Only an active session can be closed.");
    if (input.status === "Closed") {
      const [[pending]] = await connection.execute("SELECT COUNT(*) AS count FROM student_promotions WHERE session_id=? AND decision='Result Pending'", [session.id]);
      if (Number(pending.count)) throw new AppError(422, `Resolve ${pending.count} pending student decision${Number(pending.count) === 1 ? "" : "s"} before closing this session.`);
      const [[unprocessed]] = await connection.execute(`SELECT COUNT(*) AS count FROM students s WHERE s.status IN ('Active','On Leave')
        AND NOT EXISTS (SELECT 1 FROM student_promotions p WHERE p.session_id=? AND p.student_id=s.id)`, [session.id]);
      if (Number(unprocessed.count)) throw new AppError(422, `Process ${unprocessed.count} remaining active student${Number(unprocessed.count) === 1 ? "" : "s"} before closing this session.`);
    }
    await connection.execute("UPDATE academic_sessions SET status=? WHERE id=?", [input.status, session.id]);
  });
  res.json({ message: input.status === "Closed" ? "Academic session closed successfully." : `Session marked as ${input.status.toLowerCase()}.` });
}

export async function listProgressions(req, res) {
  const [rows] = await pool.execute(`SELECT source.code AS fromCourseId,source.name AS fromCourse,
    destination.code AS toCourseId,destination.name AS toCourse,cp.is_terminal AS isTerminal
    FROM course_progressions cp JOIN courses source ON source.id=cp.from_course_id
    LEFT JOIN courses destination ON destination.id=cp.to_course_id ORDER BY source.name`);
  res.json(rows.map((row) => ({ ...row, isTerminal: Boolean(row.isTerminal) })));
}

export async function saveProgressions(req, res) {
  const input = z.object({ rules: z.array(z.object({
    fromCourseId: z.string().min(1).max(30),
    toCourseId: z.string().max(30).nullable().optional(),
    isTerminal: z.boolean().optional().default(false),
  })).max(100) }).parse(req.body);
  await withTransaction(async (connection) => {
    const [courses] = await connection.execute("SELECT id,code FROM courses");
    const byCode = new Map(courses.map((course) => [course.code, course.id]));
    const graph = new Map();
    for (const rule of input.rules) {
      const fromId = byCode.get(rule.fromCourseId);
      const toId = rule.toCourseId ? byCode.get(rule.toCourseId) : null;
      if (!fromId || (rule.toCourseId && !toId)) throw new AppError(422, "One of the selected classes no longer exists.");
      if (!rule.isTerminal && !toId) throw new AppError(422, "Select the next class or mark the current class as a final class.");
      if (fromId === toId) throw new AppError(422, "A class cannot progress to itself.");
      if (toId) graph.set(fromId, toId);
    }
    for (const start of graph.keys()) {
      const visited = new Set(); let current = start;
      while (graph.has(current)) { if (visited.has(current)) throw new AppError(422, "Class progression rules cannot contain a cycle."); visited.add(current); current = graph.get(current); }
    }
    await connection.execute("DELETE FROM course_progressions");
    for (const rule of input.rules) await connection.execute(
      "INSERT INTO course_progressions (from_course_id,to_course_id,is_terminal,updated_by) VALUES (?,?,?,?)",
      [byCode.get(rule.fromCourseId), rule.toCourseId ? byCode.get(rule.toCourseId) : null, rule.isTerminal, req.user.id],
    );
  });
  res.json({ message: "Class progression structure saved." });
}

export async function promotionCandidates(req, res) {
  const input = z.object({ sessionId: z.coerce.number().int().positive(), courseId: z.string().min(1).max(30) }).parse(req.query);
  const [[session]] = await pool.execute("SELECT id,name,start_date,end_date,status FROM academic_sessions WHERE id=?", [input.sessionId]);
  if (!session) throw new AppError(404, "Academic session not found.");
  const [[course]] = await pool.execute(`SELECT c.id,c.code,c.name,cp.is_terminal AS isTerminal,next_course.code AS nextCourseId,next_course.name AS nextCourse
    FROM courses c LEFT JOIN course_progressions cp ON cp.from_course_id=c.id LEFT JOIN courses next_course ON next_course.id=cp.to_course_id WHERE c.code=?`, [input.courseId]);
  if (!course) throw new AppError(404, "Class not found.");
  const [rows] = await pool.execute(`SELECT s.roll_no AS id,s.name,s.status,
    (SELECT COUNT(*) FROM attendance_records ar JOIN attendance_sessions ats ON ats.id=ar.session_id
      WHERE ar.student_id=s.id AND ats.course_id=? AND ats.attendance_date BETWEEN ? AND ?) AS attendanceDays,
    (SELECT COUNT(*) FROM attendance_records ar JOIN attendance_sessions ats ON ats.id=ar.session_id
      WHERE ar.student_id=s.id AND ar.status='present' AND ats.course_id=? AND ats.attendance_date BETWEEN ? AND ?) AS presentDays,
    (SELECT ROUND(AVG(r.marks),1) FROM results r WHERE r.student_id=s.id AND r.status='Published'
      AND COALESCE(r.course_id,s.course_id)=? AND DATE(r.created_at) BETWEEN ? AND ?) AS resultAverage,
    COALESCE((SELECT SUM(v.total_amount) FROM fee_vouchers v WHERE v.student_id=s.id AND v.status IN ('Unpaid','Overdue','Rejected')),0) AS outstandingFees,
    existing.decision AS existingDecision
    FROM students s
    LEFT JOIN student_promotions existing ON existing.student_id=s.id AND existing.session_id=?
    WHERE s.course_id=? AND s.status IN ('Active','On Leave')
    ORDER BY s.roll_no`, [course.id,session.start_date,session.end_date,course.id,session.start_date,session.end_date,course.id,session.start_date,session.end_date,session.id,course.id]);
  res.json({ session: { id: String(session.id), name: session.name, status: session.status }, course: { id: course.code, name: course.name, nextCourseId: course.nextCourseId || null, nextCourse: course.nextCourse || null, isTerminal: Boolean(course.isTerminal) }, students: rows.map((row) => ({ ...row, attendanceDays: Number(row.attendanceDays || 0), presentDays: Number(row.presentDays || 0), attendancePercentage: Number(row.attendanceDays) ? Math.round((Number(row.presentDays) / Number(row.attendanceDays)) * 100) : null, resultAverage: row.resultAverage === null ? null : Number(row.resultAverage), outstandingFees: Number(row.outstandingFees || 0) })) });
}

export async function processPromotions(req, res) {
  const input = z.object({
    sessionId: z.coerce.number().int().positive(),
    effectiveDate: z.iso.date(),
    decisions: z.array(z.object({ studentId: z.string().min(1).max(30), decision: z.enum(decisions), toCourseId: z.string().max(30).nullable().optional(), notes: z.string().trim().max(500).optional().default("") })).min(1).max(500),
  }).parse(req.body);
  const count = await withTransaction(async (connection) => {
    const [[session]] = await connection.execute("SELECT id,status,DATE_FORMAT(start_date,'%Y-%m-%d') AS startDate,DATE_FORMAT(end_date,'%Y-%m-%d') AS endDate FROM academic_sessions WHERE id=? FOR UPDATE", [input.sessionId]);
    if (!session) throw new AppError(404, "Academic session not found.");
    if (session.status !== "Active") throw new AppError(422, "Student decisions can only be processed for the active academic session.");
    if (input.effectiveDate < session.startDate) throw new AppError(422, "Effective date cannot be before the session start date.");
    if (input.effectiveDate > session.endDate) throw new AppError(422, "Effective date cannot be after the session end date.");
    for (const item of input.decisions) {
      const [[student]] = await connection.execute("SELECT id,course_id,status FROM students WHERE roll_no=? FOR UPDATE", [item.studentId]);
      if (!student) throw new AppError(422, `Student ${item.studentId} was not found.`);
      const [[existing]] = await connection.execute("SELECT id,decision FROM student_promotions WHERE session_id=? AND student_id=?", [session.id, student.id]);
      if (existing && existing.decision !== "Result Pending") throw new AppError(422, `A final session decision already exists for student ${item.studentId}.`);
      if (existing && item.decision === "Result Pending") throw new AppError(422, `Student ${item.studentId} is already marked as result pending.`);
      if (["Promoted", "Graduated"].includes(item.decision)) {
        const [[resultSummary]] = await connection.execute(`SELECT ROUND(AVG(marks),2) AS averageMark
          FROM results WHERE student_id=? AND status='Published' AND COALESCE(course_id,?)=?
          AND DATE(created_at) BETWEEN ? AND ?`, [student.id,student.course_id,student.course_id,session.startDate,session.endDate]);
        if (resultSummary.averageMark === null || Number(resultSummary.averageMark) < 60) {
          throw new AppError(422, `Student ${item.studentId} has not achieved the 60% passing requirement.`);
        }
      }
      let toCourseId = null;
      if (item.decision === "Promoted") {
        if (item.toCourseId) {
          const [[destination]] = await connection.execute("SELECT id FROM courses WHERE code=?", [item.toCourseId]);
          toCourseId = destination?.id;
        } else {
          const [[rule]] = await connection.execute("SELECT to_course_id FROM course_progressions WHERE from_course_id=? AND is_terminal=FALSE", [student.course_id]);
          toCourseId = rule?.to_course_id;
        }
        if (!toCourseId || toCourseId === student.course_id) throw new AppError(422, `Select a valid next class for student ${item.studentId}.`);
        await connection.execute("UPDATE student_course_enrollments SET status='Completed' WHERE student_id=? AND status='Active'", [student.id]);
        await connection.execute("INSERT INTO student_course_enrollments (student_id,course_id,enrolled_at,status) VALUES (?,?,?,'Active') ON DUPLICATE KEY UPDATE enrolled_at=VALUES(enrolled_at),status='Active'", [student.id,toCourseId,input.effectiveDate]);
        await connection.execute("UPDATE students SET course_id=?,status='Active' WHERE id=?", [toCourseId,student.id]);
      } else if (item.decision === "Repeat Class") {
        await connection.execute("UPDATE students SET status='Active' WHERE id=?", [student.id]);
      } else if (["Graduated", "Transferred", "Withdrawn"].includes(item.decision)) {
        const enrollmentStatus = item.decision === "Graduated" ? "Completed" : "Withdrawn";
        await connection.execute("UPDATE student_course_enrollments SET status=? WHERE student_id=? AND status='Active'", [enrollmentStatus,student.id]);
        await connection.execute("UPDATE students SET status=? WHERE id=?", [item.decision,student.id]);
      }
      if (existing) await connection.execute(`UPDATE student_promotions SET to_course_id=?,decision=?,effective_date=?,notes=?,processed_by=?,created_at=NOW() WHERE id=?`,
        [toCourseId,item.decision,input.effectiveDate,item.notes || null,req.user.id,existing.id]);
      else await connection.execute(`INSERT INTO student_promotions
        (session_id,student_id,from_course_id,to_course_id,decision,effective_date,notes,processed_by)
        VALUES (?,?,?,?,?,?,?,?)`, [session.id,student.id,student.course_id,toCourseId,item.decision,input.effectiveDate,item.notes || null,req.user.id]);
    }
    return input.decisions.length;
  });
  res.status(201).json({ count, message: `${count} student session decision${count === 1 ? "" : "s"} processed successfully.` });
}

export async function promotionHistory(req, res) {
  const params = []; const clauses = [];
  if (req.query.sessionId) { clauses.push("p.session_id=?"); params.push(req.query.sessionId); }
  if (req.query.decision) { clauses.push("p.decision=?"); params.push(req.query.decision); }
  const [rows] = await pool.execute(`SELECT p.id,s.roll_no AS studentId,s.name AS studentName,academic.name AS sessionName,
    source.name AS fromCourse,destination.name AS toCourse,p.decision,DATE_FORMAT(p.effective_date,'%Y-%m-%d') AS effectiveDate,
    p.notes,admin.name AS processedBy,DATE_FORMAT(p.created_at,'%Y-%m-%d %H:%i') AS processedAt
    FROM student_promotions p JOIN students s ON s.id=p.student_id JOIN academic_sessions academic ON academic.id=p.session_id
    JOIN courses source ON source.id=p.from_course_id LEFT JOIN courses destination ON destination.id=p.to_course_id
    JOIN users admin ON admin.id=p.processed_by ${clauses.length ? `WHERE ${clauses.join(" AND ")}` : ""}
    ORDER BY p.created_at DESC,p.id DESC`, params);
  res.json(rows.map((row) => ({ ...row, id: String(row.id) })));
}

export async function graduates(req, res) {
  const [rows] = await pool.execute(`SELECT p.id,s.roll_no AS studentId,s.name AS studentName,academic.name AS sessionName,
    source.name AS fromCourse,destination.name AS toCourse,p.decision,DATE_FORMAT(p.effective_date,'%Y-%m-%d') AS effectiveDate,
    p.notes,admin.name AS processedBy,DATE_FORMAT(p.created_at,'%Y-%m-%d %H:%i') AS processedAt
    FROM student_promotions p JOIN students s ON s.id=p.student_id JOIN academic_sessions academic ON academic.id=p.session_id
    JOIN courses source ON source.id=p.from_course_id LEFT JOIN courses destination ON destination.id=p.to_course_id
    JOIN users admin ON admin.id=p.processed_by WHERE p.decision='Graduated' ORDER BY p.effective_date DESC,p.id DESC`);
  res.json(rows.map((row) => ({ ...row, id: String(row.id) })));
}
