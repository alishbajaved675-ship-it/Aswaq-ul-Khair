import React, { useMemo, useState } from 'react';
import { BookOpen, Clock, MapPin, Search } from 'lucide-react';
import { useData } from '../../contexts/DataContext';

const days = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];

export default function ParentTimetable() {
  const { students, timetables } = useData();
  const [studentId, setStudentId] = useState(students[0]?.id || 'all');
  const [selectedDay, setSelectedDay] = useState('Monday');
  const [search, setSearch] = useState('');
  const normalized = search.trim().toLowerCase();
  const visible = useMemo(() => timetables.filter(entry =>
    (studentId === 'all' || entry.students?.some(student => student.id === studentId)) &&
    entry.day === selectedDay &&
    [entry.subject,entry.courseName,entry.teacher,entry.room,entry.time].some(value => String(value || '').toLowerCase().includes(normalized))
  ).sort((a,b)=>a.time.localeCompare(b.time)), [timetables,studentId,selectedDay,normalized]);

  return <div><header style={{display:'flex',justifyContent:'space-between',alignItems:'end',gap:'1rem',marginBottom:'1.5rem',flexWrap:'wrap'}}><div><h1 style={{fontSize:'1.5rem',marginBottom:'.25rem'}}>Children’s Timetable</h1><p style={{color:'var(--text-muted)'}}>Only classes connected to the selected child’s active course enrollment are shown.</p></div><div style={{minWidth:240}}><label className="input-label">Child</label><select className="input-field" style={{margin:0}} value={studentId} onChange={e=>setStudentId(e.target.value)}>{students.length>1&&<option value="all">All linked children</option>}{students.map(student=><option key={student.id} value={student.id}>{student.name} — {student.class}</option>)}</select></div></header>
    <div className="glass-card"><div style={{display:'grid',gridTemplateColumns:'1fr minmax(220px,.4fr)',gap:'1rem',marginBottom:'1.5rem'}}><div style={{display:'flex',gap:'.45rem',overflowX:'auto',paddingBottom:'.3rem'}}>{days.map(day=><button key={day} className={`fee-tab ${selectedDay===day?'active':''}`} onClick={()=>setSelectedDay(day)}>{day}</button>)}</div><div style={{position:'relative'}}><Search size={17} style={{position:'absolute',left:'.8rem',top:'50%',transform:'translateY(-50%)',color:'var(--text-muted)'}}/><input className="input-field" style={{margin:0,width:'100%',paddingLeft:'2.3rem'}} value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search timetable"/></div></div>
      <div style={{display:'grid',gap:'1rem'}}>{visible.map(entry=><article key={entry.id} style={{display:'grid',gridTemplateColumns:'110px 1fr auto',alignItems:'center',gap:'1rem',padding:'1.1rem',border:'1px solid var(--border-glass)',borderRadius:'14px',background:'var(--surface-2)'}}><strong style={{display:'flex',alignItems:'center',gap:'.4rem',color:'var(--primary)'}}><Clock size={17}/>{entry.time}</strong><div><span style={{fontSize:'.78rem',color:'var(--primary)',fontWeight:700}}>{entry.courseName}</span><h3 style={{fontSize:'1.05rem',margin:'.2rem 0'}}>{entry.subject}</h3><span style={{color:'var(--text-muted)'}}>Teacher: {entry.teacher}</span></div><div style={{textAlign:'right'}}><span style={{display:'flex',alignItems:'center',gap:'.35rem',color:'var(--text-muted)'}}><MapPin size={15}/>{entry.room}</span><small style={{display:'block',marginTop:'.4rem',color:'var(--text-muted)'}}>{entry.students?.map(student=>student.name).join(', ')}</small></div></article>)}{!visible.length&&<div style={{textAlign:'center',padding:'3rem',color:'var(--text-muted)'}}><BookOpen size={34} style={{marginBottom:'.6rem'}}/><p>No classes are scheduled for this child on {selectedDay}.</p></div>}</div>
    </div></div>;
}
