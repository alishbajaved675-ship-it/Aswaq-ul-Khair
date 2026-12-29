import React from 'react';
import { BookOpen, Award } from 'lucide-react';
import { useData } from '../../contexts/DataContext';
import { useAuth } from '../../contexts/AuthContext';

export default function ParentResults() {
  const { students, results } = useData();
  const { user } = useAuth();

  const myStudents = students ? students.filter(s => s.parentId === user?.uid) : [];
  const myStudentIds = myStudents.map(s => s.id);
  const myStudentNames = myStudents.map(s => s.name);

  // Match results by studentId (Firestore UID) or student name (legacy)
  const myResults = results
    ? results.filter(r => myStudentIds.includes(r.studentId) || myStudentNames.includes(r.student))
    : [];

  const gradeColor = (marks) => {
    if (marks >= 90) return 'var(--accent)';
    if (marks >= 70) return 'var(--success)';
    if (marks >= 50) return 'var(--warning)';
    return 'var(--danger)';
  };

  return (
    <div>
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '1.5rem', marginBottom: '0.25rem' }}>Academic Results</h1>
        <p style={{ color: 'var(--text-muted)' }}>
          Results for your {myStudents.length} linked {myStudents.length === 1 ? 'child' : 'children'}.
        </p>
      </div>

      {myStudents.length === 0 && (
        <div className="glass-card" style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
          <BookOpen size={40} style={{ opacity: 0.3, marginBottom: '1rem' }} />
          <p>No children linked to your account yet. Please ask the Admin to link your account.</p>
        </div>
      )}

      {myStudents.map(student => {
        const studentResults = myResults.filter(
          r => r.studentId === student.id || r.student === student.name
        );
        return (
          <div key={student.id} className="glass-card" style={{ marginBottom: '1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', paddingBottom: '1rem', borderBottom: '1px solid var(--border-glass)' }}>
              <div>
                <h2 style={{ fontSize: '1.1rem', fontWeight: '600' }}>{student.name}</h2>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>{student.class}</p>
              </div>
              {studentResults.length > 0 && (
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--accent)' }}>
                    {Math.round(studentResults.reduce((s, r) => s + r.marks, 0) / studentResults.length)}%
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Average</div>
                </div>
              )}
            </div>

            {studentResults.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>No results published yet for this student.</p>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '1rem' }}>
                {studentResults.map(r => (
                  <div key={r.id} style={{ background: 'rgba(255,255,255,0.04)', borderRadius: 'var(--radius-sm)', padding: '1rem', borderLeft: `4px solid ${gradeColor(r.marks)}` }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                      <span style={{ fontWeight: '500', fontSize: '0.9rem' }}>{r.subject}</span>
                      {r.marks >= 90 && <Award size={16} color="var(--accent)" />}
                    </div>
                    <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: gradeColor(r.marks) }}>{r.grade}</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{r.marks}% marks</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
