import React, { useState } from 'react';
import { Calendar, UserCheck, UserX } from 'lucide-react';
import { useData } from '../../contexts/DataContext';
import { useAuth } from '../../contexts/AuthContext';
import StatsCard from '../../components/charts/StatsCard';
import { filterAttendanceSessions, summarizeAttendance } from '../../utils/attendance';

export default function StudentAttendance() {
  const { students, attendance, courses = [] } = useData();
  const { user } = useAuth();
  const [selectedCourse, setSelectedCourse] = useState('all');
  const student = students.find((item) => item.userId === user?.uid || item.email === user?.email);
  const myAttendance = attendance.filter((session) => session.records?.some((record) => record.id === student?.id));
  const courseOptions = [...new Set(courses.flatMap((course) => course.subjects || []))];
  const summary = summarizeAttendance(myAttendance, { course: selectedCourse, studentIds: student?.id ? [student.id] : [] });
  const records = filterAttendanceSessions(myAttendance, { course: selectedCourse })
    .map((session) => ({ ...session, record: session.records.find((record) => record.id === student?.id) }))
    .sort((a, b) => String(b.date).localeCompare(String(a.date)));

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'end', gap: '1rem', flexWrap: 'wrap', marginBottom: '2rem' }}><div><h1 style={{ fontSize: '1.5rem', marginBottom: '0.25rem' }}>My Attendance</h1><p style={{ color: 'var(--text-muted)' }}>Your class is <strong>{student?.class || 'not assigned'}</strong>. Select one of its subjects to view attendance.</p></div><div style={{ minWidth: '280px' }}><label className="input-label" htmlFor="student-attendance-course">Select subject</label><select id="student-attendance-course" className="input-field" style={{ margin: 0 }} value={selectedCourse} onChange={(event) => setSelectedCourse(event.target.value)}><option value="all">All subjects</option>{courseOptions.map((course) => <option key={course} value={course}>{course}</option>)}</select></div></div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
        <StatsCard title="Attendance Percentage" value={`${summary.percentage}%`} icon={<Calendar size={20} />} color={summary.percentage >= 75 ? 'var(--success)' : 'var(--warning)'} />
        <StatsCard title="Present Days" value={summary.present} icon={<UserCheck size={20} />} color="var(--success)" />
        <StatsCard title="Absent Days" value={summary.absent} icon={<UserX size={20} />} color="var(--danger)" />
      </div>
      <div className="glass-card" style={{ overflowX: 'auto' }}><div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}><div><h3>Attendance History</h3><p style={{ color: 'var(--text-muted)', marginTop: '0.25rem' }}>{selectedCourse === 'all' ? 'Showing all class subjects' : selectedCourse}</p></div><span className={`badge ${summary.percentage >= 75 ? 'badge-success' : 'badge-warning'}`}>{summary.percentage}% attendance</span></div><table style={{ width: '100%', borderCollapse: 'collapse' }}><thead><tr style={{ borderBottom: '1px solid var(--border-glass)' }}><th style={{ padding: '1rem', textAlign: 'left' }}>Date</th><th style={{ padding: '1rem', textAlign: 'left' }}>Class</th><th style={{ padding: '1rem', textAlign: 'left' }}>Subject</th><th style={{ padding: '1rem', textAlign: 'left' }}>Status</th></tr></thead><tbody>{records.map((item) => <tr key={item.id} style={{ borderBottom: '1px solid var(--border-glass)' }}><td style={{ padding: '1rem' }}>{item.date}</td><td style={{ padding: '1rem', color: 'var(--text-muted)' }}>{item.class}</td><td style={{ padding: '1rem' }}>{item.subject}</td><td style={{ padding: '1rem' }}><span className={`badge ${item.record.status === 'present' ? 'badge-success' : 'badge-danger'}`}>{item.record.status}</span></td></tr>)}</tbody></table>{records.length === 0 && <p style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>No attendance has been recorded for this subject yet.</p>}</div>
    </div>
  );
}
