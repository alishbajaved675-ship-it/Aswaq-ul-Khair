import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pool } from '../config/db.js';
import { courseContentRoot } from '../middleware/courseContentUpload.js';

const hasColumn = async (table, column) => {
  const [[row]] = await pool.execute(
    'SELECT COUNT(*) AS total FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=? AND COLUMN_NAME=?',
    [table, column],
  );
  return Number(row.total) > 0;
};

const hasIndex = async (table, index) => {
  const [[row]] = await pool.execute(
    'SELECT COUNT(*) AS total FROM information_schema.STATISTICS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=? AND INDEX_NAME=?',
    [table, index],
  );
  return Number(row.total) > 0;
};

if (!(await hasColumn('course_contents', 'subject'))) {
  await pool.query('ALTER TABLE course_contents ADD COLUMN subject VARCHAR(120) NULL AFTER teacher_id');
}

const [courses] = await pool.query('SELECT id,code,name FROM courses ORDER BY code');
const [subjects] = await pool.query('SELECT course_id,name,display_order FROM course_subjects ORDER BY course_id,display_order,name');
const [teachers] = await pool.query("SELECT id,name,email FROM users WHERE role='teacher' AND is_active=TRUE ORDER BY id");

const teacherEmailBySubject = {
  'Hifz Memorization': 'ahmadraza@aswaq.edu',
  'Manzil Revision': 'ahmadraza@aswaq.edu',
  'Quran Recitation': 'zaidhassan@aswaq.edu',
  Tajweed: 'abdulbasit@aswaq.edu',
  'Islamic Studies': 'salmankhalid@aswaq.edu',
  'Nazra Quran': 'zaidhassan@aswaq.edu',
  'Arabic Language': 'bilalahmed@aswaq.edu',
  Fiqh: 'muhammadusman@aswaq.edu',
  Hadith: 'hamzafarooq@aswaq.edu',
  Tafseer: 'hamzafarooq@aswaq.edu',
  Seerah: 'saadmahmood@aswaq.edu',
  Aqaid: 'salmankhalid@aswaq.edu',
  'Dua & Sunnah': 'abdullahkhan@aswaq.edu',
  Akhlaq: 'umarsiddiqui@aswaq.edu',
};

const teacherFor = (subject, fallbackIndex = 0) =>
  teachers.find((teacher) => teacher.email === teacherEmailBySubject[subject]) ||
  teachers[fallbackIndex % teachers.length];

const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const times = ['08:00:00', '09:30:00', '11:00:00', '12:30:00'];
const slots = days.flatMap((day) => times.map((time) => ({ day, time })));
const rooms = ['Hifz Hall A', 'Hifz Hall B', 'Tajweed Hall', 'Aalim Hall', 'Foundation Hall'];
const classSlots = new Set();
const teacherSlots = new Set();

await pool.query('DELETE FROM timetable_entries');
for (let courseIndex = 0; courseIndex < courses.length; courseIndex += 1) {
  const course = courses[courseIndex];
  const courseSubjects = subjects.filter((subject) => subject.course_id === course.id);
  for (let subjectIndex = 0; subjectIndex < courseSubjects.length; subjectIndex += 1) {
    const subject = courseSubjects[subjectIndex].name;
    const teacher = teacherFor(subject, subjectIndex);
    for (let weeklyClass = 0; weeklyClass < 2; weeklyClass += 1) {
      const preferred = courseIndex * 3 + subjectIndex * 2 + weeklyClass * 9;
      let chosen;
      for (let attempt = 0; attempt < slots.length; attempt += 1) {
        const candidate = slots[(preferred + attempt) % slots.length];
        const slotKey = `${candidate.day}-${candidate.time}`;
        if (!classSlots.has(`${course.id}-${slotKey}`) && !teacherSlots.has(`${teacher.id}-${slotKey}`)) {
          chosen = candidate;
          classSlots.add(`${course.id}-${slotKey}`);
          teacherSlots.add(`${teacher.id}-${slotKey}`);
          break;
        }
      }
      if (!chosen) throw new Error(`Unable to schedule ${course.name} / ${subject} without a conflict.`);
      await pool.execute(
        `INSERT INTO timetable_entries (course_id,subject,teacher_id,teacher_name,day_of_week,start_time,room)
         VALUES (?,?,?,?,?,?,?)`,
        [course.id, subject, teacher.id, teacher.name, chosen.day, chosen.time, rooms[courseIndex % rooms.length]],
      );
    }
  }
}

if (!(await hasIndex('timetable_entries', 'uq_timetable_class_slot'))) {
  await pool.query('ALTER TABLE timetable_entries ADD UNIQUE KEY uq_timetable_class_slot (course_id,day_of_week,start_time)');
}
if (!(await hasIndex('timetable_entries', 'uq_timetable_teacher_slot'))) {
  await pool.query('ALTER TABLE timetable_entries ADD UNIQUE KEY uq_timetable_teacher_slot (teacher_id,day_of_week,start_time)');
}

if (!(await hasColumn('course_lessons', 'subject'))) {
  await pool.query('ALTER TABLE course_lessons ADD COLUMN subject VARCHAR(120) NULL AFTER teacher_id');
}
const [existingLessons] = await pool.query('SELECT id,course_id,subject FROM course_lessons ORDER BY course_id,lesson_date,id');
const lessonPositions = new Map();
for (const lesson of existingLessons) {
  const validSubjects = subjects.filter((subject) => subject.course_id === lesson.course_id).map((subject) => subject.name);
  if (!validSubjects.length) continue;
  if (!validSubjects.includes(lesson.subject)) {
    const position = lessonPositions.get(lesson.course_id) || 0;
    await pool.execute('UPDATE course_lessons SET subject=? WHERE id=?', [validSubjects[position % validSubjects.length], lesson.id]);
    lessonPositions.set(lesson.course_id, position + 1);
  }
}
if (await hasIndex('course_lessons', 'uq_course_lesson')) {
  await pool.query('ALTER TABLE course_lessons DROP INDEX uq_course_lesson');
}
await pool.query('ALTER TABLE course_lessons MODIFY subject VARCHAR(120) NOT NULL');
if (!(await hasIndex('course_lessons', 'uq_course_subject_lesson'))) {
  await pool.query('ALTER TABLE course_lessons ADD UNIQUE KEY uq_course_subject_lesson (course_id,subject,lesson_date,topic)');
}
if (!(await hasIndex('course_lessons', 'idx_lesson_course_subject_date'))) {
  await pool.query('ALTER TABLE course_lessons ADD INDEX idx_lesson_course_subject_date (course_id,subject,lesson_date)');
}
for (const course of courses) {
  const courseSubjects = subjects.filter((subject) => subject.course_id === course.id);
  for (let index = 0; index < courseSubjects.length; index += 1) {
    const subject = courseSubjects[index].name;
    const [[exists]] = await pool.execute('SELECT id FROM course_lessons WHERE course_id=? AND subject=? LIMIT 1', [course.id, subject]);
    if (exists) continue;
    const [[scheduledTeacher]] = await pool.execute('SELECT teacher_id FROM timetable_entries WHERE course_id=? AND subject=? LIMIT 1', [course.id, subject]);
    await pool.execute(
      `INSERT INTO course_lessons (course_id,teacher_id,subject,lesson_date,topic,description,homework,coverage_percent)
       VALUES (?,?,?,DATE_SUB(CURDATE(),INTERVAL ? DAY),?,?,?,?)`,
      [course.id, scheduledTeacher.teacher_id, subject, 12 - Math.min(index, 10), `${subject} foundations`, `Core concepts and guided practice for ${subject}.`, `Revise the completed ${subject} lesson.`, 10 + index * 5],
    );
  }
}

const [existingContents] = await pool.query('SELECT id,course_id,subject FROM course_contents ORDER BY course_id,id');
const contentPositions = new Map();
for (const content of existingContents) {
  const validSubjects = subjects.filter((subject) => subject.course_id === content.course_id).map((subject) => subject.name);
  if (!validSubjects.length) continue;
  if (!validSubjects.includes(content.subject)) {
    const position = contentPositions.get(content.course_id) || 0;
    await pool.execute('UPDATE course_contents SET subject=? WHERE id=?', [validSubjects[position % validSubjects.length], content.id]);
    contentPositions.set(content.course_id, position + 1);
  }
}
await pool.query('ALTER TABLE course_contents MODIFY subject VARCHAR(120) NOT NULL');
if (!(await hasIndex('course_contents', 'idx_content_course_subject_created'))) {
  await pool.query('ALTER TABLE course_contents ADD INDEX idx_content_course_subject_created (course_id,subject,created_at)');
}

await mkdir(courseContentRoot, { recursive: true });
for (const course of courses) {
  const courseSubjects = subjects.filter((subject) => subject.course_id === course.id);
  for (const subjectRow of courseSubjects) {
    const subject = subjectRow.name;
    const [[exists]] = await pool.execute('SELECT id FROM course_contents WHERE course_id=? AND subject=? LIMIT 1', [course.id, subject]);
    if (exists) continue;
    const [[scheduledTeacher]] = await pool.execute(
      'SELECT teacher_id,teacher_name FROM timetable_entries WHERE course_id=? AND subject=? ORDER BY day_of_week,start_time LIMIT 1',
      [course.id, subject],
    );
    const storedName = `academic-content-${course.code.toLowerCase()}-${subject.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.doc`;
    const originalName = `${subject.replace(/[^A-Za-z0-9]+/g, '_')}_Study_Notes.doc`;
    const title = `${subject} – Foundation Notes`;
    const body = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${title}</title></head><body style="font-family:Calibri,Arial,sans-serif;line-height:1.65;margin:48px"><h1>Aswaq-ul-Khair Madrassa</h1><h2>${title}</h2><p><strong>Class:</strong> ${course.name}</p><p><strong>Subject:</strong> ${subject}</p><hr><p>Teacher-prepared learning objectives, key concepts, guided examples, revision questions, and assigned practice for ${subject}.</p></body></html>`;
    await writeFile(path.join(courseContentRoot, storedName), body, 'utf8');
    await pool.execute(
      `INSERT INTO course_contents (course_id,teacher_id,subject,title,description,file_stored_name,file_original_name,file_mime_type,file_size)
       VALUES (?,?,?,?,?,?,?,'application/msword',?)`,
      [course.id, scheduledTeacher.teacher_id, subject, title, `Official notes for ${subject} in ${course.name}.`, storedName, originalName, Buffer.byteLength(body)],
    );
  }
}

console.log('Student academics finalized: subject content and synchronized timetables are ready.');
await pool.end();
