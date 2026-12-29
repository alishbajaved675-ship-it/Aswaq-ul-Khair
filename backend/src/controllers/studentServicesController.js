import { pool } from '../config/db.js';
import { z } from 'zod';
import { AppError } from '../utils/AppError.js';

const scholarshipPrograms = [
  { code:'NEED-BASED',title:'Need-Based Scholarship',supportType:'Scholarship',provider:'Aswaq-ul-Khair Welfare Fund',maximumSupport:24000,description:'Fee assistance for students whose family income cannot fully meet education expenses.',criteria:['Verified household income','Active student enrollment','Guardian financial declaration'],documents:['Guardian income proof','CNIC/B-Form copy','Recent fee voucher'] },
  { code:'SHINING-STAR',title:'Shining Star Scholarship',supportType:'Scholarship',provider:'Aswaq-ul-Khair Academic Board',maximumSupport:18000,description:'Merit support for students with excellent academic results, attendance and conduct.',criteria:['Strong academic performance','Regular attendance','Good disciplinary record'],documents:['Latest result record','Teacher recommendation'] },
  { code:'ZAKAT-EDUCATION',title:'Zakat Education Support',supportType:'Zakat Support',provider:'Aswaq-ul-Khair Zakat Fund',maximumSupport:30000,description:'Confidential education support for eligible students studying through Zakat assistance.',criteria:['Student must be eligible to receive Zakat','Financial verification by welfare office','Annual eligibility renewal'],documents:['Zakat eligibility declaration','Guardian income proof','CNIC/B-Form copy'] },
  { code:'HIFZ-EXCELLENCE',title:'Hifz Excellence Scholarship',supportType:'Scholarship',provider:'Aswaq-ul-Khair Hifz Department',maximumSupport:15000,description:'Recognition and fee support for committed Hifz students showing strong memorization progress.',criteria:['Enrollment in a Hifz class','Consistent memorization progress','Teacher recommendation'],documents:['Hifz teacher recommendation','Latest progress record'] },
];

const academicYear = () => { const year=new Date().getFullYear(); return `${year}-${year+1}`; };

export async function listDateSheet(req, res) {
  const conditions = [];
  const params = [];
  if (req.user.role === 'student') {
    conditions.push('EXISTS (SELECT 1 FROM students s WHERE s.course_id=e.course_id AND s.user_id=?)');
    params.push(req.user.id);
  } else if (req.user.role === 'parent') {
    conditions.push(`EXISTS (SELECT 1 FROM students s JOIN student_guardians sg ON sg.student_id=s.id
      WHERE s.course_id=e.course_id AND sg.parent_user_id=?)`);
    params.push(req.user.id);
  } else if (!['admin', 'teacher'].includes(req.user.role)) return res.json([]);

  const [rows] = await pool.execute(`SELECT e.id,e.exam_name AS examName,e.subject,e.exam_date AS examDate,
      TIME_FORMAT(e.start_time,'%h:%i %p') AS startTime,e.room,e.instructions,c.code AS courseCode,c.name AS courseName
    FROM exam_schedules e JOIN courses c ON c.id=e.course_id
    ${conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''}
    ORDER BY e.exam_date,e.start_time,e.subject`, params);
  res.json(rows);
}

export async function listScholarships(req, res) {
  const conditions = [];
  const params = [];
  if (req.user.role === 'student') {
    conditions.push('s.user_id=?');
    params.push(req.user.id);
  } else if (req.user.role === 'parent') {
    conditions.push('EXISTS (SELECT 1 FROM student_guardians sg WHERE sg.student_id=s.id AND sg.parent_user_id=?)');
    params.push(req.user.id);
  } else if (req.user.role !== 'admin') return res.json([]);

  const [rows] = await pool.execute(`SELECT ss.id,s.roll_no AS studentId,s.name AS studentName,ss.title,ss.provider,
      ss.amount,ss.academic_year AS academicYear,ss.status,ss.awarded_date AS awardedDate,ss.notes,
      ss.program_code AS programCode,ss.support_type AS supportType,ss.requested_amount AS requestedAmount,
      ss.guardian_monthly_income AS guardianMonthlyIncome,ss.household_size AS householdSize,
      ss.application_statement AS applicationStatement,ss.zakat_eligible AS zakatEligible,
      DATE_FORMAT(ss.submitted_at,'%Y-%m-%d') AS submittedDate
    FROM student_scholarships ss JOIN students s ON s.id=ss.student_id
    ${conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''}
    ORDER BY ss.academic_year DESC,ss.created_at DESC`, params);
  res.json(rows);
}

export async function listScholarshipPrograms(req,res) {
  if (!['student','parent','admin'].includes(req.user.role)) return res.json([]);
  res.json(scholarshipPrograms);
}

export async function applyScholarship(req,res) {
  if(req.user.role!=='student') throw new AppError(403,'Only students can submit scholarship applications.');
  const input=z.object({
    programCode:z.enum(['NEED-BASED','SHINING-STAR','ZAKAT-EDUCATION','HIFZ-EXCELLENCE']),
    requestedAmount:z.coerce.number().positive().max(100000),
    guardianMonthlyIncome:z.coerce.number().min(0).max(10000000),
    householdSize:z.coerce.number().int().min(1).max(50),
    statement:z.string().trim().min(30).max(1500),
    zakatEligible:z.boolean().optional().default(false),
  }).parse(req.body);
  const program=scholarshipPrograms.find(item=>item.code===input.programCode);
  if (input.requestedAmount>program.maximumSupport) throw new AppError(422,`Requested amount cannot exceed Rs. ${program.maximumSupport.toLocaleString('en-PK')} for this program.`);
  if (program.code==='ZAKAT-EDUCATION'&&!input.zakatEligible) throw new AppError(422,'Confirm Zakat eligibility before applying for Zakat Education Support.');
  const [[student]]=await pool.execute(`SELECT s.id,c.name AS className FROM students s LEFT JOIN courses c ON c.id=s.course_id WHERE s.user_id=?`,[req.user.id]);
  if(!student) throw new AppError(404,'No student profile is linked to this account.');
  if(program.code==='HIFZ-EXCELLENCE'&&!String(student.className||'').toLowerCase().includes('hifz')) throw new AppError(422,'Hifz Excellence is available only to students enrolled in a Hifz class.');
  try {
    const [result]=await pool.execute(`INSERT INTO student_scholarships
      (student_id,title,provider,amount,academic_year,status,notes,program_code,support_type,requested_amount,guardian_monthly_income,household_size,application_statement,zakat_eligible,submitted_at)
      VALUES (?,?,?,0,?,'Applied','Application submitted for welfare-office review.',?,?,?,?,?,?,?,NOW())`,
      [student.id,program.title,program.provider,academicYear(),program.code,program.supportType,input.requestedAmount,input.guardianMonthlyIncome,input.householdSize,input.statement,input.zakatEligible]);
    res.status(201).json({id:String(result.insertId),message:'Scholarship application submitted successfully.'});
  } catch(error) {
    if(error.code==='ER_DUP_ENTRY') throw new AppError(409,`You have already applied for ${program.title} in ${academicYear()}.`);
    throw error;
  }
}
