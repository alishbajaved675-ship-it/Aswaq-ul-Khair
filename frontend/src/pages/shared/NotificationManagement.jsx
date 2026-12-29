import React, { useMemo, useState } from 'react';
import { Bell, Megaphone, Plus, Search, Send, Users, X } from 'lucide-react';
import { useData } from '../../contexts/DataContext';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import TeacherPageHeader from '../../components/teacher/TeacherPageHeader';
import ViewportModal from '../../components/ViewportModal';
import '../teacher/teacherPortal.css';
import './notifications.css';

export default function NotificationManagement() {
  const { announcements = [], postAnnouncement } = useData();
  const { role } = useAuth();
  const { showToast } = useToast();
  const canPublish = ['admin','teacher'].includes(role);
  const teacherView = role === 'teacher';
  const managementView = canPublish;
  const [form,setForm] = useState({title:'',text:'',targetRole:teacherView?'student':'all'});
  const [composeOpen,setComposeOpen] = useState(false);
  const [saving,setSaving] = useState(false);
  const [search,setSearch] = useState('');
  const filtered = useMemo(() => { const term=search.trim().toLowerCase(); return announcements.filter((item)=>[item.title,item.text,item.author,item.targetRole,item.date].some((value)=>String(value||'').toLowerCase().includes(term))); }, [announcements,search]);
  const studentNotices=announcements.filter((item)=>item.targetRole==='student').length;
  const parentNotices=announcements.filter((item)=>item.targetRole==='parent').length;

  const submit = async (event) => {
    event.preventDefault(); setSaving(true);
    try { const targets=form.targetRole==='family'?['student','parent']:[form.targetRole==='all'?null:form.targetRole]; for(const targetRole of targets) await postAnnouncement({title:form.title,text:form.text,targetRole}); setForm({title:'',text:'',targetRole:teacherView?'student':'all'}); setComposeOpen(false); showToast('Notification published successfully.','success'); }
    catch(error){showToast(error.message||'Unable to publish notification.','error');} finally{setSaving(false);}
  };
  const composeForm = <form className="notice-compose-form" onSubmit={submit}><div><label className="input-label">Notification Title</label><input className="input-field" required minLength="2" maxLength="160" value={form.title} onChange={(event)=>setForm({...form,title:event.target.value})} placeholder="e.g. Parent meeting reminder"/></div><div><label className="input-label">Send To</label><select className="input-field" value={form.targetRole} onChange={(event)=>setForm({...form,targetRole:event.target.value})}>{role==='admin'&&<option value="all">Everyone</option>}<option value="student">Students</option><option value="parent">Parents</option><option value="family">Students & Parents</option>{role==='admin'&&<option value="teacher">Teachers</option>}{role==='admin'&&<option value="donor">Donors</option>}</select></div><div className="notice-form-wide"><label className="input-label">Message</label><textarea className="input-field" required rows="6" maxLength="5000" value={form.text} onChange={(event)=>setForm({...form,text:event.target.value})} placeholder="Write a clear and complete notification..."/></div><div className="notice-compose-actions"><button type="button" className="btn btn-glass" onClick={()=>setComposeOpen(false)}>Cancel</button><button className="btn btn-primary" disabled={saving}><Send size={17}/>{saving?'Publishing…':'Publish Notification'}</button></div></form>;

  return <div className={`notification-page${managementView?' teacher-workspace notice-management-page':''}`}>
    {managementView ? <TeacherPageHeader icon={Megaphone} eyebrow="COMMUNICATION CENTER" title="Notifications" description={teacherView?'Publish updates and review communication sent to students and parents.':'Publish role-based announcements and review all communication from one place.'}><button className="btn btn-primary" onClick={()=>setComposeOpen(true)}><Plus size={17}/> New Notification</button></TeacherPageHeader> : <header className="notification-hero"><span><Megaphone size={25}/></span><div><small>COMMUNICATION CENTER</small><h1>{role==='parent'?'Parent Notifications':'Notifications'}</h1><p>{role==='parent'?'Review attendance alerts, fee updates, and important madrassah information.':'Send clear role-targeted messages.'}</p></div></header>}

    {managementView&&<section className="notice-summary-grid"><div><span><Bell size={19}/></span><div><small>Total Messages</small><strong>{announcements.length}</strong></div></div><div><span><Users size={19}/></span><div><small>Student Updates</small><strong>{studentNotices}</strong></div></div><div><span><Users size={19}/></span><div><small>Parent Updates</small><strong>{parentNotices}</strong></div></div></section>}

    <section className="glass-card teacher-surface notice-history-panel">
      <div className="notice-history-toolbar"><div><span><Bell size={19}/></span><div><h2>{role==='parent'?'Your Updates':'Notification History'}</h2><p>{filtered.length} message{filtered.length===1?'':'s'} available</p></div></div><div className="notice-search"><Search size={17}/><input className="input-field" value={search} onChange={(event)=>setSearch(event.target.value)} placeholder="Search title, message, or recipient"/></div></div>
      <div className="notice-list">{filtered.map((item)=><article key={item.id}><div className="notice-list-icon"><Bell size={18}/></div><div className="notice-list-main"><div><strong>{item.title||'Notification'}</strong><span className="notice-recipient">{item.targetRole||'Everyone'}</span></div><p>{item.text}</p><small>Posted by {item.author} · {item.date}</small></div></article>)}{!filtered.length&&<div className="teacher-empty-state"><Bell size={35}/><strong>No notifications found</strong><p>Try a different search.</p></div>}</div>
    </section>

    {managementView&&composeOpen&&<ViewportModal onClose={()=>setComposeOpen(false)}><section className="notice-compose-modal"><header><div><small>COMMUNICATION CENTER</small><h2>Create Notification</h2><p>Send a clear update to the selected audience.</p></div><button type="button" className="fee-icon-button" onClick={()=>setComposeOpen(false)} aria-label="Close notification form"><X size={21}/></button></header>{composeForm}</section></ViewportModal>}
  </div>;
}
