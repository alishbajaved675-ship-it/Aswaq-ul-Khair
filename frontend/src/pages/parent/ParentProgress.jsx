import React, { useState } from 'react';
import { BookOpen, CalendarDays, Search, UserRoundCheck } from 'lucide-react';
import { useData } from '../../contexts/DataContext';
import CourseProgressModal from '../../components/courses/CourseProgressModal';
import '../courseProgress.css';

export default function ParentProgress() {
  const { students, courseProgress } = useData();
  const [studentId, setStudentId] = useState('all');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const normalized = search.trim().toLowerCase();
  const visible = courseProgress.filter(item => (studentId === 'all' || item.studentId === studentId) && [item.courseName,item.studentName,item.teacherNames,...item.lessons.map(l => `${l.topic} ${l.description}`)].some(value => String(value || '').toLowerCase().includes(normalized)));
  return <div className="course-page">
    <header className="course-page-header"><div><span className="course-eyebrow">Parent learning view</span><h1>Children’s Course Progress</h1><p>See exactly what was studied, when it was covered, and the teacher’s latest progress.</p></div></header>
    <div className="glass-card" style={{display:'grid',gridTemplateColumns:'minmax(220px,1fr) minmax(200px,.45fr)',gap:'1rem'}}><div className="course-search"><Search size={18}/><input className="input-field" style={{margin:0,width:'100%'}} value={search} onChange={e => setSearch(e.target.value)} placeholder="Search course, topic, teacher, or child"/></div><select className="input-field" style={{margin:0}} value={studentId} onChange={e => setStudentId(e.target.value)}><option value="all">All children</option>{students.map(student => <option key={student.id} value={student.id}>{student.name}</option>)}</select></div>
    <section className="course-grid">{visible.map(enrollment => <button type="button" className="course-card" key={enrollment.id} onClick={() => setSelected(enrollment)}><div className="course-card-head"><span className="course-card-icon"><BookOpen size={23}/></span><span className="course-status">{enrollment.studentName}</span></div><h3>{enrollment.courseName}</h3><p>{enrollment.description || 'Active madrassah class.'}</p><div style={{display:'flex',flexWrap:'wrap',gap:'.35rem',marginTop:'.75rem'}}>{enrollment.subjects?.map(subject => <span key={subject} className="badge badge-info" style={{textTransform:'none'}}>{subject}</span>)}</div><div className="course-card-meta"><span><UserRoundCheck size={15}/> {enrollment.teacherNames}</span><span><CalendarDays size={15}/> {enrollment.lessons.length} lessons</span></div><div className="course-progress-bar"><span style={{width:`${enrollment.progress}%`}}/></div><div className="course-progress-label"><span>Class coverage</span><strong>{enrollment.progress}%</strong></div></button>)}{!visible.length && <div className="glass-card course-empty-card">No course progress matches the selected child or search.</div>}</section>
    <CourseProgressModal enrollment={selected} onClose={() => setSelected(null)}/>
  </div>;
}
