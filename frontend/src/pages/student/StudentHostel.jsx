import React from 'react';
import { BedDouble, Building2, CalendarDays, MapPin, Users } from 'lucide-react';
import { useData } from '../../contexts/DataContext';
import { useAuth } from '../../contexts/AuthContext';
import './studentServices.css';

export default function StudentHostel() {
  const { rooms = [], students = [] } = useData();
  const { user } = useAuth();
  const student = students.find((item) => item.userId === user?.uid || item.email?.toLowerCase() === user?.email?.toLowerCase());
  const room = rooms.find((item) => item.occupants?.some((occupant) => occupant.id === student?.id)) || rooms[0];

  return <div className="student-service-page">
    <PageHeader eyebrow="STUDENT SERVICES" title="Hostel Information" description="View your current room allocation and registered roommates."/>
    {room ? <>
      <section className="service-hero-card"><span><BedDouble size={27}/></span><div><small>Allocated Room</small><h2>Room {room.no}</h2><p>Your active hostel accommodation record</p></div><b className="service-status success">{room.status}</b></section>
      <section className="service-stat-grid"><InfoCard icon={Building2} label="Floor" value={room.floor}/><InfoCard icon={Users} label="Occupancy" value={`${room.occupied} of ${room.capacity}`}/><InfoCard icon={MapPin} label="Location" value={`Room ${room.no}, ${room.floor}`}/><InfoCard icon={CalendarDays} label="Allocation" value="Currently active"/></section>
      <section className="service-panel"><div className="service-panel-title"><div><h2>Room Members</h2><p>Students currently assigned to this room</p></div><span>{room.occupants?.length || 0} residents</span></div><div className="service-person-grid">{room.occupants?.map((occupant) => <article key={occupant.id}><span>{occupant.name?.split(' ').map((word) => word[0]).slice(0,2).join('')}</span><div><strong>{occupant.name}</strong><small>{occupant.id}{occupant.id === student?.id ? ' · You' : ''}</small></div></article>)}</div></section>
    </> : <Empty title="No hostel allocation" text="You are currently registered as a day scholar. If you requested accommodation, contact the administration office."/>}
  </div>;
}

function PageHeader({ eyebrow, title, description }) { return <header className="service-page-header"><span>{eyebrow}</span><h1>{title}</h1><p>{description}</p></header>; }
function InfoCard({ icon: Icon, label, value }) { return <article><span><Icon size={20}/></span><div><small>{label}</small><strong>{value}</strong></div></article>; }
function Empty({ title, text }) { return <section className="service-empty"><BedDouble size={32}/><h2>{title}</h2><p>{text}</p></section>; }
