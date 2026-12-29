import React from 'react';
import { createPortal } from 'react-dom';
import { BookOpenCheck, CalendarDays, ClipboardList, X } from 'lucide-react';

export default function CourseProgressModal({ enrollment, onClose }) {
  if (!enrollment) return null;
  return createPortal(<div className="course-modal-overlay" role="presentation" onMouseDown={event => event.target === event.currentTarget && onClose()}>
    <section className="course-progress-modal" role="dialog" aria-modal="true" aria-labelledby="course-progress-title">
      <header className="course-modal-header"><div><span className="course-eyebrow">Course learning record</span><h2 id="course-progress-title">{enrollment.courseName}</h2><p>{enrollment.studentName} • {enrollment.studentId}</p></div><button className="course-close" onClick={onClose} aria-label="Close"><X size={22}/></button></header>
      <div className="course-modal-summary"><div className="course-progress-ring" style={{'--progress':`${enrollment.progress}%`}}><strong>{enrollment.progress}%</strong><span>covered</span></div><div><span className="course-status">{enrollment.status}</span><h3>{enrollment.teacherNames}</h3><p>{enrollment.description || 'Active madrassah class with teacher-recorded lesson progress.'}</p><div style={{display:'flex',flexWrap:'wrap',gap:'.35rem',margin:'.65rem 0'}}>{enrollment.subjects?.map(subject => <span key={subject} className="badge badge-info" style={{textTransform:'none'}}>{subject}</span>)}</div><small>Enrolled {enrollment.enrolledAt}</small></div></div>
      <div className="course-modal-content"><div className="course-section-heading"><div><BookOpenCheck size={21}/><div><h3>Topics studied</h3><p>Published by the assigned teacher</p></div></div><span>{enrollment.lessons.length} lesson records</span></div>
        <div className="course-timeline">{enrollment.lessons.map(lesson => <article className="course-lesson" key={lesson.id}><div className="course-lesson-marker"/><div className="course-lesson-card"><div className="course-lesson-top"><div><span><CalendarDays size={15}/>{lesson.date}{lesson.subject ? ` · ${lesson.subject}` : ''}</span><h4>{lesson.topic}</h4></div><strong>{lesson.coveragePercent}% covered</strong></div>{lesson.description && <p>{lesson.description}</p>}{lesson.homework && <div className="course-homework"><ClipboardList size={17}/><div><span>Assigned practice</span><p>{lesson.homework}</p></div></div>}<small>Recorded by {lesson.teacherName}</small></div></article>)}{!enrollment.lessons.length && <div className="course-empty">The teacher has not published a lesson record for this subject yet.</div>}</div>
      </div>
    </section>
  </div>, document.body);
}
