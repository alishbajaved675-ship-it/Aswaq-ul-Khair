SET NAMES utf8mb4;

SELECT 'DATABASE SUMMARY' AS section;
SELECT 'Users' AS table_name, COUNT(*) AS records FROM users
UNION ALL SELECT 'Courses', COUNT(*) FROM courses
UNION ALL SELECT 'Course enrollments', COUNT(*) FROM student_course_enrollments
UNION ALL SELECT 'Course lesson records', COUNT(*) FROM course_lessons
UNION ALL SELECT 'Course content files', COUNT(*) FROM course_contents
UNION ALL SELECT 'Students', COUNT(*) FROM students
UNION ALL SELECT 'Parent links', COUNT(*) FROM student_guardians
UNION ALL SELECT 'Hostel rooms', COUNT(*) FROM hostel_rooms
UNION ALL SELECT 'Hostel allocations', COUNT(*) FROM hostel_allocations
UNION ALL SELECT 'Attendance sessions', COUNT(*) FROM attendance_sessions
UNION ALL SELECT 'Attendance records', COUNT(*) FROM attendance_records
UNION ALL SELECT 'Results', COUNT(*) FROM results
UNION ALL SELECT 'Fee payments', COUNT(*) FROM fee_payments
UNION ALL SELECT 'Fee vouchers', COUNT(*) FROM fee_vouchers
UNION ALL SELECT 'Fee payment submissions', COUNT(*) FROM fee_payment_requests
UNION ALL SELECT 'Announcements', COUNT(*) FROM announcements
UNION ALL SELECT 'Assignments', COUNT(*) FROM assignments
UNION ALL SELECT 'Assignment submissions', COUNT(*) FROM assignment_submissions
UNION ALL SELECT 'Student notes', COUNT(*) FROM student_notes
UNION ALL SELECT 'Timetable entries', COUNT(*) FROM timetable_entries
UNION ALL SELECT 'Donation needs', COUNT(*) FROM donation_needs
UNION ALL SELECT 'Money donations', COUNT(*) FROM donations
UNION ALL SELECT 'Zakat profiles', COUNT(*) FROM zakat_profiles
UNION ALL SELECT 'Goods donations', COUNT(*) FROM in_kind_donations
UNION ALL SELECT 'Goods donation items', COUNT(*) FROM in_kind_donation_items;

SELECT 'USERS (password hashes intentionally hidden)' AS section;
SELECT id, public_id, name, email, role, phone, subject, verified, is_active, created_at
FROM users ORDER BY role, name;

SELECT 'COURSES' AS section;
SELECT * FROM courses ORDER BY code;

SELECT 'COURSE ENROLLMENTS' AS section;
SELECT e.id,s.roll_no,s.name AS student,c.code,c.name AS course,e.enrolled_at,e.status
FROM student_course_enrollments e
JOIN students s ON s.id=e.student_id
JOIN courses c ON c.id=e.course_id
ORDER BY s.roll_no,c.name;

SELECT 'COURSE LESSON PROGRESS' AS section;
SELECT l.id,c.code,c.name AS course,l.lesson_date,l.topic,l.description,l.homework,
       l.coverage_percent,u.name AS teacher
FROM course_lessons l
JOIN courses c ON c.id=l.course_id
JOIN users u ON u.id=l.teacher_id
ORDER BY c.name,l.lesson_date DESC;

SELECT 'COURSE CONTENT FILES' AS section;
SELECT cc.id,c.code,c.name AS course,cc.title,cc.description,cc.file_original_name,
       cc.file_mime_type,cc.file_size,u.name AS teacher,cc.created_at
FROM course_contents cc
JOIN courses c ON c.id=cc.course_id
JOIN users u ON u.id=cc.teacher_id
ORDER BY c.name,cc.created_at DESC;

SELECT 'STUDENTS' AS section;
SELECT s.id, s.roll_no, s.name, s.age, c.name AS course, s.guardian_name,
       s.status, s.email, u.email AS login_email, s.created_at
FROM students s
LEFT JOIN courses c ON c.id=s.course_id
LEFT JOIN users u ON u.id=s.user_id
ORDER BY s.roll_no;

SELECT 'STUDENT AND PARENT LINKS' AS section;
SELECT s.roll_no, s.name AS student, p.name AS parent, p.email AS parent_email,
       sg.relationship
FROM student_guardians sg
JOIN students s ON s.id=sg.student_id
JOIN users p ON p.id=sg.parent_user_id
ORDER BY s.roll_no, p.name;

SELECT 'HOSTEL ROOMS' AS section;
SELECT r.id, r.room_no, r.floor, r.capacity,
       SUM(CASE WHEN a.released_at IS NULL THEN 1 ELSE 0 END) AS occupied
FROM hostel_rooms r
LEFT JOIN hostel_allocations a ON a.room_id=r.id
GROUP BY r.id ORDER BY r.room_no;

SELECT 'HOSTEL ALLOCATIONS' AS section;
SELECT r.room_no, r.floor, s.roll_no, s.name AS student, a.allocated_at, a.released_at
FROM hostel_allocations a
JOIN hostel_rooms r ON r.id=a.room_id
JOIN students s ON s.id=a.student_id
ORDER BY r.room_no, s.roll_no;

SELECT 'ATTENDANCE SESSIONS' AS section;
SELECT ats.id, ats.attendance_date, ats.class_name, c.code AS course_code,
       u.name AS marked_by, ats.created_at
FROM attendance_sessions ats
LEFT JOIN courses c ON c.id=ats.course_id
JOIN users u ON u.id=ats.marked_by
ORDER BY ats.attendance_date DESC, ats.class_name;

SELECT 'ATTENDANCE RECORDS' AS section;
SELECT ats.attendance_date, ats.class_name, s.roll_no, s.name AS student,
       ar.status
FROM attendance_records ar
JOIN attendance_sessions ats ON ats.id=ar.session_id
JOIN students s ON s.id=ar.student_id
ORDER BY ats.attendance_date DESC, ats.class_name, s.roll_no;

SELECT 'ACADEMIC RESULTS' AS section;
SELECT r.id, s.roll_no, s.name AS student, r.subject, r.marks, r.grade,
       r.status, u.name AS recorded_by, r.created_at
FROM results r
JOIN students s ON s.id=r.student_id
LEFT JOIN users u ON u.id=r.recorded_by
ORDER BY s.roll_no, r.subject;

SELECT 'FEE PAYMENTS' AS section;
SELECT f.id, s.roll_no, s.name AS student, f.amount, f.billing_month,
       f.billing_year, f.payment_date, u.name AS recorded_by
FROM fee_payments f
JOIN students s ON s.id=f.student_id
LEFT JOIN users u ON u.id=f.recorded_by
ORDER BY f.payment_date DESC, s.roll_no;

SELECT 'FEE VOUCHERS' AS section;
SELECT v.id,v.voucher_no,s.roll_no,s.name AS student,v.billing_month,v.billing_year,
       v.total_amount,v.issue_date,v.due_date,v.status,v.notes
FROM fee_vouchers v JOIN students s ON s.id=v.student_id
ORDER BY v.billing_year DESC,v.billing_month DESC,s.roll_no;

SELECT 'FEE PAYMENT SUBMISSIONS' AS section;
SELECT pr.id,v.voucher_no,p.name AS submitted_by,pr.payment_method,
       pr.transaction_reference,pr.status,pr.submitted_at,r.name AS reviewed_by,
       pr.reviewed_at,pr.review_note
FROM fee_payment_requests pr
JOIN fee_vouchers v ON v.id=pr.voucher_id
JOIN users p ON p.id=pr.submitted_by
LEFT JOIN users r ON r.id=pr.reviewed_by
ORDER BY pr.submitted_at DESC;

SELECT 'ANNOUNCEMENTS' AS section;
SELECT a.id, a.title, a.text, u.name AS author, a.target_role, a.created_at
FROM announcements a
LEFT JOIN users u ON u.id=a.author_id
ORDER BY a.created_at DESC;

SELECT 'TEACHER ASSIGNMENTS' AS section;
SELECT a.id, a.title, a.subject, a.description, a.due_date,
       u.name AS teacher, a.attachment_original_name, a.attachment_size,
       a.created_at
FROM assignments a
JOIN users u ON u.id=a.teacher_id
ORDER BY a.due_date, a.title;

SELECT 'STUDENT ASSIGNMENT SUBMISSIONS' AS section;
SELECT sub.id, a.title AS assignment, s.roll_no, s.name AS student,
       sub.file_original_name, sub.file_size, sub.submitted_at
FROM assignment_submissions sub
JOIN assignments a ON a.id=sub.assignment_id
JOIN students s ON s.id=sub.student_id
ORDER BY sub.submitted_at DESC, s.roll_no;

SELECT 'STUDENT NOTES' AS section;
SELECT n.id, s.roll_no, s.name AS student, u.name AS teacher, n.title,
       n.note_text, n.created_at
FROM student_notes n
JOIN students s ON s.id=n.student_id
JOIN users u ON u.id=n.teacher_id
ORDER BY n.created_at DESC, s.roll_no;

SELECT 'TIMETABLE' AS section;
SELECT t.id, c.name AS course, t.subject, COALESCE(u.name,t.teacher_name) AS teacher,
       t.day_of_week, t.start_time, t.room
FROM timetable_entries t
LEFT JOIN courses c ON c.id=t.course_id
LEFT JOIN users u ON u.id=t.teacher_id
ORDER BY FIELD(t.day_of_week,'Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'), t.start_time;

SELECT 'DONATION NEEDS' AS section;
SELECT n.id, n.code, n.type, n.description, n.target_amount, n.zakat_eligible,
       n.status, u.name AS created_by, n.created_at
FROM donation_needs n
JOIN users u ON u.id=n.created_by
ORDER BY n.code;

SELECT 'MONEY DONATIONS' AS section;
SELECT d.id, d.reference_no, u.name AS donor, u.email AS donor_email,
       n.type AS purpose, d.donation_kind, d.amount, d.status, d.donated_at
FROM donations d
JOIN users u ON u.id=d.donor_user_id
JOIN donation_needs n ON n.id=d.need_id
ORDER BY d.donated_at DESC;

SELECT 'ZAKAT PROFILES' AS section;
SELECT z.id, u.name AS donor, u.email AS donor_email, z.zakat_year,
       z.gold_value, z.silver_value, z.cash_savings, z.investments,
       z.business_assets, z.receivables, z.liabilities,
       z.nisab_threshold, z.calculated_due, z.updated_at
FROM zakat_profiles z
JOIN users u ON u.id=z.donor_user_id
ORDER BY z.zakat_year DESC, u.name;

SELECT 'GOODS DONATIONS' AS section;
SELECT ik.id, ik.reference_no, u.name AS donor, ik.category, ik.donor_phone,
       ik.pickup_address, ik.preferred_date, ik.notes, ik.status, ik.created_at
FROM in_kind_donations ik
JOIN users u ON u.id=ik.donor_user_id
ORDER BY ik.created_at DESC;

SELECT 'GOODS DONATION ITEMS' AS section;
SELECT ik.reference_no, i.item_name, i.quantity, i.unit, i.item_condition
FROM in_kind_donation_items i
JOIN in_kind_donations ik ON ik.id=i.donation_id
ORDER BY ik.reference_no, i.id;

SELECT 'APPLICATION SETTINGS' AS section;
SELECT * FROM app_settings ORDER BY setting_key;
