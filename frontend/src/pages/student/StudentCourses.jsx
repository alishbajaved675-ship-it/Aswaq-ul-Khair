import React from 'react';
import { BookOpen, GraduationCap } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useData } from '../../contexts/DataContext';
import '../courseProgress.css';

export default function StudentCourses() {
  const { courses = [], timetables = [], attendance = [] } = useData();
  const navigate = useNavigate();
  const rows = courses.flatMap(course => (course.subjects || []).map(subject => {
    const teacher = timetables.find(item => item.courseId === course.id && item.subject === subject)?.teacher || 'Not assigned';
    const records = attendance.filter(item => item.class === course.name && item.subject === subject).flatMap(item => item.records || []);
    const present = records.filter(record => record.status === 'present').length;
    const absent = records.filter(record => record.status === 'absent').length;
    return { course, subject, teacher, lectures: records.length, present, absent, percentage: records.length ? Math.round((present / records.length) * 100) : null };
  }));

  const openContent = row => navigate(`/student/content?course=${encodeURIComponent(row.course.id)}&subject=${encodeURIComponent(row.subject)}`);

  return <div className="academic-page">
    <header className="academic-hero"><div className="academic-hero-icon"><GraduationCap size={27}/></div><div><span>MY ACADEMICS</span><h1>Courses</h1><p>Your enrolled subjects and attendance record.</p></div><div className="academic-hero-summary"><small>Current class</small><strong>{courses[0]?.name || 'Not assigned'}</strong><span>{rows.length} enrolled subjects</span></div></header>
    <section className="academic-table-shell">
      <div className="academic-section-title"><div><span className="academic-section-icon"><BookOpen size={19}/></span><div><h2>Enrolled Subjects</h2><p>Select a subject title to open its course content.</p></div></div><b>{rows.length} Subjects</b></div>
      <div className="academic-table-wrap"><table className="academic-table"><thead><tr><th>S#</th><th>Course Title</th><th>Class</th><th>Faculty</th><th>Lectures</th><th>P</th><th>A</th><th>Attendance %</th></tr></thead><tbody>
        {rows.map((row, index) => <tr key={`${row.course.id}-${row.subject}`}><td><span className="academic-number">{index + 1}</span></td><td><button type="button" className="academic-course-link" onClick={() => openContent(row)}>{row.subject}</button></td><td><span className="academic-class-pill">{row.course.name}</span></td><td>{row.teacher}</td><td>{row.lectures}</td><td><strong className="academic-present">{row.present}</strong></td><td><strong className="academic-absent">{row.absent}</strong></td><td><span className={`academic-percentage ${row.percentage !== null && row.percentage < 75 ? 'low' : ''}`}>{row.percentage === null ? 'N/A' : `${row.percentage}%`}</span></td></tr>)}
        {!rows.length && <tr><td colSpan="8"><div className="course-empty-card"><BookOpen size={34} /><p>No courses are configured for your class.</p></div></td></tr>}
      </tbody></table></div>
    </section>
  </div>;
}
