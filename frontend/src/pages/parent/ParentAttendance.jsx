import React, { useState } from 'react';
import { UserCheck, Calendar } from 'lucide-react';
import { useData } from '../../contexts/DataContext';
import { useAuth } from '../../contexts/AuthContext';

export default function ParentAttendance() {
  const { students, attendance } = useData();
  const { user } = useAuth();
  const [selectedStudent, setSelectedStudent] = useState(null);

  const myStudents = students ? students.filter(s => s.parentId === user?.uid) : [];

  const getStudentAttendance = (studentId) => {
    if (!attendance) return [];
    return attendance
      .filter(a => a.records && a.records.some(r => r.id === studentId))
      .map(a => ({ ...a, record: a.records.find(r => r.id === studentId) }))
      .sort((a, b) => b.date?.localeCompare(a.date));
  };

  const active = selectedStudent || (myStudents[0]?.id);
  const activeRecords = active ? getStudentAttendance(active) : [];
  const presentCount = activeRecords.filter(a => a.record?.status === 'present').length;
  const absentCount = activeRecords.filter(a => a.record?.status === 'absent').length;
  const attendancePct = activeRecords.length > 0
    ? Math.round((presentCount / activeRecords.length) * 100)
    : 0;

  const statusStyle = (status) => {
    if (status === 'present') return { color: 'var(--success)' };
    if (status === 'absent') return { color: 'var(--danger)' };
    return { color: 'var(--text-muted)' };
  };

  return (
    <div>
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '1.5rem', marginBottom: '0.25rem' }}>Attendance Overview</h1>
        <p style={{ color: 'var(--text-muted)' }}>Track daily attendance for your children.</p>
      </div>

      {myStudents.length === 0 ? (
        <div className="glass-card" style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
          <UserCheck size={40} style={{ opacity: 0.3, marginBottom: '1rem' }} />
          <p>No children linked to your account. Ask the Admin to link your account to your child's profile.</p>
        </div>
      ) : (
        <>
          {/* Child selector tabs */}
          {myStudents.length > 1 && (
            <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem' }}>
              {myStudents.map(s => (
                <button key={s.id}
                  onClick={() => setSelectedStudent(s.id)}
                  style={{
                    padding: '0.6rem 1.25rem',
                    borderRadius: 'var(--radius-full)',
                    border: 'none',
                    background: (selectedStudent || myStudents[0]?.id) === s.id ? 'var(--primary)' : 'rgba(255,255,255,0.07)',
                    color: 'white', cursor: 'pointer', fontWeight: '500', transition: 'all 0.2s'
                  }}>
                  {s.name}
                </button>
              ))}
            </div>
          )}

          {/* Summary cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
            {[
              { label: 'Overall %', value: `${attendancePct}%`, color: attendancePct >= 75 ? 'var(--success)' : 'var(--danger)' },
              { label: 'Present', value: presentCount, color: 'var(--success)' },
              { label: 'Absent', value: absentCount, color: 'var(--danger)' },
            ].map(item => (
              <div key={item.label} className="glass-card" style={{ textAlign: 'center', padding: '1.25rem' }}>
                <div style={{ fontSize: '1.75rem', fontWeight: 'bold', color: item.color }}>{item.value}</div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{item.label}</div>
              </div>
            ))}
          </div>

          {/* Attendance Log Table */}
          <div className="glass-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}>
              <Calendar size={18} color="var(--primary)" />
              <h3>Attendance Log</h3>
            </div>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-glass)' }}>
                  <th style={{ padding: '0.75rem 1rem', color: 'var(--text-muted)', fontWeight: '500' }}>Date</th>
                  <th style={{ padding: '0.75rem 1rem', color: 'var(--text-muted)', fontWeight: '500' }}>Class</th><th style={{ padding: '0.75rem 1rem', color: 'var(--text-muted)', fontWeight: '500' }}>Subject</th>
                  <th style={{ padding: '0.75rem 1rem', color: 'var(--text-muted)', fontWeight: '500' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {activeRecords.slice(0, 30).map(a => (
                  <tr key={a.id} style={{ borderBottom: '1px solid var(--border-glass)' }}>
                    <td style={{ padding: '0.75rem 1rem' }}>{a.date}</td>
                    <td style={{ padding: '0.75rem 1rem', color: 'var(--text-muted)' }}>{a.class}</td>
                    <td style={{ padding: '0.75rem 1rem' }}>{a.subject}</td>
                    <td style={{ padding: '0.75rem 1rem' }}>
                      <span style={{ ...statusStyle(a.record?.status), textTransform: 'capitalize', fontWeight: '600' }}>
                        {a.record?.status || '—'}
                      </span>
                    </td>
                  </tr>
                ))}
                {activeRecords.length === 0 && (
                  <tr><td colSpan="4" style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                    No attendance records available yet.
                  </td></tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
