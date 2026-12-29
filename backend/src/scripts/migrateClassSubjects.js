import { pool } from '../config/db.js';

const subjectMap = {
  'Hifz - Year 1': ['Hifz Memorization', 'Quran Recitation', 'Tajweed', 'Islamic Studies'],
  'Hifz - Year 2': ['Hifz Memorization', 'Manzil Revision', 'Quran Recitation', 'Tajweed', 'Islamic Studies'],
  'Nazra & Tajweed': ['Nazra Quran', 'Quran Recitation', 'Tajweed', 'Islamic Studies'],
  'Aalim Course': ['Arabic Language', 'Fiqh', 'Hadith', 'Tafseer', 'Seerah'],
  'Islamic Foundation': ['Aqaid', 'Seerah', 'Dua & Sunnah', 'Akhlaq', 'Islamic Studies'],
};

const hasColumn = async (table, column) => {
  const [[row]] = await pool.execute(`SELECT COUNT(*) AS total FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=? AND COLUMN_NAME=?`, [table, column]);
  return Number(row.total) > 0;
};
const hasIndex = async (table, index) => {
  const [[row]] = await pool.execute(`SELECT COUNT(*) AS total FROM information_schema.STATISTICS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=? AND INDEX_NAME=?`, [table, index]);
  return Number(row.total) > 0;
};

await pool.query(`CREATE TABLE IF NOT EXISTS course_subjects (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, course_id BIGINT UNSIGNED NOT NULL,
  name VARCHAR(120) NOT NULL, display_order TINYINT UNSIGNED NOT NULL DEFAULT 1,
  UNIQUE KEY uq_course_subject (course_id,name),
  CONSTRAINT fk_course_subject_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
) ENGINE=InnoDB`);

const [courses] = await pool.query('SELECT id,name FROM courses ORDER BY id');
for (const course of courses) {
  const subjects = subjectMap[course.name] || ['Islamic Studies'];
  for (let index = 0; index < subjects.length; index += 1)
    await pool.execute(`INSERT INTO course_subjects (course_id,name,display_order) VALUES (?,?,?) ON DUPLICATE KEY UPDATE display_order=VALUES(display_order)`, [course.id, subjects[index], index + 1]);
}

if (!(await hasColumn('attendance_sessions', 'subject')))
  await pool.query(`ALTER TABLE attendance_sessions ADD COLUMN subject VARCHAR(120) NULL AFTER class_name`);
if (await hasIndex('attendance_sessions', 'uq_attendance_session'))
  await pool.query('ALTER TABLE attendance_sessions DROP INDEX uq_attendance_session');
const [sessions] = await pool.query('SELECT id,course_id FROM attendance_sessions ORDER BY course_id,attendance_date,id');
const counters = new Map();
for (const session of sessions) {
  const course = courses.find((item) => item.id === session.course_id);
  const subjects = subjectMap[course?.name] || ['Islamic Studies'];
  const position = counters.get(session.course_id) || 0;
  await pool.execute('UPDATE attendance_sessions SET subject=? WHERE id=?', [subjects[position % subjects.length], session.id]);
  counters.set(session.course_id, position + 1);
}
await pool.query(`ALTER TABLE attendance_sessions MODIFY subject VARCHAR(120) NOT NULL`);
if (!(await hasIndex('attendance_sessions', 'uq_attendance_class_subject_date')))
  await pool.query(`ALTER TABLE attendance_sessions ADD UNIQUE KEY uq_attendance_class_subject_date (course_id,subject,attendance_date)`);
await pool.query(`DELETE ar FROM attendance_records ar
  JOIN attendance_sessions a ON a.id=ar.session_id
  JOIN students s ON s.id=ar.student_id
  WHERE a.course_id IS NOT NULL AND s.course_id<>a.course_id`);

if (!(await hasColumn('assignments', 'course_id'))) {
  await pool.query(`ALTER TABLE assignments ADD COLUMN course_id BIGINT UNSIGNED NULL AFTER teacher_id`);
  await pool.query(`ALTER TABLE assignments ADD CONSTRAINT fk_assignment_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE`);
}
const preferredCourse = { 'Hifz-ul-Quran': 'Hifz - Year 2', Hifz: 'Hifz - Year 2', Fiqh: 'Aalim Course', Tajweed: 'Nazra & Tajweed', Hadith: 'Aalim Course', Arabic: 'Aalim Course', 'Arabic Language': 'Aalim Course', Seerah: 'Islamic Foundation', 'Nazra Quran': 'Nazra & Tajweed', 'Islamic Studies': 'Islamic Foundation', Akhlaq: 'Islamic Foundation', 'Dua & Sunnah': 'Islamic Foundation' };
const [assignments] = await pool.query('SELECT id,subject FROM assignments');
for (const assignment of assignments) {
  const courseName = preferredCourse[assignment.subject] || courses.find((course) => (subjectMap[course.name] || []).includes(assignment.subject))?.name || 'Islamic Foundation';
  const course = courses.find((item) => item.name === courseName);
  const validSubjects = subjectMap[courseName] || ['Islamic Studies'];
  const subject = validSubjects.includes(assignment.subject) ? assignment.subject : validSubjects[0];
  await pool.execute('UPDATE assignments SET course_id=?,subject=? WHERE id=?', [course.id, subject, assignment.id]);
}
await pool.query(`ALTER TABLE assignments MODIFY course_id BIGINT UNSIGNED NOT NULL`);

await pool.query(`DELETE r FROM results r JOIN students s ON s.id=r.student_id
  LEFT JOIN course_subjects cs ON cs.course_id=s.course_id AND cs.name=r.subject WHERE cs.id IS NULL`);
await pool.query(`INSERT INTO results (student_id,subject,marks,grade,status,recorded_by)
  SELECT s.id,cs.name,65+MOD(s.id*7+cs.display_order*9,34),
    CASE WHEN 65+MOD(s.id*7+cs.display_order*9,34)>=90 THEN 'A+' WHEN 65+MOD(s.id*7+cs.display_order*9,34)>=80 THEN 'A' WHEN 65+MOD(s.id*7+cs.display_order*9,34)>=70 THEN 'B' ELSE 'C' END,
    'Published',(SELECT id FROM users WHERE role='teacher' ORDER BY id LIMIT 1)
  FROM students s JOIN course_subjects cs ON cs.course_id=s.course_id
  WHERE NOT EXISTS (SELECT 1 FROM results r WHERE r.student_id=s.id AND r.subject=cs.name)`);

// Remove obsolete demonstration rows that were never attached to a real class.
await pool.query('DELETE FROM timetable_entries WHERE course_id IS NULL');
const [timetable] = await pool.query('SELECT id,course_id,subject FROM timetable_entries ORDER BY course_id,id');
const timetableCounters = new Map();
for (const row of timetable) {
  const course = courses.find((item) => item.id === row.course_id);
  const subjects = subjectMap[course?.name] || ['Islamic Studies'];
  if (!subjects.includes(row.subject)) {
    const position = timetableCounters.get(row.course_id) || 0;
    await pool.execute('UPDATE timetable_entries SET subject=? WHERE id=?', [subjects[position % subjects.length], row.id]);
    timetableCounters.set(row.course_id, position + 1);
  }
}

// Rebuild the development date sheet so every class has exactly its own subjects.
await pool.query('DELETE FROM exam_schedules');
for (const course of courses) {
  const subjects = subjectMap[course.name] || [];
  for (let index = 0; index < subjects.length; index += 1)
    await pool.execute(`INSERT INTO exam_schedules (course_id,exam_name,subject,exam_date,start_time,room,instructions)
      VALUES (?,'Term Assessment',?,DATE_ADD(CURDATE(),INTERVAL ? DAY),?,'Main Examination Hall','Bring your student card and arrive 20 minutes early.')
      ON DUPLICATE KEY UPDATE exam_name=VALUES(exam_name),start_time=VALUES(start_time),room=VALUES(room),instructions=VALUES(instructions)`,
      [course.id, subjects[index], 14 + index * 2, `${String(9 + (index % 3)).padStart(2, '0')}:00:00`]);
}

console.log('Class and subject structure migration applied.');
await pool.end();
