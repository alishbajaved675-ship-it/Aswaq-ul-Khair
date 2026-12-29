import React, { useEffect, useMemo, useState } from 'react';
import { BookOpenCheck, CalendarDays, Search, Trash2 } from 'lucide-react';
import { useData } from '../../contexts/DataContext';
import { useToast } from '../../contexts/ToastContext';
import { todayIso } from '../../utils/validation';
import TeacherPageHeader from '../../components/teacher/TeacherPageHeader';
import '../courseProgress.css';
import './teacherPortal.css';

const sevenDaysAgo = () => {
  const date = new Date(`${todayIso()}T00:00:00`);
  date.setDate(date.getDate() - 7);
  return date.toISOString().slice(0, 10);
};

export default function CourseProgressManagement() {
  const { courseProgress, addCourseLesson, deleteCourseLesson } = useData();
  const { showToast } = useToast();
  const courseOptions = useMemo(() => [...new Map(courseProgress.map(item => [item.courseId,item])).values()], [courseProgress]);
  const [courseId, setCourseId] = useState('');
  const [subject, setSubject] = useState('');
  const [search, setSearch] = useState('');
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ date: todayIso(), topic: '', description: '', homework: '', coveragePercent: '' });
  useEffect(() => { if (!courseId && courseOptions[0]) setCourseId(courseOptions[0].courseId); }, [courseId, courseOptions]);
  const selected = courseOptions.find(item => item.courseId === courseId);
  useEffect(() => { if (selected?.subjects?.length && !selected.subjects.includes(subject)) setSubject(selected.subjects[0]); }, [selected, subject]);
  const selectedSubject = selected?.subjectProgress?.find(item => item.subject === subject);
  const normalized = search.trim().toLowerCase();
  const lessons = (selectedSubject?.lessons || []).filter(lesson => [lesson.topic,lesson.description,lesson.homework,lesson.date].some(value => String(value || '').toLowerCase().includes(normalized)));
  const submit = async event => {
    event.preventDefault(); setSaving(true);
    try { const result = await addCourseLesson({ courseId, subject, ...form, coveragePercent:Number(form.coveragePercent) }); showToast(result.message,'success'); setForm(previous => ({...previous,topic:'',description:'',homework:''})); }
    catch(error){ showToast(error.message,'error'); } finally { setSaving(false); }
  };
  const remove = async lesson => { if(!window.confirm(`Delete the lesson record “${lesson.topic}”?`)) return; try { await deleteCourseLesson(lesson.id); showToast('Lesson record deleted.','success'); } catch(error){ showToast(error.message,'error'); } };
  return <div className="course-page teacher-workspace"><TeacherPageHeader icon={BookOpenCheck} eyebrow="ACADEMIC DELIVERY" title="Course Progress" description="Record covered topics, homework, and cumulative subject progress for students and parents."/>
    {!courseOptions.length ? <div className="glass-card course-empty-card">No course is assigned to your timetable. Ask the administrator to assign a course before recording progress.</div> : <div className="course-management-grid">
      <form className="glass-card course-progress-form" onSubmit={submit}><div style={{display:'flex',gap:'.6rem',alignItems:'center',marginBottom:'1rem'}}><BookOpenCheck color="var(--primary)"/><h2 style={{fontSize:'1.15rem'}}>Publish lesson</h2></div><label className="input-label">Assigned class</label><select className="input-field" required value={courseId} onChange={e => {setCourseId(e.target.value);setSubject('');}}>{courseOptions.map(course => <option key={course.courseId} value={course.courseId}>{course.courseName}</option>)}</select><label className="input-label">Subject</label><select className="input-field" required value={subject} onChange={e=>setSubject(e.target.value)}>{(selected?.subjects||[]).map(item=><option key={item}>{item}</option>)}</select><label className="input-label">Lesson date</label><input className="input-field" type="date" required min={sevenDaysAgo()} max={todayIso()} value={form.date} onChange={e => setForm({...form,date:e.target.value})}/><label className="input-label">Topic studied</label><input className="input-field" required minLength="2" maxLength="160" value={form.topic} onChange={e => setForm({...form,topic:e.target.value})} placeholder="e.g. Rules of Noon Sakinah"/><label className="input-label">What was covered</label><textarea className="input-field" rows="3" maxLength="2000" value={form.description} onChange={e => setForm({...form,description:e.target.value})} placeholder="Clear summary for students and parents"/><label className="input-label">Practice / homework</label><textarea className="input-field" rows="2" maxLength="1000" value={form.homework} onChange={e => setForm({...form,homework:e.target.value})} placeholder="Optional practice instructions"/><label className="input-label">Cumulative subject coverage (%)</label><input className="input-field" type="number" required min="0" max="100" step="1" value={form.coveragePercent} onChange={e => setForm({...form,coveragePercent:e.target.value})}/><small style={{display:'block',color:'var(--text-muted)',marginBottom:'1rem'}}>Lesson date is limited to today or the previous seven days. Coverage cannot decrease.</small><button className="btn btn-primary" style={{width:'100%'}} disabled={saving}>{saving?'Publishing…':'Publish progress'}</button></form>
      <section className="glass-card" style={{minWidth:0}}><div style={{display:'flex',justifyContent:'space-between',gap:'1rem',alignItems:'center',marginBottom:'1rem',flexWrap:'wrap'}}><div><h2 style={{fontSize:'1.15rem'}}>{subject} · {selected?.courseName}</h2><p style={{margin:'.25rem 0 0',color:'var(--text-muted)'}}>Current coverage: <strong style={{color:'var(--primary)'}}>{selectedSubject?.progress || 0}%</strong></p></div><div className="course-search"><Search size={18}/><input className="input-field" style={{margin:0}} value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search lesson history"/></div></div><div style={{overflowX:'auto'}}><table className="course-lesson-table"><thead><tr><th>Date</th><th>Topic</th><th>Coverage</th><th>Practice</th><th></th></tr></thead><tbody>{lessons.map(lesson=><tr key={lesson.id}><td><CalendarDays size={15} style={{verticalAlign:'middle',marginRight:'.35rem'}}/>{lesson.date}</td><td><strong>{lesson.topic}</strong><br/><small style={{color:'var(--text-muted)'}}>{lesson.description}</small></td><td><strong style={{color:'var(--primary)'}}>{lesson.coveragePercent}%</strong></td><td>{lesson.homework||'—'}</td><td style={{textAlign:'right'}}><button className="fee-icon-button" title="Delete recent lesson" onClick={()=>remove(lesson)}><Trash2 size={16}/></button></td></tr>)}{!lessons.length&&<tr><td colSpan="5" style={{textAlign:'center',padding:'2.5rem',color:'var(--text-muted)'}}>No lesson records match this subject and search.</td></tr>}</tbody></table></div></section>
    </div>}
  </div>;
}
