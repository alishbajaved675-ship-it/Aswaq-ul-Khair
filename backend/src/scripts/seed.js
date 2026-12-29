import bcrypt from "bcryptjs";
import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { pool, withTransaction } from "../config/db.js";
import { createUser } from "../models/userModel.js";

const teacherDirectory = fileURLToPath(
  new URL("../../uploads/assignments/teacher/", import.meta.url),
);
const studentDirectory = fileURLToPath(
  new URL("../../uploads/assignments/students/", import.meta.url),
);
const contentDirectory = fileURLToPath(
  new URL("../../uploads/course-content/", import.meta.url),
);
const receiptDirectory = fileURLToPath(new URL("../../uploads/fee-proofs/", import.meta.url));
const demoReceipt = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="420" viewBox="0 0 800 420">
<rect width="800" height="420" fill="white"/>
<text x="40" y="70" font-family="Arial" font-size="28">ASWAQ-UL-KHAIR</text>
<text x="40" y="130" font-family="Arial" font-size="22">SAMPLE PAYMENT RECEIPT</text>
<text x="40" y="190" font-family="Arial" font-size="18">Generated for local evaluation only.</text>
<text x="40" y="240" font-family="Arial" font-size="18">This is not evidence of a real bank transaction.</text>
<text x="40" y="300" font-family="Arial" font-size="18">See the linked voucher for the demo student and amount.</text>
</svg>`;
const teachers = [
  ["Ustad Ahmad Raza", "ahmadraza@aswaq.edu", "03001110001", "Hifz-ul-Quran"],
  ["Mufti Muhammad Usman", "muhammadusman@aswaq.edu", "03001110002", "Fiqh"],
  ["Qari Abdul Basit", "abdulbasit@aswaq.edu", "03001110003", "Tajweed"],
  ["Maulana Hamza Farooq", "hamzafarooq@aswaq.edu", "03001110004", "Hadith"],
  ["Ustad Bilal Ahmed", "bilalahmed@aswaq.edu", "03001110005", "Arabic"],
  ["Maulana Saad Mahmood", "saadmahmood@aswaq.edu", "03001110006", "Seerah"],
  ["Qari Zaid Hassan", "zaidhassan@aswaq.edu", "03001110007", "Nazra Quran"],
  [
    "Mufti Salman Khalid",
    "salmankhalid@aswaq.edu",
    "03001110008",
    "Islamic Studies",
  ],
  ["Ustad Umar Siddiqui", "umarsiddiqui@aswaq.edu", "03001110009", "Akhlaq"],
  [
    "Maulana Abdullah Khan",
    "abdullahkhan@aswaq.edu",
    "03001110010",
    "Dua & Sunnah",
  ],
];
const studentNames = [
  "Muhammad Ahmad",
  "Abdullah Ali",
  "Muhammad Ibrahim",
  "Yusuf Hassan",
  "Umar Farooq",
  "Hamza Khalid",
  "Bilal Ahmad",
  "Zaid Mahmood",
  "Saad Rahman",
  "Talha Usman",
  "Ayaan Siddiqui",
  "Rayyan Akram",
  "Huzaifa Tariq",
  "Ammar Saleem",
  "Anas Qureshi",
  "Hassan Raza",
  "Hussain Abbas",
  "Musa Imran",
  "Ismail Zahid",
  "Sulaiman Haris",
  "Maryam Fatima",
  "Ayesha Noor",
  "Khadija Ahmed",
  "Hafsa Ali",
  "Zainab Usman",
  "Sumaiya Khan",
  "Hira Mahmood",
  "Iqra Siddiqui",
  "Amna Khalid",
  "Sana Rahman",
];
const parentNames = [
  "Abdul Rahman",
  "Muhammad Imran",
  "Khalid Mehmood",
  "Tariq Hussain",
  "Usman Ghani",
  "Faisal Ahmed",
  "Rashid Ali",
  "Nadeem Akram",
  "Salman Qureshi",
  "Zahid Hassan",
  "Fatima Zahra",
  "Amina Bibi",
  "Sadia Ahmed",
  "Nusrat Khan",
  "Farah Siddiqui",
];
const emailSlug = (name) =>
  name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "");
const legacyDottedSlug = (name) =>
  name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, ".")
    .replace(/^\.|\.$/g, "");
const parentEmail = (name) => `${emailSlug(name)}@aswaq.edu`;
const studentEmail = (name) => `${emailSlug(name)}@aswaq.edu`;
const courses = [
  [
    "CRS-01",
    "Hifz - Year 1",
    "Quran memorization with daily sabaq and revision.",
  ],
  ["CRS-02", "Hifz - Year 2", "Intermediate memorization and manzil revision."],
  ["CRS-03", "Nazra & Tajweed", "Fluent Quran recitation with Tajweed rules."],
  [
    "CRS-04",
    "Aalim Course",
    "Arabic, Fiqh, Hadith and classical Islamic studies.",
  ],
  [
    "CRS-05",
    "Islamic Foundation",
    "Aqaid, Seerah, duas and essential Islamic manners.",
  ],
];
const classSubjects = {
  "Hifz - Year 1": ["Hifz Memorization", "Quran Recitation", "Tajweed", "Islamic Studies"],
  "Hifz - Year 2": ["Hifz Memorization", "Manzil Revision", "Quran Recitation", "Tajweed", "Islamic Studies"],
  "Nazra & Tajweed": ["Nazra Quran", "Quran Recitation", "Tajweed", "Islamic Studies"],
  "Aalim Course": ["Arabic Language", "Fiqh", "Hadith", "Tafseer", "Seerah"],
  "Islamic Foundation": ["Aqaid", "Seerah", "Dua & Sunnah", "Akhlaq", "Islamic Studies"],
};
const assignments = [
  [
    "Surah Al-Mulk Memorization",
    "Hifz-ul-Quran",
    "Memorize verses 1–15 and prepare them for oral assessment.",
  ],
  [
    "Purification in Islam",
    "Fiqh",
    "Explain the faraid of wudu and the actions that invalidate it.",
  ],
  [
    "Rules of Noon Sakinah",
    "Tajweed",
    "Define Izhar, Idgham, Iqlab and Ikhfa with two examples each.",
  ],
  [
    "Forty Hadith Reflection",
    "Hadith",
    "Write a short reflection on the hadith about intentions.",
  ],
  [
    "Arabic Vocabulary Exercise",
    "Arabic",
    "Complete the vocabulary table and use ten words in sentences.",
  ],
  [
    "Life in Madinah",
    "Seerah",
    "Prepare a one-page summary of the important events after Hijrah.",
  ],
  [
    "Daily Nazra Practice",
    "Nazra Quran",
    "Read the assigned pages with correct makharij and fluency.",
  ],
  [
    "Five Pillars Project",
    "Islamic Studies",
    "Describe the five pillars and their importance in daily life.",
  ],
  [
    "Respect and Responsibility",
    "Akhlaq",
    "Give practical examples of good manners at home and madrassa.",
  ],
  [
    "Morning and Evening Duas",
    "Dua & Sunnah",
    "Learn the selected morning and evening duas with meanings.",
  ],
];
const gradeFor = (marks) =>
  marks >= 90
    ? "A+"
    : marks >= 80
      ? "A"
      : marks >= 70
        ? "B"
        : marks >= 60
          ? "C"
          : "F";
const documentHtml = (title, owner, body) =>
  `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${title}</title></head><body style="font-family:Calibri,Arial,sans-serif;line-height:1.6;margin:48px"><h1 style="color:#174f3d">Aswaq-ul-Khair Madrassa</h1><h2>${title}</h2><p><strong>Prepared by:</strong> ${owner}</p><hr><p>${body}</p><p style="margin-top:48px;color:#567">Complete demonstration record for Aswaq-ul-Khair.</p></body></html>`;

await mkdir(teacherDirectory, { recursive: true });
await mkdir(studentDirectory, { recursive: true });
await mkdir(contentDirectory, { recursive: true });
await mkdir(receiptDirectory, { recursive: true });
await writeFile(`${receiptDirectory}/seed-parent-receipt.svg`, demoReceipt, "utf8");
for (let index = 0; index < assignments.length; index += 1) {
  const [title, , description] = assignments[index];
  await writeFile(
    `${teacherDirectory}/seed-teacher-${String(index + 1).padStart(2, "0")}.doc`,
    documentHtml(
      title,
      teachers[index][0],
      `${description} Submit a Word or PDF document before the due date.`,
    ),
    "utf8",
  );
}
for (
  let studentIndex = 0;
  studentIndex < studentNames.length;
  studentIndex += 1
)
  for (let submissionIndex = 0; submissionIndex < 2; submissionIndex += 1) {
    const assignmentIndex =
      (studentIndex + submissionIndex) % assignments.length;
    await writeFile(
      `${studentDirectory}/seed-student-${String(studentIndex + 1).padStart(2, "0")}-${submissionIndex + 1}.doc`,
      documentHtml(
        assignments[assignmentIndex][0],
        studentNames[studentIndex],
        `Completed submission for ${assignments[assignmentIndex][1]}. The assigned questions have been answered and the lesson is prepared for review.`,
      ),
      "utf8",
    );
  }
for (let courseIndex = 0; courseIndex < courses.length; courseIndex += 1)
  for (let contentIndex = 0; contentIndex < classSubjects[courses[courseIndex][1]].length; contentIndex += 1)
    await writeFile(
      `${contentDirectory}/seed-content-${courseIndex + 1}-${contentIndex + 1}.doc`,
      documentHtml(
        `${classSubjects[courses[courseIndex][1]][contentIndex]} Study Notes`,
        teachers[courseIndex][0],
        `Core lesson notes, learning objectives, guided examples, revision questions, and assessment preparation for ${classSubjects[courses[courseIndex][1]][contentIndex]} in ${courses[courseIndex][1]}.`,
      ),
      "utf8",
    );

const hashes = {
  admin: await bcrypt.hash("adminpassword", 12),
  teacher: await bcrypt.hash("Teacher@123", 12),
  teacherDemo: await bcrypt.hash("teacherpassword", 12),
  parent: await bcrypt.hash("Parent@123", 12),
  parentDemo: await bcrypt.hash("parentpassword", 12),
  student: await bcrypt.hash("Student@123", 12),
  studentDemo: await bcrypt.hash("studentpassword", 12),
  donor: await bcrypt.hash("donorpassword", 12),
};

await withTransaction(async (connection) => {
  async function upsertUser({
    name,
    email,
    role,
    phone,
    subject = null,
    passwordHash,
    legacyEmails = [],
  }) {
    let [[existing]] = await connection.execute(
      "SELECT id,public_id FROM users WHERE email=?",
      [email],
    );
    for (const legacyEmail of legacyEmails) {
      if (existing) break;
      [[existing]] = await connection.execute(
        "SELECT id,public_id FROM users WHERE email=?",
        [legacyEmail],
      );
    }
    if (existing) {
      await connection.execute(
        "UPDATE users SET name=?,email=?,role=?,phone=?,subject=?,verified=TRUE,is_active=TRUE WHERE id=?",
        [name, email, role, phone, subject, existing.id],
      );
      return existing;
    }
    return createUser(
      { name, email, passwordHash, role, phone, subject, verified: true },
      connection,
    );
  }

  const admin = await upsertUser({
    name: "Muhammad Haroon",
    email: "admin@aswaq.edu",
    role: "admin",
    phone: "03000000001",
    passwordHash: hashes.admin,
  });
  const donor = await upsertUser({
    name: "Haji Abdul Kareem",
    email: "donor@aswaq.edu",
    role: "donor",
    phone: "03009990001",
    passwordHash: hashes.donor,
  });
  const teacherUsers = [];
  for (let index = 0; index < teachers.length; index += 1) {
    const [name, email, phone, subject] = teachers[index];
    teacherUsers.push(
      await upsertUser({
        name,
        email,
        role: "teacher",
        phone,
        subject,
        legacyEmails: [
          index === 0
            ? "teacher@aswaq.edu"
            : `teacher${String(index + 1).padStart(2, "0")}@aswaq.edu`,
          `${legacyDottedSlug(name.replace(/^(Ustad|Mufti|Qari|Maulana)\s+/i, ""))}@faculty.aswaq.edu`,
        ],
        passwordHash: index === 0 ? hashes.teacherDemo : hashes.teacher,
      }),
    );
  }
  const parentUsers = [];
  for (let index = 0; index < parentNames.length; index += 1)
    parentUsers.push(
      await upsertUser({
        name: parentNames[index],
        email: parentEmail(parentNames[index]),
        role: "parent",
        phone: `0300222${String(index + 1).padStart(4, "0")}`,
        passwordHash: index === 0 ? hashes.parentDemo : hashes.parent,
        legacyEmails: [
          index === 0
            ? "parent@aswaq.edu"
            : `parent${String(index + 1).padStart(2, "0")}@aswaq.edu`,
          `${legacyDottedSlug(parentNames[index])}@parents.aswaq.edu`,
        ],
      }),
    );
  const studentUsers = [];
  for (let index = 0; index < studentNames.length; index += 1)
    studentUsers.push(
      await upsertUser({
        name: studentNames[index],
        email: studentEmail(studentNames[index]),
        role: "student",
        phone: `0300333${String(index + 1).padStart(4, "0")}`,
        passwordHash: index === 0 ? hashes.studentDemo : hashes.student,
        legacyEmails: [
          index === 0
            ? "student@aswaq.edu"
            : `student${String(index + 1).padStart(2, "0")}@aswaq.edu`,
          `${legacyDottedSlug(studentNames[index])}@students.aswaq.edu`,
          ...(index === 6 ? ["bilal.ahmed@students.aswaq.edu"] : []),
        ],
      }),
    );

  for (const row of courses)
    await connection.execute(
      `INSERT INTO courses (code,name,description) VALUES (?,?,?) ON DUPLICATE KEY UPDATE name=VALUES(name),description=VALUES(description)`,
      row,
    );
  const [courseRows] = await connection.execute(
    "SELECT id,code,name FROM courses WHERE code IN ('CRS-01','CRS-02','CRS-03','CRS-04','CRS-05') ORDER BY code",
  );
  for (const course of courseRows)
    for (let subjectIndex=0; subjectIndex<(classSubjects[course.name] || []).length; subjectIndex+=1)
      await connection.execute(`INSERT INTO course_subjects (course_id,name,display_order) VALUES (?,?,?) ON DUPLICATE KEY UPDATE display_order=VALUES(display_order)`, [course.id,classSubjects[course.name][subjectIndex],subjectIndex+1]);
  const teacherIndexBySubject = { "Hifz Memorization":0,"Manzil Revision":0,"Quran Recitation":6,Tajweed:2,"Islamic Studies":7,"Nazra Quran":6,"Arabic Language":4,Fiqh:1,Hadith:3,Tafseer:3,Seerah:5,Aqaid:7,"Dua & Sunnah":9,Akhlaq:8 };
  for (let courseIndex = 0; courseIndex < courseRows.length; courseIndex += 1)
    for (let contentIndex = 0; contentIndex < classSubjects[courseRows[courseIndex].name].length; contentIndex += 1) {
      const subject = classSubjects[courseRows[courseIndex].name][contentIndex];
      const title = `${subject} Study Notes`;
      const storedName = `seed-content-${courseIndex + 1}-${contentIndex + 1}.doc`;
      const teacherIndex = teacherIndexBySubject[subject] ?? courseIndex;
      await connection.execute(
        `INSERT INTO course_contents (course_id,teacher_id,subject,title,description,file_stored_name,file_original_name,file_mime_type,file_size)
         SELECT ?,?,?,?,?,?,?,'application/msword',1800 WHERE NOT EXISTS
         (SELECT 1 FROM course_contents WHERE course_id=? AND subject=? AND title=?)`,
        [courseRows[courseIndex].id,teacherUsers[teacherIndex].id,subject,title,
         `Teacher-prepared notes, guided examples, and revision material for ${subject}.`,
         storedName,`${title.replace(/[^A-Za-z0-9]+/g,"_")}.doc`,courseRows[courseIndex].id,subject,title],
      );
    }
  const studentRows = [];
  for (let index = 0; index < studentNames.length; index += 1) {
    const rollNo = `STU-${String(index + 1).padStart(3, "0")}`;
    const email = studentEmail(studentNames[index]);
    const course = courseRows[index % courseRows.length];
    const guardian = parentNames[Math.floor(index / 2)];
    await connection.execute(
      `INSERT INTO students (roll_no,user_id,course_id,name,age,guardian_name,status,email) VALUES (?,?,?,?,?,?,'Active',?) ON DUPLICATE KEY UPDATE user_id=VALUES(user_id),course_id=VALUES(course_id),name=VALUES(name),age=VALUES(age),guardian_name=VALUES(guardian_name),status='Active',email=VALUES(email)`,
      [
        rollNo,
        studentUsers[index].id,
        course.id,
        studentNames[index],
        9 + (index % 9),
        guardian,
        email,
      ],
    );
    const [[student]] = await connection.execute(
      "SELECT id FROM students WHERE roll_no=?",
      [rollNo],
    );
    studentRows.push({ id: student.id, rollNo, course, index });
    await connection.execute(
      `INSERT INTO student_course_enrollments (student_id,course_id,enrolled_at,status) VALUES (?,?,DATE_SUB(CURDATE(),INTERVAL 60 DAY),'Active') ON DUPLICATE KEY UPDATE status='Active'`,
      [student.id, course.id],
    );
    await connection.execute(
      `INSERT INTO student_guardians (student_id,parent_user_id,relationship) VALUES (?,?,'Parent') ON DUPLICATE KEY UPDATE relationship='Parent'`,
      [student.id, parentUsers[Math.floor(index / 2)].id],
    );
  }

  const rooms = [
    ["101", "Ground Floor", 4],
    ["102", "Ground Floor", 4],
    ["201", "First Floor", 4],
    ["202", "First Floor", 4],
    ["301", "Second Floor", 4],
    ["302", "Second Floor", 4],
    ["401", "Third Floor", 4],
    ["402", "Third Floor", 4],
  ];
  for (const room of rooms)
    await connection.execute(
      `INSERT INTO hostel_rooms (room_no,floor,capacity) VALUES (?,?,?) ON DUPLICATE KEY UPDATE floor=VALUES(floor),capacity=VALUES(capacity)`,
      room,
    );
  const [roomRows] = await connection.execute(
    "SELECT id,room_no FROM hostel_rooms WHERE room_no IN ('101','102','201','202','301','302','401','402') ORDER BY room_no",
  );
  for (let index = 0; index < 24; index += 1)
    await connection.execute(
      `INSERT INTO hostel_allocations (room_id,student_id,allocated_at,released_at) VALUES (?,?,DATE_SUB(CURDATE(),INTERVAL 90 DAY),NULL) ON DUPLICATE KEY UPDATE room_id=VALUES(room_id),released_at=NULL`,
      [roomRows[Math.floor(index / 4)].id, studentRows[index].id],
    );

  for (const student of studentRows) {
    const resultSubjects = classSubjects[student.course.name] || [];
    for (
      let subjectIndex = 0;
      subjectIndex < resultSubjects.length;
      subjectIndex += 1
    ) {
      const marks = 65 + ((student.index * 7 + subjectIndex * 9) % 34);
      const subject = resultSubjects[subjectIndex];
      await connection.execute(
        `INSERT INTO results (student_id,subject,marks,grade,status,recorded_by) SELECT ?,?,?,?,'Published',? WHERE NOT EXISTS (SELECT 1 FROM results WHERE student_id=? AND subject=?)`,
        [
          student.id,
          subject,
          marks,
          gradeFor(marks),
          teacherUsers[(student.index + subjectIndex) % teacherUsers.length].id,
          student.id,
          subject,
        ],
      );
    }
  }

  for (const student of studentRows)
    for (let previousMonth = 0; previousMonth < 3; previousMonth += 1) {
      if (previousMonth === 0 && student.index % 6 === 5) continue;
      await connection.execute(
        `INSERT INTO fee_payments (student_id,amount,billing_month,billing_year,payment_date,recorded_by) SELECT ?,1500,MONTH(DATE_SUB(CURDATE(),INTERVAL ? MONTH)),YEAR(DATE_SUB(CURDATE(),INTERVAL ? MONTH)),DATE_SUB(NOW(),INTERVAL ? DAY),? WHERE NOT EXISTS (SELECT 1 FROM fee_payments WHERE student_id=? AND billing_month=MONTH(DATE_SUB(CURDATE(),INTERVAL ? MONTH)) AND billing_year=YEAR(DATE_SUB(CURDATE(),INTERVAL ? MONTH)))`,
        [
          student.id,
          previousMonth,
          previousMonth,
          previousMonth * 28 + (student.index % 5),
          admin.id,
          student.id,
          previousMonth,
          previousMonth,
        ],
      );
    }

  for (const student of studentRows) {
    const state = student.index % 5 === 0 ? "Unpaid" : student.index % 5 === 1 ? "Pending Verification" : "Paid";
    const voucherNumber = `AKF-${new Date().getFullYear()}${String(new Date().getMonth() + 1).padStart(2, "0")}-${student.rollNo.replace(/[^A-Za-z0-9]/g, "")}`;
    await connection.execute(
      `INSERT INTO fee_vouchers (voucher_no,student_id,billing_month,billing_year,tuition_fee,hostel_fee,other_charges,discount,previous_balance,total_amount,issue_date,due_date,status,notes,created_by)
       VALUES (?,?,MONTH(CURDATE()),YEAR(CURDATE()),1500,?,200,100,0,?,CURDATE(),DATE_ADD(CURDATE(),INTERVAL ? DAY),?,'Please pay before the due date and retain the verified receipt.',?)
       ON DUPLICATE KEY UPDATE tuition_fee=VALUES(tuition_fee),hostel_fee=VALUES(hostel_fee),other_charges=VALUES(other_charges),discount=VALUES(discount),
       total_amount=VALUES(total_amount),due_date=VALUES(due_date),status=VALUES(status),notes=VALUES(notes),created_by=VALUES(created_by)`,
      [voucherNumber, student.id, student.index % 4 === 0 ? 800 : 0, student.index % 4 === 0 ? 2400 : 1600,
       state === "Unpaid" ? -5 : 10, state, admin.id],
    );
    const [[voucher]] = await connection.execute("SELECT id FROM fee_vouchers WHERE voucher_no=?", [voucherNumber]);
    if (state !== "Unpaid") {
      const transactionReference = `SEED-${String(student.index + 1).padStart(4, "0")}`;
      await connection.execute(
        `INSERT INTO fee_payment_requests (voucher_id,transaction_reference,payment_method,submitted_by,submitted_at,status,reviewed_by,reviewed_at,review_note)
         SELECT ?,?,'Raast QR',?,DATE_SUB(NOW(),INTERVAL 1 DAY),?,?,?,? WHERE NOT EXISTS
         (SELECT 1 FROM fee_payment_requests WHERE voucher_id=? AND transaction_reference=?)`,
        [voucher.id, transactionReference, parentUsers[Math.floor(student.index / 2)].id,
         state === "Paid" ? "Verified" : "Pending", state === "Paid" ? admin.id : null,
         state === "Paid" ? new Date() : null, state === "Paid" ? "Payment matched with the accounts ledger." : null,
         voucher.id, transactionReference],
      );
      await connection.execute(
        `UPDATE fee_payment_requests SET proof_stored_name='seed-parent-receipt.svg',
         proof_original_name='parent-payment-receipt.svg',proof_mime_type='image/svg+xml',proof_size=?
         WHERE voucher_id=? AND transaction_reference=?`,
        [Buffer.byteLength(demoReceipt), voucher.id, transactionReference],
      );
    }
  }

  await connection.execute("DELETE FROM timetable_entries");
  const timetableDays=["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
  const timetableTimes=["08:00:00","09:30:00","11:00:00","12:30:00"];
  const timetableSlots=timetableDays.flatMap(day=>timetableTimes.map(time=>({day,time})));
  const timetableRooms=["Hifz Hall A","Hifz Hall B","Tajweed Hall","Aalim Hall","Foundation Hall"];
  const occupiedClassSlots=new Set(); const occupiedTeacherSlots=new Set();
  for (let courseIndex=0;courseIndex<courseRows.length;courseIndex+=1) {
    const course=courseRows[courseIndex]; const subjects=classSubjects[course.name];
    for (let subjectIndex=0;subjectIndex<subjects.length;subjectIndex+=1) {
      const subject=subjects[subjectIndex]; const teacherIndex=teacherIndexBySubject[subject] ?? subjectIndex;
      for (let weeklyClass=0;weeklyClass<2;weeklyClass+=1) {
        const preferred=courseIndex*3+subjectIndex*2+weeklyClass*9; let chosen;
        for (let attempt=0;attempt<timetableSlots.length;attempt+=1) {
          const candidate=timetableSlots[(preferred+attempt)%timetableSlots.length]; const key=`${candidate.day}-${candidate.time}`;
          if(!occupiedClassSlots.has(`${course.id}-${key}`)&&!occupiedTeacherSlots.has(`${teacherUsers[teacherIndex].id}-${key}`)){chosen=candidate;occupiedClassSlots.add(`${course.id}-${key}`);occupiedTeacherSlots.add(`${teacherUsers[teacherIndex].id}-${key}`);break;}
        }
        if(!chosen) throw new Error(`Unable to schedule ${course.name} / ${subject}.`);
        await connection.execute(`INSERT INTO timetable_entries (course_id,subject,teacher_id,teacher_name,day_of_week,start_time,room) VALUES (?,?,?,?,?,?,?)`,[course.id,subject,teacherUsers[teacherIndex].id,teachers[teacherIndex][0],chosen.day,chosen.time,timetableRooms[courseIndex]]);
      }
    }
  }

  for (const course of courseRows) {
    const examSubjects = classSubjects[course.name] || [];
    for (let examIndex = 0; examIndex < examSubjects.length; examIndex += 1)
      await connection.execute(
        `INSERT INTO exam_schedules (course_id,exam_name,subject,exam_date,start_time,room,instructions)
         VALUES (?,'Term Assessment',?,DATE_ADD(CURDATE(),INTERVAL ? DAY),?,'Main Examination Hall','Bring your student card and arrive 20 minutes before the examination.')
         ON DUPLICATE KEY UPDATE exam_name=VALUES(exam_name),start_time=VALUES(start_time),room=VALUES(room),instructions=VALUES(instructions)`,
        [course.id, examSubjects[examIndex], 14 + examIndex * 3, `${String(9 + examIndex).padStart(2, "0")}:00:00`],
      );
  }

  for (const student of studentRows)
    await connection.execute(
      `INSERT INTO student_scholarships (student_id,title,provider,amount,academic_year,status,awarded_date,notes)
       VALUES (?,'Student Education Support','Aswaq-ul-Khair Welfare Fund',?,CONCAT(YEAR(CURDATE()),'-',YEAR(CURDATE())+1),?,?,?)
       ON DUPLICATE KEY UPDATE amount=VALUES(amount),status=VALUES(status),awarded_date=VALUES(awarded_date),notes=VALUES(notes)`,
      [student.id, student.index % 3 === 0 ? 18000 : 12000,
       student.index % 4 === 0 ? "Under Review" : "Awarded",
       student.index % 4 === 0 ? null : new Date(),
       student.index % 4 === 0 ? "Application documents are being verified." : "Fee support approved for the current academic year."],
    );

  const lessonTopics = [
    "Introduction and learning objectives",
    "Core rules and guided examples",
    "Teacher demonstration and recitation",
    "Supervised student practice",
    "Common mistakes and corrections",
    "Applied exercises and discussion",
    "Revision of completed units",
    "Progress review and assessment preparation",
  ];
  for (let courseIndex = 0; courseIndex < courseRows.length; courseIndex += 1)
    for (let lessonIndex = 0; lessonIndex < lessonTopics.length; lessonIndex += 1) {
      const subject=classSubjects[courseRows[courseIndex].name][lessonIndex % classSubjects[courseRows[courseIndex].name].length];
      const lessonTeacherIndex=teacherIndexBySubject[subject] ?? courseIndex;
      await connection.execute(
        `INSERT INTO course_lessons (course_id,teacher_id,subject,lesson_date,topic,description,homework,coverage_percent)
         VALUES (?,?,?,DATE_SUB(CURDATE(),INTERVAL ? DAY),?,?,?,?)
         ON DUPLICATE KEY UPDATE description=VALUES(description),homework=VALUES(homework),coverage_percent=VALUES(coverage_percent),teacher_id=VALUES(teacher_id)`,
        [courseRows[courseIndex].id,teacherUsers[lessonTeacherIndex].id,subject,14 - lessonIndex * 2,
         lessonTopics[lessonIndex], `${courseRows[courseIndex].name}: ${lessonTopics[lessonIndex].toLowerCase()} completed with guided class participation.`,
         lessonIndex % 2 === 0 ? "Revise today’s lesson and prepare the assigned exercise." : "Complete the practice activity in the course notebook.",
         10 + lessonIndex * 10],
      );
    }

  for (let dayOffset = 0; dayOffset < 12; dayOffset += 1)
    for (
      let courseIndex = 0;
      courseIndex < courseRows.length;
      courseIndex += 1
    ) {
      const course = courseRows[courseIndex];
      await connection.execute(
        `INSERT INTO attendance_sessions (course_id,class_name,subject,attendance_date,marked_by) VALUES (?,?,?,DATE_SUB(CURDATE(),INTERVAL ? DAY),?) ON DUPLICATE KEY UPDATE marked_by=VALUES(marked_by)`,
        [course.id, course.name, classSubjects[course.name][dayOffset % classSubjects[course.name].length], dayOffset, teacherUsers[courseIndex].id],
      );
      const [[session]] = await connection.execute(
        "SELECT id FROM attendance_sessions WHERE class_name=? AND subject=? AND attendance_date=DATE_SUB(CURDATE(),INTERVAL ? DAY)",
        [course.name, classSubjects[course.name][dayOffset % classSubjects[course.name].length], dayOffset],
      );
      for (const student of studentRows.filter(
        (entry) => entry.course.id === course.id,
      )) {
        const status =
          (student.index % 10 === 0 && dayOffset < 6) ||
          (student.index + dayOffset) % 8 === 0
            ? "absent"
            : "present";
        await connection.execute(
          `INSERT INTO attendance_records (session_id,student_id,status) VALUES (?,?,?) ON DUPLICATE KEY UPDATE status=VALUES(status)`,
          [session.id, student.id, status],
        );
      }
    }

  const assignmentRows = [];
  const assignmentCourseMap = {
    "Hifz-ul-Quran": ["Hifz - Year 2", "Hifz Memorization"],
    Fiqh: ["Aalim Course", "Fiqh"],
    Tajweed: ["Nazra & Tajweed", "Tajweed"],
    Hadith: ["Aalim Course", "Hadith"],
    Arabic: ["Aalim Course", "Arabic Language"],
    Seerah: ["Islamic Foundation", "Seerah"],
    "Nazra Quran": ["Nazra & Tajweed", "Nazra Quran"],
    "Islamic Studies": ["Islamic Foundation", "Islamic Studies"],
    Akhlaq: ["Islamic Foundation", "Akhlaq"],
    "Dua & Sunnah": ["Islamic Foundation", "Dua & Sunnah"],
  };
  for (let index = 0; index < assignments.length; index += 1) {
    const [title, originalSubject, description] = assignments[index];
    const [courseName, subject] = assignmentCourseMap[originalSubject];
    const course = courseRows.find((entry) => entry.name === courseName);
    const storedName = `seed-teacher-${String(index + 1).padStart(2, "0")}.doc`;
    const originalName = `${title.replace(/[^A-Za-z0-9]+/g, "_")}.doc`;
    const [[existing]] = await connection.execute(
      "SELECT id FROM assignments WHERE title=?",
      [title],
    );
    if (existing) {
      await connection.execute(
        `UPDATE assignments SET course_id=?,subject=?,description=?,due_date=DATE_ADD(CURDATE(),INTERVAL ? DAY),teacher_id=?,attachment_stored_name=?,attachment_original_name=?,attachment_mime_type='application/msword',attachment_size=? WHERE id=?`,
        [
          course.id,
          subject,
          description,
          7 + index * 2,
          teacherUsers[index].id,
          storedName,
          originalName,
          1024 + index * 50,
          existing.id,
        ],
      );
      assignmentRows.push({ id: existing.id, index });
    } else {
      const [result] = await connection.execute(
        `INSERT INTO assignments (title,course_id,subject,description,due_date,teacher_id,attachment_stored_name,attachment_original_name,attachment_mime_type,attachment_size) VALUES (?,?,?,?,DATE_ADD(CURDATE(),INTERVAL ? DAY),?,?,?,'application/msword',?)`,
        [
          title,
          course.id,
          subject,
          description,
          7 + index * 2,
          teacherUsers[index].id,
          storedName,
          originalName,
          1024 + index * 50,
        ],
      );
      assignmentRows.push({ id: result.insertId, index });
    }
  }
  for (const student of studentRows)
    for (let submissionIndex = 0; submissionIndex < 2; submissionIndex += 1) {
      const assignment =
        assignmentRows[
          (student.index + submissionIndex) % assignmentRows.length
        ];
      const storedName = `seed-student-${String(student.index + 1).padStart(2, "0")}-${submissionIndex + 1}.doc`;
      const originalName = `${student.rollNo}_${assignments[assignment.index][0].replace(/[^A-Za-z0-9]+/g, "_")}.doc`;
      await connection.execute(
        `INSERT INTO assignment_submissions (assignment_id,student_id,file_stored_name,file_original_name,file_mime_type,file_size,submitted_at) VALUES (?,?,?,?,'application/msword',?,DATE_SUB(NOW(),INTERVAL ? DAY)) ON DUPLICATE KEY UPDATE file_stored_name=VALUES(file_stored_name),file_original_name=VALUES(file_original_name),file_mime_type=VALUES(file_mime_type),file_size=VALUES(file_size),submitted_at=VALUES(submitted_at)`,
        [
          assignment.id,
          student.id,
          storedName,
          originalName,
          900 + student.index * 11,
          1 + (student.index % 5),
        ],
      );
    }

  for (const student of studentRows) {
    const title = `Progress guidance for ${student.rollNo}`;
    await connection.execute(
      `INSERT INTO student_notes (student_id,teacher_id,title,note_text) SELECT ?,?,?,? WHERE NOT EXISTS (SELECT 1 FROM student_notes WHERE student_id=? AND title=?)`,
      [
        student.id,
        teacherUsers[student.index % teacherUsers.length].id,
        title,
        "Continue daily Quran revision, attend classes regularly, and review the weekly lesson with a parent.",
        student.id,
        title,
      ],
    );
  }
  const announcements = [
    [
      "New Academic Term",
      "Welcome to Aswaq-ul-Khair. Classes, attendance and academic activities are now active.",
      null,
    ],
    [
      "Weekly Revision Reminder",
      "Students must complete Quran revision and upload pending assignments before the deadline.",
      "student",
    ],
    [
      "Parent Progress Review",
      "Parents are requested to review attendance and academic progress every week.",
      "parent",
    ],
    [
      "Teacher Coordination Meeting",
      "All teachers will attend the monthly academic coordination meeting after Zuhr.",
      "teacher",
    ],
    [
      "Support the Student Ration Fund",
      "Verified ration and education needs are available in the donor portal.",
      "donor",
    ],
  ];
  for (const [title, message, targetRole] of announcements)
    await connection.execute(
      `INSERT INTO announcements (title,text,author_id,target_role) SELECT ?,?,?,? WHERE NOT EXISTS (SELECT 1 FROM announcements WHERE title=? AND target_role <=> ?)`,
      [title, message, admin.id, targetRole, title, targetRole],
    );

  const needs = [
    [
      "ND-01",
      "Books & Stationery",
      "Curriculum books, notebooks and stationery for 30 students.",
      60000,
      true,
    ],
    [
      "ND-02",
      "Food / Ration",
      "Monthly flour, rice, oil and pulses for hostel students.",
      120000,
      true,
    ],
    [
      "ND-03",
      "Student Scholarships",
      "Fee support for students from deserving families.",
      180000,
      true,
    ],
    [
      "ND-04",
      "Classroom Improvement",
      "Whiteboards, floor seating and classroom lighting.",
      95000,
      false,
    ],
  ];
  for (const [code, type, description, amount, zakatEligible] of needs)
    await connection.execute(
      `INSERT INTO donation_needs (code,type,description,target_amount,zakat_eligible,status,created_by) VALUES (?,?,?,?,?,'In Progress',?) ON DUPLICATE KEY UPDATE type=VALUES(type),description=VALUES(description),target_amount=VALUES(target_amount),zakat_eligible=VALUES(zakat_eligible),status='In Progress'`,
      [code, type, description, amount, zakatEligible, admin.id],
    );
  const [needRows] = await connection.execute(
    "SELECT id,code FROM donation_needs WHERE code IN ('ND-01','ND-02','ND-03','ND-04') ORDER BY code",
  );
  const donationKinds = [
    "Zakat",
    "Sadaqah",
    "Education Support",
    "General Donation",
  ];
  for (let index = 0; index < needRows.length; index += 1)
    await connection.execute(
      `INSERT INTO donations (reference_no,need_id,donor_user_id,donation_kind,amount,status,donated_at) VALUES (?,?,?,?,?,'Received',DATE_SUB(NOW(),INTERVAL ? DAY)) ON DUPLICATE KEY UPDATE amount=VALUES(amount),status='Received'`,
      [
        `DON-SEED-${String(index + 1).padStart(3, "0")}`,
        needRows[index].id,
        donor.id,
        donationKinds[index],
        10000 + index * 5000,
        index * 8,
      ],
    );
  await connection.execute(
    `INSERT INTO zakat_profiles (donor_user_id,zakat_year,gold_value,silver_value,cash_savings,investments,business_assets,receivables,liabilities,nisab_threshold,calculated_due) VALUES (?,YEAR(CURDATE()),850000,75000,420000,180000,250000,50000,100000,210000,43125) ON DUPLICATE KEY UPDATE gold_value=VALUES(gold_value),silver_value=VALUES(silver_value),cash_savings=VALUES(cash_savings),investments=VALUES(investments),business_assets=VALUES(business_assets),receivables=VALUES(receivables),liabilities=VALUES(liabilities),nisab_threshold=VALUES(nisab_threshold),calculated_due=VALUES(calculated_due)`,
    [donor.id],
  );
  await connection.execute(
    `INSERT INTO in_kind_donations (reference_no,donor_user_id,category,donor_phone,pickup_address,preferred_date,notes,status) VALUES ('INK-SEED-001',?,'Ration','03009990001','House 18, Model Town, Lahore',DATE_ADD(CURDATE(),INTERVAL 3 DAY),'Sealed monthly ration contribution.','Scheduled') ON DUPLICATE KEY UPDATE preferred_date=VALUES(preferred_date),status='Scheduled'`,
    [donor.id],
  );
  const [[inKind]] = await connection.execute(
    "SELECT id FROM in_kind_donations WHERE reference_no='INK-SEED-001'",
  );
  const [[itemCount]] = await connection.execute(
    "SELECT COUNT(*) AS total FROM in_kind_donation_items WHERE donation_id=?",
    [inKind.id],
  );
  if (!Number(itemCount.total))
    await connection.execute(
      `INSERT INTO in_kind_donation_items (donation_id,item_name,quantity,unit,item_condition) VALUES (?,'Flour',10,'Bag','Sealed'),(?,'Cooking Oil',12,'Litre','Sealed'),(?,'Rice',20,'Kg','Sealed')`,
      [inKind.id, inKind.id, inKind.id],
    );
  await connection.execute(
    `INSERT INTO app_settings (setting_key,setting_value,updated_by) VALUES ('academicYear','2026-2027',?),('maintenanceMode','false',?) ON DUPLICATE KEY UPDATE setting_value=VALUES(setting_value),updated_by=VALUES(updated_by)`,
    [admin.id, admin.id],
  );
});

console.log(
  "Complete development data seeded: 30 students, 15 parents, 10 teachers, academics, attendance, fees, hostel, assignments and donations.",
);
await pool.end();
