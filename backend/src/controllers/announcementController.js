import { z } from "zod";
import { pool } from "../config/db.js";
const promotionMessage = (item) => {
  if (item.decision === "Promoted") return `${item.studentName} has been promoted from ${item.fromCourse} to ${item.toCourse}.`;
  if (item.decision === "Repeat Class") return `${item.studentName} will repeat ${item.fromCourse} for additional academic support.`;
  if (item.decision === "Graduated") return `${item.studentName} has successfully graduated from ${item.fromCourse}. Congratulations!`;
  if (item.decision === "Result Pending") return `${item.studentName}'s session result is pending final review.`;
  return `${item.studentName}'s academic status has been updated to ${item.decision}.`;
};
export async function list(req, res) {
  const where =
    req.user.role === "admin"
      ? ""
      : req.user.role === "teacher"
        ? " WHERE a.target_role IS NULL OR a.target_role=? OR a.author_id=?"
        : " WHERE a.target_role IS NULL OR a.target_role=?";
  const params =
    req.user.role === "admin"
      ? []
      : req.user.role === "teacher"
        ? [req.user.role, req.user.id]
        : [req.user.role];
  const [rows] = await pool.execute(
    `SELECT a.id,a.title,a.text,a.target_role AS targetRole,COALESCE(u.name,'Admin') AS author,DATE_FORMAT(a.created_at,'%Y-%m-%d') AS date
 FROM announcements a LEFT JOIN users u ON u.id=a.author_id${where} ORDER BY a.created_at DESC`,
    params,
  );
  const notices = rows.map((r) => ({ ...r, id: String(r.id) }));
  if (req.user.role === "parent") {
    const [alerts] = await pool.execute(
      `SELECT st.id,st.name,COUNT(*) AS absentCount,DATE_FORMAT(CURDATE(),'%M %Y') AS monthLabel,
       DATE_FORMAT(CURDATE(),'%Y-%m') AS monthKey
       FROM student_guardians sg
       JOIN students st ON st.id=sg.student_id
       JOIN attendance_records ar ON ar.student_id=st.id AND ar.status='absent'
       JOIN attendance_sessions ats ON ats.id=ar.session_id
         AND YEAR(ats.attendance_date)=YEAR(CURDATE())
         AND MONTH(ats.attendance_date)=MONTH(CURDATE())
       WHERE sg.parent_user_id=?
       GROUP BY st.id,st.name HAVING COUNT(*)>=4`,
      [req.user.id],
    );
    notices.unshift(
      ...alerts.map((alert) => ({
        id: `attendance-alert-${alert.id}-${alert.monthKey}`,
        title: "Attendance Alert",
        text: `${alert.name} has ${alert.absentCount} absences in ${alert.monthLabel}. Please contact the teacher and review attendance immediately.`,
        targetRole: "parent",
        author: "Attendance System",
        date: new Date().toISOString().slice(0, 10),
        type: "warning",
      })),
    );
    const [feeRejections] = await pool.execute(
      `SELECT pr.id,st.name,v.voucher_no AS voucherNo,CONCAT(LPAD(v.billing_month,2,'0'),'/',v.billing_year) AS billingPeriod,
       COALESCE(NULLIF(TRIM(pr.review_note),''),'The submitted payment could not be verified. Please contact the accounts office.') AS reason,
       DATE_FORMAT(pr.reviewed_at,'%Y-%m-%d') AS reviewedDate
       FROM fee_payment_requests pr
       JOIN fee_vouchers v ON v.id=pr.voucher_id
       JOIN students st ON st.id=v.student_id
       JOIN student_guardians sg ON sg.student_id=st.id
       WHERE sg.parent_user_id=? AND pr.status='Rejected'
       ORDER BY pr.reviewed_at DESC LIMIT 20`,
      [req.user.id],
    );
    notices.unshift(
      ...feeRejections.map((item) => ({
        id: `fee-rejection-${item.id}`,
        title: "Fee Payment Rejected",
        text: `${item.name}'s payment for voucher ${item.voucherNo} (${item.billingPeriod}) was rejected. Reason: ${item.reason} Please correct the transaction details and submit the payment again.`,
        targetRole: "parent",
        author: "Accounts Office",
        date: item.reviewedDate,
        type: "warning",
      })),
    );
    const [promotions] = await pool.execute(
      `SELECT p.id,st.name AS studentName,academic.name AS sessionName,source.name AS fromCourse,
       destination.name AS toCourse,p.decision,DATE_FORMAT(p.effective_date,'%Y-%m-%d') AS effectiveDate
       FROM student_promotions p JOIN students st ON st.id=p.student_id
       JOIN student_guardians sg ON sg.student_id=st.id JOIN academic_sessions academic ON academic.id=p.session_id
       JOIN courses source ON source.id=p.from_course_id LEFT JOIN courses destination ON destination.id=p.to_course_id
       WHERE sg.parent_user_id=? ORDER BY p.created_at DESC LIMIT 20`, [req.user.id]);
    notices.unshift(...promotions.map((item) => ({ id: `promotion-${item.id}`, title: `${item.sessionName} — ${item.decision}`, text: promotionMessage(item), targetRole: "parent", author: "Academic Office", date: item.effectiveDate, type: item.decision === "Result Pending" ? "warning" : "success" })));
  }
  if (req.user.role === "student") {
    const [promotions] = await pool.execute(
      `SELECT p.id,st.name AS studentName,academic.name AS sessionName,source.name AS fromCourse,
       destination.name AS toCourse,p.decision,DATE_FORMAT(p.effective_date,'%Y-%m-%d') AS effectiveDate
       FROM student_promotions p JOIN students st ON st.id=p.student_id JOIN academic_sessions academic ON academic.id=p.session_id
       JOIN courses source ON source.id=p.from_course_id LEFT JOIN courses destination ON destination.id=p.to_course_id
       WHERE st.user_id=? ORDER BY p.created_at DESC LIMIT 20`, [req.user.id]);
    notices.unshift(...promotions.map((item) => ({ id: `promotion-${item.id}`, title: `${item.sessionName} — ${item.decision}`, text: promotionMessage(item), targetRole: "student", author: "Academic Office", date: item.effectiveDate, type: item.decision === "Result Pending" ? "warning" : "success" })));
  }
  res.json(notices);
}
export async function create(req, res) {
  const input = z
    .object({
      title: z.string().trim().min(2).max(160),
      text: z.string().trim().min(2).max(5000),
      targetRole: z
        .enum(["admin", "teacher", "student", "parent", "donor"])
        .nullable()
        .optional(),
    })
    .parse(req.body);
  if (
    req.user.role === "teacher" &&
    !["student", "parent"].includes(input.targetRole)
  )
    return res.status(403).json({
      message: "Teachers may notify students or parents only.",
    });
  const [result] = await pool.execute(
    "INSERT INTO announcements (title,text,author_id,target_role) VALUES (?,?,?,?)",
    [input.title, input.text, req.user.id, input.targetRole || null],
  );
  res.status(201).json({ id: String(result.insertId) });
}
