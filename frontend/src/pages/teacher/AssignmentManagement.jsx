import React, { useMemo, useState } from 'react';
import { BookOpen, CalendarDays, ClipboardList, Download, FileText, Paperclip, Search, Trash2, UploadCloud } from 'lucide-react';
import { useData } from '../../contexts/DataContext';
import { useToast } from '../../contexts/ToastContext';
import { downloadApiFile } from '../../services/api';
import { todayIso } from '../../utils/validation';
import TeacherPageHeader from '../../components/teacher/TeacherPageHeader';
import './teacherPortal.css';

const empty = { title: '', courseId: '', subject: '', description: '', dueDate: '', file: null };
const formatSize = (bytes) => bytes ? `${(bytes / 1024 / 1024).toFixed(2)} MB` : '';

export default function AssignmentManagement({ mode = 'upload' }) {
  const { assignments = [], courses = [], addAssignment, deleteAssignment } = useData();
  const { showToast } = useToast();
  const [form, setForm] = useState(empty);
  const [expandedId, setExpandedId] = useState(null);
  const [publishing, setPublishing] = useState(false);
  const [search, setSearch] = useState('');
  const selectedCourse = courses.find((course) => course.id === form.courseId);
  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return assignments.filter((assignment) => [assignment.title, assignment.courseName, assignment.subject, assignment.description, assignment.dueDate, ...(assignment.submissions || []).flatMap((item) => [item.studentName, item.studentId, item.fileName])].some((value) => String(value || '').toLowerCase().includes(term)));
  }, [assignments, search]);
  const setCourse = (courseId) => {
    const course = courses.find((item) => item.id === courseId);
    setForm((current) => ({ ...current, courseId, subject:course?.subjects?.[0] || '' }));
  };
  const submit = async (event) => {
    event.preventDefault(); setPublishing(true);
    try { await addAssignment(form); showToast('Assignment published to the selected class.', 'success'); setForm(empty); event.currentTarget.reset(); }
    catch (error) { showToast(error.message, 'error'); }
    finally { setPublishing(false); }
  };
  const download = async (path, name) => { try { await downloadApiFile(path, name); } catch (error) { showToast(error.message, 'error'); } };
  const remove = async (assignment) => {
    if (!window.confirm(`Delete “${assignment.title}” and all submissions?`)) return;
    try { await deleteAssignment(assignment.id); showToast('Assignment deleted.', 'success'); }
    catch (error) { showToast(error.message, 'error'); }
  };

  return <div className="teacher-workspace">
    <TeacherPageHeader icon={ClipboardList} eyebrow="CLASSWORK" title={mode === 'upload' ? 'Upload Assignment' : 'Uploaded Assignments'} description={mode === 'upload' ? 'Create clear classwork for an assigned class and subject.' : 'Review published work and manage student submissions.'}/>

    {mode === 'upload' ? <form className="assignment-upload-layout" onSubmit={submit}>
      <section className="glass-card teacher-surface assignment-section-card"><div className="teacher-section-head"><div><span><BookOpen size={18}/></span><div><h2>Class & Subject</h2><p>Choose where this assignment will be published.</p></div></div></div><div className="assignment-two-column"><div><label className="input-label">Class / Program</label><select className="input-field" required value={form.courseId} onChange={(event) => setCourse(event.target.value)}><option value="">Select assigned class</option>{courses.map((course) => <option key={course.id} value={course.id}>{course.name}</option>)}</select></div><div><label className="input-label">Subject</label><select className="input-field" required disabled={!selectedCourse} value={form.subject} onChange={(event) => setForm({ ...form, subject:event.target.value })}><option value="">Select assigned subject</option>{(selectedCourse?.subjects || []).map((subject) => <option key={subject}>{subject}</option>)}</select></div></div></section>
      <section className="glass-card teacher-surface assignment-section-card"><div className="teacher-section-head"><div><span><CalendarDays size={18}/></span><div><h2>Assignment Details</h2><p>Provide a clear title, deadline, and instructions.</p></div></div></div><div className="assignment-two-column"><div><label className="input-label">Assignment Title</label><input className="input-field" required minLength="2" maxLength="160" value={form.title} onChange={(event) => setForm({ ...form, title:event.target.value })} placeholder="e.g. Arabic vocabulary exercise"/></div><div><label className="input-label">Due Date</label><input className="input-field" type="date" min={todayIso()} required value={form.dueDate} onChange={(event) => setForm({ ...form, dueDate:event.target.value })}/></div><div className="assignment-wide"><label className="input-label">Instructions</label><textarea className="input-field" rows="5" required maxLength="5000" value={form.description} onChange={(event) => setForm({ ...form, description:event.target.value })} placeholder="Explain the task, required format, and submission expectations"/></div></div></section>
      <section className="glass-card teacher-surface assignment-publish-card"><div className="assignment-document"><span><UploadCloud size={21}/></span><div><h2>Assignment Document</h2><p>Attach a PDF or Word file if students need a worksheet or reference document.</p></div></div><label className="assignment-file-picker"><UploadCloud size={20}/><div><strong>{form.file ? form.file.name : 'Choose an optional document'}</strong><span>PDF, DOC, or DOCX · maximum 10 MB</span></div><input type="file" accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={(event) => setForm({ ...form, file:event.target.files[0] || null })}/></label><div className="assignment-publish-actions"><button type="button" className="btn btn-glass" onClick={() => setForm(empty)}>Reset Form</button><button className="btn btn-primary" disabled={publishing || !form.courseId || !form.subject}>{publishing ? 'Publishing…' : <><UploadCloud size={17}/> Publish Assignment</>}</button></div></section>
    </form> : <>
      <div className="glass-card" style={{marginBottom:'1rem'}}><div className="attendance-search"><Search size={17}/><input className="input-field" style={{margin:0}} value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search assignment, class, subject, student, or file"/></div></div>
      <div style={{display:'grid',gap:'1rem'}}>{filtered.map((assignment) => <article className="glass-card" key={assignment.id}>
        <div style={{display:'flex',justifyContent:'space-between',gap:'1rem',alignItems:'flex-start',flexWrap:'wrap'}}><div><span className="course-eyebrow">{assignment.courseName} · {assignment.subject}</span><h2 style={{fontSize:'1.1rem',margin:'.3rem 0'}}>{assignment.title}</h2><p style={{color:'var(--text-muted)',margin:0}}>Due {assignment.dueDate} · {assignment.submissions?.length || 0} submission{assignment.submissions?.length === 1 ? '' : 's'}</p>{assignment.description && <p style={{margin:'.65rem 0 0'}}>{assignment.description}</p>}{assignment.attachmentName && <button className="btn btn-glass" style={{marginTop:'.7rem'}} onClick={() => download(assignment.attachmentUrl, assignment.attachmentName)}><Paperclip size={16}/>{assignment.attachmentName} {formatSize(assignment.attachmentSize) && `(${formatSize(assignment.attachmentSize)})`}</button>}</div><div style={{display:'flex',gap:'.5rem'}}><button className="btn btn-glass" onClick={() => setExpandedId(expandedId === assignment.id ? null : assignment.id)}>{expandedId === assignment.id ? 'Hide submissions' : 'View submissions'}</button><button className="fee-icon-button" onClick={() => remove(assignment)} title="Delete assignment"><Trash2 size={16}/></button></div></div>
        {expandedId === assignment.id && <div style={{marginTop:'1rem',paddingTop:'1rem',borderTop:'1px solid var(--border-glass)',display:'grid',gap:'.7rem'}}>{assignment.submissions?.map((submission) => <div key={submission.studentId} style={{display:'flex',justifyContent:'space-between',gap:'1rem',alignItems:'center',padding:'.8rem',borderRadius:'10px',background:'var(--surface-2)'}}><div style={{display:'flex',alignItems:'center',gap:'.7rem'}}><FileText size={20} color="var(--primary)"/><div><strong>{submission.studentName}</strong><small style={{display:'block',color:'var(--text-muted)'}}>{submission.studentId} · {submission.fileName} · {formatSize(submission.fileSize)}</small></div></div><button className="btn btn-primary" onClick={() => download(submission.downloadUrl, submission.fileName)}><Download size={16}/> Download</button></div>)}{!assignment.submissions?.length && <p style={{color:'var(--text-muted)'}}>No student submissions yet.</p>}</div>}
      </article>)}{!filtered.length && <div className="glass-card teacher-empty">No assignments match your search.</div>}</div>
    </>}
  </div>;
}
