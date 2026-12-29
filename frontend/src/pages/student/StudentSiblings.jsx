import React from 'react';
import { BookOpen, Mail, UserRound, UsersRound } from 'lucide-react';
import { useData } from '../../contexts/DataContext';
import './studentServices.css';

export default function StudentSiblings() {
  const { siblings = [] } = useData();
  return <div className="student-service-page">
    <header className="service-page-header"><span>FAMILY INFORMATION</span><h1>Sibling Information</h1><p>View brothers and sisters linked through the same registered parent account.</p></header>
    {siblings.length ? <section className="service-panel"><div className="service-panel-title"><div><h2>Registered Siblings</h2><p>Only students officially connected to the same parent are shown</p></div><span>{siblings.length} linked</span></div><div className="sibling-grid">{siblings.map((sibling) => <article key={sibling.id}><div className="sibling-avatar">{sibling.name?.split(' ').map((word) => word[0]).slice(0,2).join('')}</div><div className="sibling-name"><h3>{sibling.name}</h3><span className={`service-status ${sibling.status === 'Active' ? 'success' : 'warning'}`}>{sibling.status}</span></div><dl><div><dt><UserRound size={15}/>Roll number</dt><dd>{sibling.id}</dd></div><div><dt><BookOpen size={15}/>Course</dt><dd>{sibling.class || 'Not assigned'}</dd></div><div><dt><Mail size={15}/>Email</dt><dd>{sibling.email || 'Not available'}</dd></div></dl></article>)}</div></section> : <section className="service-empty"><UsersRound size={32}/><h2>No registered siblings</h2><p>No other student is currently linked to your parent account. This page only uses verified family relationships from the database.</p></section>}
  </div>;
}
