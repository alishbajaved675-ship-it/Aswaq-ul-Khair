import React from 'react';

export default function StatsCard({ title, value, icon, trend, color = 'var(--primary)' }) {
  const iconBackground = {
    'var(--primary)': 'rgba(26, 122, 74, 0.15)',
    'var(--accent)': 'rgba(200, 146, 42, 0.15)',
    'var(--info)': 'rgba(59, 130, 246, 0.15)',
    'var(--success)': 'rgba(76, 175, 125, 0.15)',
    'var(--warning)': 'rgba(224, 160, 80, 0.15)',
    'var(--danger)': 'rgba(224, 82, 82, 0.15)',
  }[color] || 'rgba(26, 122, 74, 0.15)';
  return (
    <div className="glass-card" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h3 style={{ fontSize: '0.875rem', fontWeight: '500', color: 'var(--text-muted)' }}>{title}</h3>
        <div style={{ 
          width: '40px', height: '40px', borderRadius: '10px', 
          background: iconBackground,
          color: color,
          display: 'flex', alignItems: 'center', justifyContent: 'center'
        }}>
          {icon}
        </div>
      </div>
      
      <div>
        <div style={{ fontSize: '2rem', fontWeight: '750', color: 'var(--text)', marginBottom: '0.25rem', lineHeight: 1.15, overflowWrap: 'anywhere' }}>
          {value}
        </div>
        {trend && (
          <div style={{ fontSize: '0.75rem', color: trend > 0 ? 'var(--success)' : 'var(--danger)', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
            {trend > 0 ? '↑' : '↓'} {Math.abs(trend)}% from last month
          </div>
        )}
      </div>
    </div>
  );
}
