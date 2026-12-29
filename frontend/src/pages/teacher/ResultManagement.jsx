import React, { useMemo, useState } from 'react';
import { Award, CheckCircle2, Edit3, GraduationCap, Search, Trash2, X } from 'lucide-react';
import { useData } from '../../contexts/DataContext';
import { useToast } from '../../contexts/ToastContext';
import TeacherPageHeader from '../../components/teacher/TeacherPageHeader';
import './teacherPortal.css';

const assessmentTypes = ['Assignment', 'Quiz', 'Midterm Exam', 'Final Exam'];
const emptySetup = { courseId:'', subject:'', assessmentType:'Assignment', assessmentTitle:'', totalMarks:'', status:'Published' };
const gradeFor = (percentage) => percentage >= 90 ? 'A+' : percentage >= 80 ? 'A' : percentage >= 70 ? 'B' : percentage >= 60 ? 'C' : 'F';

export default function ResultManagement({ mode = 'add' }) {
  const { results = [], students = [], courses = [], addResultsBulk, updateResult, deleteResult } = useData();
  const { showToast } = useToast();
  const [setup, setSetup] = useState(emptySetup);
  const [studentMarks, setStudentMarks] = useState({});
  const [filters, setFilters] = useState({ courseId:'', subject:'', assessmentType:'', search:'' });
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const selectedCourse = courses.find((course) => course.id === setup.courseId);
  const selectedFilterCourse = courses.find((course) => course.id === filters.courseId);
  const classStudents = useMemo(() => {
    const className = selectedCourse?.name;
    return [...new Map(students.filter((student) => student.class === className).map((student) => [student.id, student])).values()];
  }, [students, selectedCourse]);
  const studentsReady = Boolean(setup.courseId && setup.subject);
  const marksReady = studentsReady && Number(setup.totalMarks) > 0;
  const visibleResults = useMemo(() => {
    const term = filters.search.trim().toLowerCase();
    return results.filter((result) => (!filters.courseId || result.courseId === filters.courseId) && (!filters.subject || result.subject === filters.subject) && (!filters.assessmentType || result.assessmentType === filters.assessmentType) && [result.student,result.studentId,result.subject,result.assessmentType,result.assessmentTitle,result.grade].some((value) => String(value || '').toLowerCase().includes(term)));
  }, [results, filters]);

  const chooseCourse = (courseId) => { const course=courses.find((item)=>item.id===courseId); setSetup((current)=>({...current,courseId,subject:course?.subjects?.[0]||''})); setStudentMarks({}); };
  const changeMark = (studentId, value) => { const max=Number(setup.totalMarks||0); if(value!==''&&(Number(value)<0||Number(value)>max)) return; setStudentMarks((current)=>({...current,[studentId]:value})); };
  const publish = async (event) => {
    event.preventDefault();
    if(!marksReady) return showToast('Enter total marks before adding student marks.','error');
    const rows=classStudents.filter((student)=>studentMarks[student.id]!==''&&studentMarks[student.id]!==undefined).map((student)=>({studentId:student.id,obtainedMarks:Number(studentMarks[student.id])}));
    if(!rows.length) return showToast('Enter marks for at least one student.','error');
    setSaving(true); try { const result=await addResultsBulk({...setup,totalMarks:Number(setup.totalMarks),results:rows}); showToast(result.message,'success'); setStudentMarks({}); } catch(error){showToast(error.message,'error');} finally{setSaving(false);}
  };
  const saveEdit = async (event) => { event.preventDefault(); setSaving(true); try { await updateResult(editing.id,{obtainedMarks:Number(editing.obtainedMarks),totalMarks:Number(editing.totalMarks),status:editing.status}); showToast('Result updated.','success'); setEditing(null); } catch(error){showToast(error.message,'error');} finally{setSaving(false);} };
  const remove = async (result) => { if(!window.confirm(`Delete ${result.student}'s ${result.assessmentType} result?`)) return; try{await deleteResult(result.id);showToast('Result deleted.','success');}catch(error){showToast(error.message,'error');} };

  return <div className="teacher-workspace result-workspace">
    <TeacherPageHeader icon={GraduationCap} eyebrow="ACADEMIC ASSESSMENT" title={mode==='add'?'Upload Class Results':'View Results'} description={mode==='add'?'Choose the class, subject, assessment, and total marks before entering marks for each student.':'Filter results by class, subject, assessment, or student.'}/>
    {mode==='add'?<form onSubmit={publish} className="result-entry-layout">
      <section className="glass-card teacher-surface result-setup-card"><div className="teacher-section-head"><div><span><GraduationCap size={18}/></span><div><h2>Assessment Setup</h2><p>These details apply to the student list below.</p></div></div></div><div className="result-setup-grid">
        <div><label className="input-label">Class / Program</label><select className="input-field" required value={setup.courseId} onChange={(event)=>chooseCourse(event.target.value)}><option value="">Select assigned class</option>{courses.map((course)=><option key={course.id} value={course.id}>{course.name}</option>)}</select></div>
        <div><label className="input-label">Subject</label><select className="input-field" required disabled={!selectedCourse} value={setup.subject} onChange={(event)=>{setSetup({...setup,subject:event.target.value});setStudentMarks({});}}><option value="">Select subject</option>{(selectedCourse?.subjects||[]).map((subject)=><option key={subject}>{subject}</option>)}</select></div>
        <div><label className="input-label">Assessment Type</label><select className="input-field" value={setup.assessmentType} onChange={(event)=>setSetup({...setup,assessmentType:event.target.value})}>{assessmentTypes.map((type)=><option key={type}>{type}</option>)}</select></div>
        <div><label className="input-label">Total Marks</label><input className="input-field" type="number" min="1" max="1000" required value={setup.totalMarks} onChange={(event)=>{setSetup({...setup,totalMarks:event.target.value});setStudentMarks({});}} placeholder="e.g. 20"/></div>
        <div><label className="input-label">Assessment Title <small>(optional)</small></label><input className="input-field" maxLength="160" value={setup.assessmentTitle} onChange={(event)=>setSetup({...setup,assessmentTitle:event.target.value})} placeholder="e.g. Quiz 1"/></div>
        <div><label className="input-label">Status</label><select className="input-field" value={setup.status} onChange={(event)=>setSetup({...setup,status:event.target.value})}><option>Published</option><option>Draft</option></select></div>
      </div></section>
      <section className="glass-card teacher-surface result-student-card"><div className="teacher-section-head"><div><span><Award size={18}/></span><div><h2>Student Marks</h2><p>{studentsReady?`${classStudents.length} enrolled students${marksReady?` · Marks out of ${setup.totalMarks}`:' · Enter total marks to enable mark entry'}`:'Select the class and subject to load students.'}</p></div></div>{studentsReady&&<b className="result-count">{Object.values(studentMarks).filter((value)=>value!=='').length} entered</b>}</div>
        {!studentsReady?<div className="teacher-empty-state"><GraduationCap size={38}/><strong>Select class and subject</strong><p>The relevant students will appear automatically.</p></div>:<div className="teacher-table-wrap"><table className="teacher-table result-entry-table"><thead><tr><th>Roll No.</th><th>Student Name</th><th>Obtained Marks</th><th>Percentage</th><th>Grade</th></tr></thead><tbody>{classStudents.map((student)=>{const entered=studentMarks[student.id];const percentage=!marksReady||entered===''||entered===undefined?null:Math.round((Number(entered)/Number(setup.totalMarks))*100);return <tr key={student.id}><td>{student.id}</td><td><strong>{student.name}</strong></td><td><div className="result-mark-input"><input type="number" min="0" max={setup.totalMarks||undefined} step="0.01" disabled={!marksReady} value={entered??''} onChange={(event)=>changeMark(student.id,event.target.value)} placeholder={marksReady?'Marks':'Set total'}/><span>/ {setup.totalMarks||'—'}</span></div></td><td>{percentage===null?'—':`${percentage}%`}</td><td><span className={percentage!==null&&percentage<60?'text-danger':'text-success'}>{percentage===null?'—':gradeFor(percentage)}</span></td></tr>;})}</tbody></table>{!classStudents.length&&<div className="teacher-empty-state">No active students are enrolled in this class.</div>}</div>}
        {marksReady&&classStudents.length>0&&<div className="result-publish-bar"><p><CheckCircle2 size={17}/> Blank rows will not be saved.</p><button className="btn btn-primary" disabled={saving}>{saving?'Saving results…':'Publish Entered Marks'}</button></div>}
      </section>
    </form>:<>
      <section className="glass-card teacher-surface result-filter-card"><div><label className="input-label">Class / Program</label><select className="input-field" value={filters.courseId} onChange={(event)=>setFilters({...filters,courseId:event.target.value,subject:''})}><option value="">All assigned classes</option>{courses.map((course)=><option key={course.id} value={course.id}>{course.name}</option>)}</select></div><div><label className="input-label">Subject</label><select className="input-field" value={filters.subject} disabled={!filters.courseId} onChange={(event)=>setFilters({...filters,subject:event.target.value})}><option value="">All subjects</option>{(selectedFilterCourse?.subjects||[]).map((subject)=><option key={subject}>{subject}</option>)}</select></div><div><label className="input-label">Assessment</label><select className="input-field" value={filters.assessmentType} onChange={(event)=>setFilters({...filters,assessmentType:event.target.value})}><option value="">All assessments</option>{assessmentTypes.map((type)=><option key={type}>{type}</option>)}</select></div><div><label className="input-label">Search Student</label><div className="attendance-search"><Search size={17}/><input className="input-field" value={filters.search} onChange={(event)=>setFilters({...filters,search:event.target.value})} placeholder="Name or roll number"/></div></div></section>
      <section className="glass-card teacher-surface teacher-table-wrap"><table className="teacher-table"><thead><tr><th>Student</th><th>Class</th><th>Subject</th><th>Assessment</th><th>Marks</th><th>Percentage</th><th>Grade</th><th>Date</th><th>Action</th></tr></thead><tbody>{visibleResults.map((result)=><tr key={result.id}><td><strong>{result.student}</strong><br/><small>{result.studentId}</small></td><td>{result.className}</td><td>{result.subject}</td><td><strong>{result.assessmentType||'Assignment'}</strong>{result.assessmentTitle&&<small style={{display:'block'}}>{result.assessmentTitle}</small>}</td><td>{result.obtainedMarks}/{result.totalMarks}</td><td>{result.marks}%</td><td>{result.grade}</td><td>{result.recordedDate}</td><td><div style={{display:'flex',gap:'.4rem'}}>{result.editable&&<><button className="btn btn-glass" onClick={()=>setEditing({...result})}><Edit3 size={15}/> Update</button><button className="fee-icon-button" onClick={()=>remove(result)} title="Delete recent result"><Trash2 size={15}/></button></>}</div></td></tr>)}{!visibleResults.length&&<tr><td colSpan="9"><div className="teacher-empty-state">No results match the selected filters.</div></td></tr>}</tbody></table></section>
    </>}
    {editing&&<div className="fee-modal-overlay" onMouseDown={(event)=>event.target===event.currentTarget&&setEditing(null)}><form className="glass-card result-edit-modal" onSubmit={saveEdit}><div className="result-edit-head"><div><small>SEVEN-DAY UPDATE WINDOW</small><h2>Update Result</h2><p>{editing.student} · {editing.subject} · {editing.assessmentType}</p></div><button type="button" className="fee-icon-button" onClick={()=>setEditing(null)}><X size={20}/></button></div><div className="result-edit-grid"><div><label className="input-label">Obtained Marks</label><input className="input-field" type="number" min="0" max={editing.totalMarks} required value={editing.obtainedMarks} onChange={(event)=>setEditing({...editing,obtainedMarks:event.target.value})}/></div><div><label className="input-label">Total Marks</label><input className="input-field" type="number" min="1" max="1000" required value={editing.totalMarks} onChange={(event)=>setEditing({...editing,totalMarks:event.target.value})}/></div><div><label className="input-label">Status</label><select className="input-field" value={editing.status} onChange={(event)=>setEditing({...editing,status:event.target.value})}><option>Published</option><option>Draft</option></select></div></div><button className="btn btn-primary" disabled={saving}>{saving?'Updating…':'Update Result'}</button></form></div>}
  </div>;
}
