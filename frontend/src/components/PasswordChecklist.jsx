import React from 'react';
import { CheckCircle2, Circle } from 'lucide-react';
import { passwordChecks } from '../utils/validation';

export default function PasswordChecklist({ password }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', gap: '0.35rem', marginTop: '0.65rem' }}>
      {passwordChecks(password).map((check) => (
        <span key={check.label} style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.72rem', color: check.valid ? 'var(--success)' : 'var(--text-muted)' }}>
          {check.valid ? <CheckCircle2 size={14} /> : <Circle size={14} />}{check.label}
        </span>
      ))}
    </div>
  );
}
