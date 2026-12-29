import React, { useState } from 'react';
import StatsCard from '../../components/charts/StatsCard';
import { AlertCircle, BookOpen, CheckCircle2, FileText, ListChecks, Percent, UserCheck, XCircle } from 'lucide-react';
import { useData } from '../../contexts/DataContext';
import { useAuth } from '../../contexts/AuthContext';
import { attendanceCourses, filterAttendanceSessions, summarizeAttendance } from '../../utils/attendance';

export default function ParentDashboard() {
  const { students, results, announcements, fees, attendance, courseProgress } = useData();
  const { user } = useAuth();
  const [selectedChild, setSelectedChild] = useState('all');
  const [selectedCourse, setSelectedCourse] = useState('all');
  
  // Link students to parent by parentId (primary) or guardian name (fallback mock linkage)
  const myStudents = students ? students.filter(s => 
    s.parentId === user?.uid || 
    s.guardian?.toLowerCase() === user?.name?.toLowerCase()
  ) : [];
  const myStudentNames = myStudents.map(s => s.name);
  const myStudentIds = myStudents.map(s => s.id);
  
  const myResults = results ? results.filter(r => myStudentIds.includes(r.studentId) || myStudentNames.includes(r.student)) : [];
  
  const latestResult = myResults.length > 0 ? myResults[myResults.length - 1].grade : '--';

  const myAttendance = attendance ? attendance.filter(a => a.records && a.records.some(r => myStudentIds.includes(r.id))) : [];
  const selectedStudentIds = selectedChild === 'all' ? myStudentIds : [selectedChild];
  const selectedAttendance = myAttendance.filter((session) => session.records?.some((record) => selectedStudentIds.includes(record.id)));
  const courseOptions = attendanceCourses(selectedAttendance);
  const attendanceSummary = summarizeAttendance(selectedAttendance, { course: selectedCourse, studentIds: selectedStudentIds });
  const filteredAttendance = filterAttendanceSessions(selectedAttendance, { course: selectedCourse });

  const currentMonth = new Date().toLocaleString('default', { month: 'long' });
  const currentYear = new Date().getFullYear();
  
  const unpaidStudents = myStudents.filter(s => {
    return !(fees && fees.some(f => f.studentId === s.id && f.month === currentMonth && f.year === currentYear));
  });
  
  const feeStatus = myStudents.length === 0 ? '--' : (unpaidStudents.length === 0 ? 'Cleared' : `${unpaidStudents.length} Pending`);
  const feeStatusColor = unpaidStudents.length === 0 ? 'var(--success)' : 'var(--danger)';
  const childLabel = myStudents.length === 0 ? 'Not Linked' : myStudents.map((student) => student.name).join(', ');

  const childProgress = myStudents.map((student) => {
    const studentResults = results.filter((result) => result.studentId === student.id || result.student === student.name);
    const averageMarks = studentResults.length
      ? Math.round(studentResults.reduce((sum, result) => sum + Number(result.marks || 0), 0) / studentResults.length)
      : 0;
    let childPresent = 0;
    let childTotal = 0;
    attendance.forEach((session) => {
      const record = session.records?.find((item) => item.id === student.id);
      if (record) {
        childTotal += 1;
        if (record.status === 'present') childPresent += 1;
      }
    });
    const childAttendance = childTotal ? Math.round((childPresent / childTotal) * 100) : 0;
    const enrolledProgress = courseProgress.filter((item) => item.studentId === student.id);
    const recordedCourseProgress = enrolledProgress.length ? Math.round(enrolledProgress.reduce((sum,item)=>sum+Number(item.progress||0),0)/enrolledProgress.length) : null;
    const legacyProgress = studentResults.length && childTotal
      ? Math.round((averageMarks * 0.7) + (childAttendance * 0.3))
      : studentResults.length ? averageMarks : childAttendance;
    return { ...student, averageMarks, childAttendance, learningProgress: recordedCourseProgress ?? legacyProgress, enrolledCourses: enrolledProgress.length, presentDays: childPresent, absentDays: childTotal - childPresent, totalDays: childTotal, subjectsStudied: new Set(studentResults.map((result) => result.subject)).size };
  });

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'end', gap: '1rem', flexWrap: 'wrap', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', marginBottom: '0.25rem' }}>Welcome, {user?.name || 'Parent'}</h1>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <div style={{ minWidth: '220px' }}><label className="input-label" htmlFor="parent-child-filter">Student</label><select id="parent-child-filter" className="input-field" style={{ margin: 0 }} value={selectedChild} onChange={(event) => { setSelectedChild(event.target.value); setSelectedCourse('all'); }}><option value="all">All linked children</option>{myStudents.map((student) => <option key={student.id} value={student.id}>{student.name}</option>)}</select></div>
          <div style={{ minWidth: '220px' }}><label className="input-label" htmlFor="parent-course-filter">Attendance course</label><select id="parent-course-filter" className="input-field" style={{ margin: 0 }} value={selectedCourse} onChange={(event) => setSelectedCourse(event.target.value)}><option value="all">All courses</option>{courseOptions.map((course) => <option key={course} value={course}>{course}</option>)}</select></div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
        <StatsCard title={myStudents.length === 1 ? 'Your Child' : 'Your Children'} value={childLabel} icon={<UserCheck size={20} />} color="var(--success)" />
        <StatsCard title="Latest Grade" value={latestResult} icon={<BookOpen size={20} />} color="var(--accent)" />
        <StatsCard title="Fee Status" value={feeStatus} icon={<FileText size={20} />} color={feeStatusColor} />
        <StatsCard title="Notices" value={announcements ? announcements.length : 0} icon={<AlertCircle size={20} />} color="var(--warning)" />
        <StatsCard title="Attendance Percentage" value={`${attendanceSummary.percentage}%`} icon={<Percent size={20} />} color={attendanceSummary.percentage >= 75 ? 'var(--success)' : 'var(--warning)'} />
        <StatsCard title="Present Days" value={attendanceSummary.present} icon={<CheckCircle2 size={20} />} color="var(--success)" />
        <StatsCard title="Absent Days" value={attendanceSummary.absent} icon={<XCircle size={20} />} color="var(--danger)" />
        <StatsCard title="Tracked Days" value={attendanceSummary.total} icon={<ListChecks size={20} />} color="var(--info)" />
      </div>

      <div className="glass-card" style={{ marginBottom: '1.5rem' }}>
        <h3 style={{ marginBottom: '1rem' }}>Child Learning Progress</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1rem' }}>
          {childProgress.map((child) => (
            <div key={child.id} style={{ padding: '1rem', background: 'rgba(255,255,255,0.04)', borderRadius: 'var(--radius-sm)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem' }}><strong>{child.name}</strong><span style={{ color: 'var(--accent)', fontWeight: 700 }}>{child.learningProgress}%</span></div>
              <div style={{ height: '8px', background: 'rgba(255,255,255,0.1)', borderRadius: '4px', overflow: 'hidden', marginBottom: '0.75rem' }}><div style={{ width: `${child.learningProgress}%`, height: '100%', background: 'linear-gradient(90deg, var(--primary), var(--accent))' }} /></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)', fontSize: '0.8rem' }}><span>Academic average: {child.averageMarks || '--'}{child.averageMarks ? '%' : ''}</span><span>Attendance: {child.childAttendance}%</span></div>
              <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginTop: '0.4rem' }}>{child.enrolledCourses} enrolled course{child.enrolledCourses === 1 ? '' : 's'} · {child.subjectsStudied} subject{child.subjectsStudied === 1 ? '' : 's'} assessed</div>
              <div style={{ display: 'flex', gap: '0.9rem', flexWrap: 'wrap', color: 'var(--text-muted)', fontSize: '0.8rem', marginTop: '0.4rem' }}><span>{child.presentDays} present</span><span>{child.absentDays} absent</span><span>{child.totalDays} tracked</span></div>
            </div>
          ))}
          {childProgress.length === 0 && <p style={{ color: 'var(--text-muted)' }}>No child is linked to this parent account yet. Ask the administrator to link the student.</p>}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
        <div className="glass-card">
          <h3 style={{ marginBottom: '1rem', color: 'var(--text)' }}>Recent Results</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {myResults.slice(0, 5).map(result => (
              <div key={result.id} style={{ padding: '1rem', background: 'rgba(255,255,255,0.72)', borderRadius: 'var(--radius-sm)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                  <span style={{ fontWeight: '500' }}>{result.subject} ({result.student})</span>
                  <span style={{ color: 'var(--accent)', fontWeight: 'bold' }}>{result.marks}% ({result.grade})</span>
                </div>
              </div>
            ))}
            {myResults.length === 0 && <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>No results found for your children.</p>}
          </div>
        </div>

        <div className="glass-card">
          <h3 style={{ marginBottom: '1rem', color: 'var(--text)' }}>Madrassah Announcements</h3>
          <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {announcements.map(ann => (
              <li key={ann.id} style={{ paddingBottom: '1rem', borderBottom: '1px solid var(--border-glass)' }}>
                <p style={{ fontSize: '0.875rem', fontWeight: 600 }}>{ann.title || 'Notification'}</p>
                <p style={{ fontSize: '0.825rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>{ann.text}</p>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Posted by {ann.author} on {ann.date}</span>
              </li>
            ))}
            {announcements.length === 0 && <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>No announcements.</p>}
          </ul>
        </div>

        <div className="glass-card">
          <h3 style={{ marginBottom: '1rem', color: 'var(--text)' }}>Attendance Overview</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem', background: 'rgba(255,255,255,0.72)', borderRadius: 'var(--radius-sm)' }}>
              <span style={{ fontWeight: '500' }}>Overall Attendance</span>
              <span className={`badge ${attendanceSummary.percentage >= 75 ? 'badge-success' : 'badge-warning'}`}>
                {attendanceSummary.percentage}%
              </span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem' }}><div style={{ padding: '0.85rem', borderRadius: 'var(--radius-sm)', textAlign: 'center', background: 'rgba(76,175,125,0.1)' }}><strong style={{ display: 'block', fontSize: '1.35rem', color: 'var(--success)' }}>{attendanceSummary.present}</strong><span style={{ color: 'var(--text-muted)' }}>Present</span></div><div style={{ padding: '0.85rem', borderRadius: 'var(--radius-sm)', textAlign: 'center', background: 'rgba(224,82,82,0.1)' }}><strong style={{ display: 'block', fontSize: '1.35rem', color: 'var(--danger)' }}>{attendanceSummary.absent}</strong><span style={{ color: 'var(--text-muted)' }}>Absent</span></div><div style={{ padding: '0.85rem', borderRadius: 'var(--radius-sm)', textAlign: 'center', background: 'rgba(59,130,246,0.1)' }}><strong style={{ display: 'block', fontSize: '1.35rem', color: 'var(--info)' }}>{attendanceSummary.total}</strong><span style={{ color: 'var(--text-muted)' }}>Total</span></div></div>
            
            <h4 style={{ fontSize: '0.875rem', color: 'var(--text-muted)', marginTop: '0.5rem', marginBottom: '0.5rem' }}>Recent Records</h4>
            {filteredAttendance.slice(0, 6).map(a => {
              // Find the first matching student record for this display (simplified)
              const record = a.records.find(r => selectedStudentIds.includes(r.id));
              return (
                <div key={a.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.75rem', borderBottom: '1px solid var(--border-glass)' }}>
                  <span>{a.date} ({record?.name})</span>
                  <span style={{ color: record?.status === 'present' ? 'var(--success)' : 'var(--danger)', textTransform: 'capitalize' }}>
                    {record?.status}
                  </span>
                </div>
              );
            })}
            {filteredAttendance.length === 0 && <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>No attendance records found for this selection.</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
