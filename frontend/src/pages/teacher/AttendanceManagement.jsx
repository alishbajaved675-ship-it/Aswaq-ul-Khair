import React, { useEffect, useMemo, useState } from 'react';
import { BarChart3, CalendarDays, Edit3, Save, Search, UserCheck, UserX } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useData } from '../../contexts/DataContext';
import { useToast } from '../../contexts/ToastContext';
import { todayIso } from '../../utils/validation';
import TeacherPageHeader from '../../components/teacher/TeacherPageHeader';
import './teacherPortal.css';
import './attendance.css';

const currentMonth = () => todayIso().slice(0, 7);
const editableForSevenDays = (date) => {
  const age = Math.floor((Date.now() - new Date(`${date}T00:00:00`).getTime()) / 86400000);
  return age >= 0 && age <= 7;
};

const pageCopy = {
  mark: ['Mark Attendance', 'Record attendance for today. New records cannot be created for another date.'],
  modify: ['Modify Attendance', 'Correct an existing attendance record within seven days of its original date.'],
  summary: ['Monthly Attendance Summary', 'Review course totals and daily attendance sessions for a selected month.'],
};

export default function AttendanceManagement({ mode = 'mark' }) {
  const { students, courses, attendance, saveAttendance } = useData();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [selectedClass, setSelectedClass] = useState(courses[0]?.name || '');
  const [selectedSubject, setSelectedSubject] = useState(courses[0]?.subjects?.[0] || '');
  const [selectedDate, setSelectedDate] = useState(todayIso());
  const [selectedMonth, setSelectedMonth] = useState(currentMonth());
  const [editingSession, setEditingSession] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [attendanceStatus, setAttendanceStatus] = useState({});
  const [studentSearch, setStudentSearch] = useState('');

  useEffect(() => {
    if (!courses.length) return;
    if (!courses.some((course) => course.name === selectedClass)) {
      setSelectedClass(courses[0].name);
      setSelectedSubject(courses[0].subjects?.[0] || '');
      setAttendanceStatus({});
    }
  }, [courses, selectedClass]);

  useEffect(() => {
    const assigned = courses.find((course) => course.name === selectedClass)?.subjects || [];
    if (assigned.length && !assigned.includes(selectedSubject)) setSelectedSubject(assigned[0]);
  }, [courses, selectedClass, selectedSubject]);

  const classStudents = [...new Map(students.filter((student) => student.class === selectedClass).map((student) => [student.id, student])).values()];
  const monthlySessions = useMemo(
    () => attendance.filter((session) => session.date?.startsWith(selectedMonth) && session.class === selectedClass && session.subject === selectedSubject),
    [attendance, selectedMonth, selectedClass, selectedSubject],
  );
  const monthRecords = monthlySessions.flatMap((session) => session.records || []);
  const presentCount = monthRecords.filter((record) => record.status === 'present').length;
  const absentCount = monthRecords.filter((record) => record.status === 'absent').length;
  const attendanceRate = monthRecords.length ? Math.round((presentCount / monthRecords.length) * 100) : 0;
  const normalizedSearch = studentSearch.trim().toLowerCase();
  const attendanceRecords = classStudents.map((student) => ({
    id: student.id,
    name: student.name,
    roll: student.id,
    status: attendanceStatus[student.id] || 'present',
  }));
  const visibleAttendanceRecords = attendanceRecords.filter((student) => [student.name, student.id].some((value) => String(value || '').toLowerCase().includes(normalizedSearch)));
  const startEdit = (session) => {
    setEditingSession(session);
    setSelectedClass(session.class);
    setSelectedSubject(session.subject);
    setSelectedDate(session.date);
    setAttendanceStatus(Object.fromEntries(session.records.map((record) => [record.id, record.status])));
    setStudentSearch('');
  };

  const handleSaveAttendance = async () => {
    if (!attendanceRecords.length) return showToast('No students are enrolled in this course.', 'error');
    setIsSaving(true);
    try {
      await saveAttendance({ class: selectedClass, subject: selectedSubject, date: selectedDate, records: attendanceRecords });
      showToast(editingSession ? 'Attendance updated successfully.' : 'Today’s attendance saved successfully.', 'success');
      setEditingSession(null);
      setAttendanceStatus({});
      setSelectedMonth(selectedDate.slice(0, 7));
      navigate('/teacher/attendance/summary');
    } catch (error) { showToast(error.message || 'Unable to save attendance.', 'error'); }
    finally { setIsSaving(false); }
  };

  const filters = <div className="glass-card attendance-filter-bar">
    <div><label className="input-label" htmlFor="attendance-course">Class / Program</label><select id="attendance-course" className="input-field" value={selectedClass} onChange={(event) => { const course=courses.find((item)=>item.name===event.target.value); setSelectedClass(event.target.value); setSelectedSubject(course?.subjects?.[0] || ''); }}>{courses.map((course) => <option key={course.id} value={course.name}>{course.name}</option>)}</select></div>
    <div><label className="input-label" htmlFor="attendance-subject">Subject</label><select id="attendance-subject" className="input-field" value={selectedSubject} onChange={(event)=>setSelectedSubject(event.target.value)}>{(courses.find((course)=>course.name===selectedClass)?.subjects || []).map((subject)=><option key={subject}>{subject}</option>)}</select></div>
    <div><label className="input-label" htmlFor="attendance-month">Month</label><input id="attendance-month" type="month" className="input-field" value={selectedMonth} onChange={(event) => setSelectedMonth(event.target.value)} /></div>
  </div>;

  const editor = <>
    {editingSession && <div className="attendance-edit-notice">Editing {editingSession.class} · {editingSession.subject} attendance for {editingSession.date}. The record remains locked to its original date.</div>}
    <div className="glass-card attendance-editor-bar">
      <div><label className="input-label">Class / Program</label><select className="input-field" value={selectedClass} disabled={Boolean(editingSession)} onChange={(event) => { const course=courses.find((item)=>item.name===event.target.value); setSelectedClass(event.target.value); setSelectedSubject(course?.subjects?.[0] || ''); setAttendanceStatus({}); }}>{courses.map((course) => <option key={course.id} value={course.name}>{course.name}</option>)}</select></div>
      <div><label className="input-label">Subject</label><select className="input-field" value={selectedSubject} disabled={Boolean(editingSession)} onChange={(event)=>{setSelectedSubject(event.target.value);setAttendanceStatus({});}}>{(courses.find((course)=>course.name===selectedClass)?.subjects || []).map((subject)=><option key={subject}>{subject}</option>)}</select></div>
      <div><label className="input-label">Attendance date</label><input type="date" min={editingSession ? undefined : todayIso()} max={editingSession ? undefined : todayIso()} disabled className="input-field" value={selectedDate} readOnly /></div>
      <div><label className="input-label">Find student</label><div className="attendance-search"><Search size={17} /><input className="input-field" value={studentSearch} onChange={(event) => setStudentSearch(event.target.value)} placeholder="Name or roll number" /></div></div>
      <button className="btn btn-primary" onClick={handleSaveAttendance} disabled={isSaving}><Save size={18} /> {isSaving ? 'Saving…' : editingSession ? 'Update Attendance' : 'Save Attendance'}</button>
    </div>
    <div className="glass-card attendance-table-wrap"><table className="attendance-table"><thead><tr><th>Roll No</th><th>Student Name</th><th>Status</th></tr></thead><tbody>{visibleAttendanceRecords.map((student) => <tr key={student.id}><td>{student.roll}</td><td><strong>{student.name}</strong></td><td><div className="attendance-status-actions"><button className={student.status === 'present' ? 'active present' : ''} onClick={() => setAttendanceStatus((previous) => ({ ...previous, [student.id]: 'present' }))}><UserCheck size={16} /> Present</button><button className={student.status === 'absent' ? 'active absent' : ''} onClick={() => setAttendanceStatus((previous) => ({ ...previous, [student.id]: 'absent' }))}><UserX size={16} /> Absent</button></div></td></tr>)}</tbody></table>{!visibleAttendanceRecords.length && <p className="attendance-empty">No enrolled students match this search.</p>}</div>
  </>;

  return <div className="attendance-page">
    <TeacherPageHeader icon={UserCheck} eyebrow="ATTENDANCE CENTER" title={pageCopy[mode]?.[0] || pageCopy.mark[0]} description={pageCopy[mode]?.[1] || pageCopy.mark[1]}>{mode !== 'mark' && <button className="btn btn-primary" onClick={() => navigate('/teacher/attendance/mark')}><UserCheck size={17} /> Mark today</button>}</TeacherPageHeader>

    {(mode === 'mark' || editingSession) && editor}

    {mode === 'modify' && !editingSession && <>{filters}<div className="glass-card attendance-table-wrap"><table className="attendance-table"><thead><tr><th>Date</th><th>Class</th><th>Subject</th><th>Present</th><th>Absent</th><th className="align-right">Action</th></tr></thead><tbody>{monthlySessions.map((session) => { const present=session.records.filter((record)=>record.status==='present').length; const absent=session.records.filter((record)=>record.status==='absent').length; const editable=editableForSevenDays(session.date); return <tr key={session.id}><td>{session.date}</td><td>{session.class}</td><td>{session.subject}</td><td className="text-success">{present}</td><td className="text-danger">{absent}</td><td className="align-right">{editable ? <button className="btn btn-glass" onClick={() => startEdit(session)}><Edit3 size={15} /> Modify</button> : <span className="attendance-locked">Locked after 7 days</span>}</td></tr>; })}</tbody></table>{!monthlySessions.length && <p className="attendance-empty">No attendance records were found for this month.</p>}</div></>}

    {mode === 'summary' && <>{filters}<section className="attendance-summary-grid">{[['Monthly rate', `${attendanceRate}%`], ['Present marks', presentCount], ['Absent marks', absentCount], ['Sessions', monthlySessions.length]].map(([label,value]) => <div className="glass-card" key={label}><span>{label}</span><strong>{value}</strong></div>)}</section><div className="glass-card attendance-table-wrap"><div className="attendance-table-title"><BarChart3 size={19} /><div><h2>Daily records</h2><p><CalendarDays size={14} /> {selectedMonth}</p></div></div><table className="attendance-table"><thead><tr><th>Date</th><th>Class</th><th>Subject</th><th>Present</th><th>Absent</th><th>Total students</th></tr></thead><tbody>{monthlySessions.map((session) => { const present=session.records.filter((record)=>record.status==='present').length; const absent=session.records.filter((record)=>record.status==='absent').length; return <tr key={session.id}><td>{session.date}</td><td>{session.class}</td><td>{session.subject}</td><td className="text-success">{present}</td><td className="text-danger">{absent}</td><td>{session.records.length}</td></tr>; })}</tbody></table>{!monthlySessions.length && <p className="attendance-empty">No attendance was recorded for this month.</p>}</div></>}
  </div>;
}
