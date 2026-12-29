import { unlink } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { pool } from "../config/db.js";
import { courseContentRoot } from "../middleware/courseContentUpload.js";
import { AppError } from "../utils/AppError.js";

const storedPath = (name) => path.join(courseContentRoot,path.basename(name));
const removeFile = async (name) => { if (name) await unlink(storedPath(name)).catch(()=>{}); };

export async function list(req,res) {
  if (req.user.role === "donor") return res.json([]);
  const params=[]; let where="";
  if (req.user.role === "teacher") { where="WHERE (cc.teacher_id=? OR EXISTS (SELECT 1 FROM timetable_entries t WHERE t.course_id=cc.course_id AND t.subject=cc.subject AND t.teacher_id=?))"; params.push(req.user.id,req.user.id); }
  if (req.user.role === "student") { where="WHERE EXISTS (SELECT 1 FROM student_course_enrollments e JOIN students s ON s.id=e.student_id WHERE e.course_id=cc.course_id AND e.status='Active' AND s.user_id=?)"; params.push(req.user.id); }
  if (req.user.role === "parent") { where="WHERE EXISTS (SELECT 1 FROM student_course_enrollments e JOIN student_guardians sg ON sg.student_id=e.student_id WHERE e.course_id=cc.course_id AND e.status='Active' AND sg.parent_user_id=?)"; params.push(req.user.id); }
  const [rows]=await pool.execute(`SELECT cc.id,c.code AS courseId,c.name AS courseName,cc.subject,cc.title,cc.description,
    cc.file_original_name AS fileName,cc.file_mime_type AS fileType,cc.file_size AS fileSize,u.name AS teacherName,
    DATE_FORMAT(cc.created_at,'%Y-%m-%d') AS date FROM course_contents cc JOIN courses c ON c.id=cc.course_id
    JOIN users u ON u.id=cc.teacher_id ${where} ORDER BY cc.created_at DESC,cc.id DESC`,params);
  res.json(rows.map(row=>({...row,id:String(row.id),downloadUrl:`/course-content/${row.id}/file`})));
}

export async function create(req,res) {
  if (!req.file) throw new AppError(422,"Select a PDF or Word document to upload.");
  try {
    const input=z.object({courseId:z.string().trim().min(1).max(30),subject:z.string().trim().min(2).max(120),title:z.string().trim().min(2).max(160),description:z.string().trim().max(2000).optional().default("")}).parse(req.body);
    const [[course]]=await pool.execute("SELECT id FROM courses WHERE code=?",[input.courseId]);
    if (!course) throw new AppError(422,"Selected course does not exist.");
    const [[validSubject]]=await pool.execute("SELECT id FROM course_subjects WHERE course_id=? AND name=?",[course.id,input.subject]);
    if (!validSubject) throw new AppError(422,"Select a subject configured for this class.");
    if (req.user.role === "teacher") {
      const [[assigned]]=await pool.execute("SELECT id FROM timetable_entries WHERE course_id=? AND subject=? AND teacher_id=? LIMIT 1",[course.id,input.subject,req.user.id]);
      if (!assigned) throw new AppError(403,"You may upload content only for a subject assigned to you.");
    }
    const [result]=await pool.execute(`INSERT INTO course_contents (course_id,teacher_id,subject,title,description,file_stored_name,file_original_name,file_mime_type,file_size)
      VALUES (?,?,?,?,?,?,?,?,?)`,[course.id,req.user.id,input.subject,input.title,input.description||null,req.file.filename,req.file.originalname,req.file.mimetype,req.file.size]);
    res.status(201).json({id:String(result.insertId),message:"Course content published to enrolled students."});
  } catch(error) { await removeFile(req.file?.filename); throw error; }
}

export async function download(req,res) {
  const [[item]]=await pool.execute(`SELECT cc.course_id,cc.teacher_id,cc.subject,cc.file_stored_name,cc.file_original_name FROM course_contents cc WHERE cc.id=?`,[req.params.id]);
  if (!item) throw new AppError(404,"Course content not found.");
  let allowed=req.user.role==="admin" || (req.user.role==="teacher" && item.teacher_id===req.user.id);
  if (req.user.role==="teacher" && !allowed) { const [[row]]=await pool.execute("SELECT id FROM timetable_entries WHERE course_id=? AND subject=? AND teacher_id=? LIMIT 1",[item.course_id,item.subject,req.user.id]); allowed=Boolean(row); }
  if (req.user.role==="student") { const [[row]]=await pool.execute(`SELECT e.id FROM student_course_enrollments e JOIN students s ON s.id=e.student_id WHERE e.course_id=? AND e.status='Active' AND s.user_id=?`,[item.course_id,req.user.id]); allowed=Boolean(row); }
  if (req.user.role==="parent") { const [[row]]=await pool.execute(`SELECT e.id FROM student_course_enrollments e JOIN student_guardians sg ON sg.student_id=e.student_id WHERE e.course_id=? AND e.status='Active' AND sg.parent_user_id=?`,[item.course_id,req.user.id]); allowed=Boolean(row); }
  if (!allowed) throw new AppError(403,"You cannot access this course content.");
  res.download(storedPath(item.file_stored_name),item.file_original_name);
}

export async function remove(req,res) {
  const params=[req.params.id]; const owner=req.user.role==="admin"?"":" AND teacher_id=?"; if(owner) params.push(req.user.id);
  const [[item]]=await pool.execute(`SELECT file_stored_name FROM course_contents WHERE id=?${owner}`,params);
  if (!item) throw new AppError(404,"Course content not found or not owned by you.");
  await pool.execute(`DELETE FROM course_contents WHERE id=?${owner}`,params); await removeFile(item.file_stored_name); res.status(204).end();
}
