import React, { useState } from 'react';
import { useData } from '../../contexts/DataContext';
import { Clock, MapPin } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

export default function StudentTimetable() {
  const { timetables } = useData();
  const { role } = useAuth();
  const [selectedDay, setSelectedDay] = useState('Monday');
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const dayTimetable = timetables ? timetables.filter(t => t.day === selectedDay).sort((a, b) => a.time.localeCompare(b.time)) : [];

  return <div>
    <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'2rem' }}><div><h1 style={{ fontSize:'1.5rem', marginBottom:'.25rem' }}>{role === 'teacher' ? 'My Teaching Timetable' : 'Class Timetable'}</h1></div></div>
    <div className="glass-card">
      <div style={{ display:'flex', gap:'.5rem', marginBottom:'2rem', overflowX:'auto', paddingBottom:'.5rem' }}>{days.map(day => <button key={day} onClick={() => setSelectedDay(day)} style={{ padding:'.75rem 1.5rem', borderRadius:'var(--radius-full)', border:'none', background:selectedDay === day ? 'var(--primary)' : 'rgba(255,255,255,0.05)', color:selectedDay === day ? 'white' : 'var(--text)', cursor:'pointer', fontWeight:'500', transition:'all .2s', whiteSpace:'nowrap' }}>{day}</button>)}</div>
      <div style={{ display:'flex', flexDirection:'column', gap:'1rem' }}>{dayTimetable.map(t => <div key={t.id} style={{ display:'flex', alignItems:'center', padding:'1.5rem', background:'rgba(255,255,255,0.02)', borderRadius:'var(--radius-md)', borderLeft:'4px solid var(--primary)' }}><div style={{ flex:'0 0 150px', display:'flex', alignItems:'center', gap:'.5rem', color:'var(--accent)', fontWeight:'bold' }}><Clock size={18}/>{t.time}</div><div style={{ flex:1 }}><h3 style={{ fontSize:'1.1rem', marginBottom:'.25rem' }}>{t.subject}</h3><div style={{ display:'flex', gap:'1.5rem', color:'var(--text-muted)', fontSize:'.875rem' }}><span><strong style={{ color:'var(--primary)' }}>{t.courseName}</strong> · Teacher: {t.teacher}</span><span style={{ display:'flex', alignItems:'center', gap:'.25rem' }}><MapPin size={14}/> Room {t.room}</span></div></div></div>)}{dayTimetable.length === 0 && <div style={{ textAlign:'center', padding:'3rem', color:'var(--text-muted)' }}>No classes scheduled for {selectedDay}.</div>}</div>
    </div>
  </div>;
}
