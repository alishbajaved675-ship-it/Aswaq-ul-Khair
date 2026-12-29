import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, Download, Plus, Search, Trash2, UploadCloud, X } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useData } from '../../contexts/DataContext';
import { useToast } from '../../contexts/ToastContext';
import { downloadApiFile } from '../../services/api';
import TeacherPageHeader from '../../components/teacher/TeacherPageHeader';
import '../teacher/teacherPortal.css';

const emptyForm = { courseId:'', subject:'', title:'', description:'', file:null };

export default function CourseContent() {
  const { role } = useAuth();
  const { courses = [], courseContents = [], addCourseContent, deleteCourseContent } = useData();
  const { showToast } = useToast();
  const [params, setParams] = useSearchParams();
  const canUpload = role === 'teacher' || role === 'admin';
  const teacherView = role === 'teacher';
  const [form, setForm] = useState(emptyForm);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [filterCourse, setFilterCourse] = useState(params.get('course') || '');
  const [filterSubject, setFilterSubject] = useState(params.get('subject') || '');
  const [search, setSearch] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => { if (!filterCourse && courses.length) setFilterCourse(courses[0].id); }, [courses, filterCourse]);
  const selectedCourse = courses.find((course) => course.id === filterCourse);
  const filterSubjects = useMemo(() => selectedCourse?.subjects || [], [selectedCourse]);
  useEffect(() => { if (filterSubjects.length && !filterSubjects.includes(filterSubject)) setFilterSubject(filterSubjects[0]); }, [filterSubjects, filterSubject]);
  useEffect(() => { if (!filterCourse) return; const next={course:filterCourse}; if(filterSubject) next.subject=filterSubject; setParams(next,{replace:true}); }, [filterCourse, filterSubject, setParams]);

  const uploadCourse = courses.find((course) => course.id === form.courseId);
  const visible = useMemo(() => {
    const term=search.trim().toLowerCase();
    return courseContents.filter((item) => (!filterCourse || item.courseId===filterCourse) && (!filterSubject || item.subject===filterSubject) && [item.title,item.description,item.teacherName,item.fileName,item.date].some((value)=>String(value||'').toLowerCase().includes(term)));
  }, [courseContents, filterCourse, filterSubject, search]);
  const changeUploadCourse = (courseId) => { const course=courses.find((item)=>item.id===courseId); setForm((current)=>({...current,courseId,subject:course?.subjects?.[0]||''})); };
  const submit = async (event) => {
    event.preventDefault(); setSaving(true);
    try { const result=await addCourseContent(form); showToast(result.message,'success'); setForm(emptyForm); setUploadOpen(false); }
    catch(error){showToast(error.message,'error');} finally{setSaving(false);}
  };
  const download = async (item) => { try{await downloadApiFile(item.downloadUrl,item.fileName);}catch(error){showToast(error.message,'error');} };
  const remove = async (item) => { if(!window.confirm(`Delete “${item.title}”? Students will no longer have access.`)) return; try{await deleteCourseContent(item.id);showToast('Course content deleted.','success');}catch(error){showToast(error.message,'error');} };

  const uploadForm = <form className="content-upload-form" onSubmit={submit}>
    <div><label className="input-label">Class / Program</label><select className="input-field" required value={form.courseId} onChange={(event)=>changeUploadCourse(event.target.value)}><option value="">Select assigned class</option>{courses.map((course)=><option key={course.id} value={course.id}>{course.name}</option>)}</select></div>
    <div><label className="input-label">Subject</label><select className="input-field" required disabled={!form.courseId} value={form.subject} onChange={(event)=>setForm({...form,subject:event.target.value})}><option value="">Select subject</option>{(uploadCourse?.subjects||[]).map((subject)=><option key={subject}>{subject}</option>)}</select></div>
    <div className="content-form-wide"><label className="input-label">Content Title</label><input className="input-field" required minLength="2" maxLength="160" value={form.title} onChange={(event)=>setForm({...form,title:event.target.value})} placeholder="e.g. Tajweed Rules — Unit 2"/></div>
    <div className="content-form-wide"><label className="input-label">Description</label><textarea className="input-field" rows="3" maxLength="2000" value={form.description} onChange={(event)=>setForm({...form,description:event.target.value})} placeholder="Briefly explain what this material covers"/></div>
    <div className="content-form-wide"><label className="input-label">PDF or Word Document</label><label className="content-file-picker"><UploadCloud size={21}/><div><strong>{form.file?form.file.name:'Choose a document'}</strong><span>PDF, DOC, or DOCX · maximum 10 MB</span></div><input type="file" required accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={(event)=>setForm({...form,file:event.target.files[0]||null})}/></label></div>
    <div className="content-modal-actions"><button type="button" className="btn btn-glass" onClick={()=>{setUploadOpen(false);setForm(emptyForm);}}>Cancel</button><button className="btn btn-primary" disabled={saving||!form.file||!form.subject}><UploadCloud size={17}/>{saving?'Uploading…':'Publish Content'}</button></div>
  </form>;

  return <div className={`academic-page${teacherView?' teacher-workspace content-management-page':''}`}>
    {teacherView ? <TeacherPageHeader icon={BookOpen} eyebrow="LEARNING RESOURCES" title="Course Content" description="Organize and publish learning material for your assigned classes."><button className="btn btn-primary" onClick={()=>setUploadOpen(true)}><Plus size={17}/> Upload Content</button></TeacherPageHeader> : <header className="academic-hero"><div className="academic-hero-icon"><BookOpen size={27}/></div><div><span>MY ACADEMICS</span><h1>Course Contents</h1><p>Access lecture notes and learning material for your subjects.</p></div><div className="academic-hero-summary"><small>Current class</small><strong>{courses[0]?.name||'Not assigned'}</strong><span>{courseContents.length} learning files</span></div></header>}

    {!teacherView && canUpload && <section className="academic-upload-panel">{uploadForm}</section>}
    <section className="academic-content-shell content-library">
      <div className="content-library-toolbar">
        {role!=='student'&&<div><label className="input-label">Class / Program</label><select className="input-field" value={filterCourse} onChange={(event)=>{setFilterCourse(event.target.value);setFilterSubject('');}}><option value="">Select class</option>{courses.map((course)=><option key={course.id} value={course.id}>{course.name}</option>)}</select></div>}
        <div><label className="input-label">Subject</label><select className="input-field" value={filterSubject} onChange={(event)=>setFilterSubject(event.target.value)} disabled={!filterCourse}><option value="">Select subject</option>{filterSubjects.map((subject)=><option key={subject}>{subject}</option>)}</select></div>
        <div><label className="input-label">Search Material</label><div className="content-search"><Search size={17}/><input className="input-field" value={search} onChange={(event)=>setSearch(event.target.value)} placeholder="Title, file, or description"/></div></div>
      </div>
      <div className="content-library-heading"><div><span><BookOpen size={19}/></span><div><h2>{filterSubject||'Learning Material'}</h2><p>{selectedCourse?.name||'Select a class and subject'}</p></div></div><b>{visible.length} file{visible.length===1?'':'s'}</b></div>
      <div className="academic-table-wrap"><table className="academic-table academic-content-table"><thead><tr><th>#</th><th>Material</th><th>Description</th><th>Uploaded</th><th>File</th>{canUpload&&<th>Action</th>}</tr></thead><tbody>{visible.map((item,index)=><tr key={item.id}><td><span className="academic-number">{index+1}</span></td><td><strong>{item.title}</strong><small className="content-file-name">{item.fileName}</small></td><td>{item.description||'Learning material for this subject.'}</td><td><span className="academic-date">{item.date}</span></td><td><button className="academic-download" onClick={()=>download(item)}><Download size={16}/> Download</button></td>{canUpload&&<td><button className="fee-icon-button" aria-label={`Delete ${item.title}`} onClick={()=>remove(item)}><Trash2 size={16}/></button></td>}</tr>)}{!visible.length&&<tr><td colSpan={canUpload?6:5}><div className="teacher-empty-state"><BookOpen size={34}/><strong>No content found</strong><p>Select another subject or upload new material.</p></div></td></tr>}</tbody></table></div>
    </section>

    {teacherView&&uploadOpen&&<div className="fee-modal-overlay" onMouseDown={(event)=>event.target===event.currentTarget&&setUploadOpen(false)}><section className="content-upload-modal"><header><div><small>LEARNING RESOURCES</small><h2>Upload Course Content</h2><p>Publish one document to the selected class and subject.</p></div><button className="fee-icon-button" onClick={()=>setUploadOpen(false)}><X size={21}/></button></header>{uploadForm}</section></div>}
  </div>;
}
