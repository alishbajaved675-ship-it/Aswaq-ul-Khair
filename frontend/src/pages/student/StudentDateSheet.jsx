import React from 'react';
import { CalendarCheck, Clock3, MapPin } from 'lucide-react';
import { useData } from '../../contexts/DataContext';
import './studentServices.css';

const displayDate = (value) => value ? new Date(`${value}T00:00:00`).toLocaleDateString('en-PK', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' }) : '—';

export default function StudentDateSheet() {
  const { dateSheet = [] } = useData();
  return <div className="student-service-page">
    <header className="service-page-header"><span>EXAMINATIONS</span><h1>Date Sheet</h1><p>Your official examination schedule for the enrolled course.</p></header>
    {dateSheet.length ? <><section className="service-hero-card"><span><CalendarCheck size={27}/></span><div><small>Upcoming Examination</small><h2>{dateSheet[0].examName}</h2><p>{dateSheet[0].courseName}</p></div><b className="service-status">{dateSheet.length} papers</b></section>
      <section className="service-panel"><div className="service-panel-title"><div><h2>Examination Schedule</h2><p>Dates and timings published for your course</p></div></div><div className="service-table-wrap"><table className="service-table"><thead><tr><th>Date</th><th>Subject</th><th>Time</th><th>Room</th><th>Instructions</th></tr></thead><tbody>{dateSheet.map((exam) => <tr key={exam.id}><td><strong>{displayDate(exam.examDate)}</strong></td><td><strong>{exam.subject}</strong><small>{exam.examName}</small></td><td><span className="service-icon-text"><Clock3 size={15}/>{exam.startTime}</span></td><td><span className="service-icon-text"><MapPin size={15}/>{exam.room || 'To be announced'}</span></td><td>{exam.instructions || 'Follow standard examination rules.'}</td></tr>)}</tbody></table></div></section></> : <section className="service-empty"><CalendarCheck size={32}/><h2>No date sheet published</h2><p>Your examination schedule will appear here when the administration publishes it for your enrolled course.</p></section>}
  </div>;
}
