import React from 'react';
import { BookOpen, NotebookPen } from 'lucide-react';
import { useData } from '../../contexts/DataContext';

export default function StudentNotes() {
  const { notes } = useData();
  return (
    <div>
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '1.5rem', marginBottom: '0.25rem' }}>Teacher Notes</h1>
        <p style={{ color: 'var(--text-muted)' }}>Your personal lesson notes, revision guidance, and teacher feedback.</p>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1rem' }}>
        {notes.map((item) => (
          <div key={item.id} className="glass-card" style={{ borderTop: '3px solid var(--accent)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
              <NotebookPen size={20} color="var(--accent)" />
              <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>{item.date}</span>
            </div>
            <h3 style={{ marginBottom: '0.5rem' }}>{item.title}</h3>
            <p style={{ color: 'var(--text-muted)', lineHeight: 1.6 }}>{item.note}</p>
            <div style={{ marginTop: '1rem', fontSize: '0.8rem', color: 'var(--primary)' }}>From {item.teacherName}</div>
          </div>
        ))}
        {notes.length === 0 && <div className="glass-card" style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}><BookOpen size={36} style={{ opacity: 0.4, marginBottom: '0.75rem' }} /><p>No teacher notes yet.</p></div>}
      </div>
    </div>
  );
}
