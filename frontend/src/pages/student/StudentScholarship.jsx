import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Award, BadgeDollarSign, CalendarDays, CheckCircle2, FileCheck2, GraduationCap, HandCoins, Landmark, Sparkles, X } from 'lucide-react';
import { useData } from '../../contexts/DataContext';
import { useToast } from '../../contexts/ToastContext';
import './studentServices.css';

const money = value => `Rs. ${Number(value || 0).toLocaleString('en-PK')}`;
const badgeClass = status => ['Approved','Awarded'].includes(status) ? 'success' : status === 'Rejected' ? 'danger' : 'warning';
const programIcon = code => code === 'NEED-BASED' ? HandCoins : code === 'SHINING-STAR' ? Sparkles : code === 'ZAKAT-EDUCATION' ? Landmark : Award;

export default function StudentScholarship() {
  const { scholarships = [], scholarshipPrograms = [], applyScholarship } = useData();
  const { showToast } = useToast();
  const [selected, setSelected] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ requestedAmount:'',guardianMonthlyIncome:'',householdSize:'',statement:'',zakatEligible:false });
  const awarded = scholarships.filter(item => ['Approved','Awarded'].includes(item.status)).reduce((sum,item)=>sum+Number(item.amount||0),0);
  const activeApplications = scholarships.filter(item => !['Rejected','Expired'].includes(item.status));

  const openApply = program => { setSelected(program); setForm({ requestedAmount:String(program.maximumSupport),guardianMonthlyIncome:'',householdSize:'',statement:'',zakatEligible:false }); };
  const close = () => { if(!saving) setSelected(null); };
  const submit = async event => {
    event.preventDefault(); setSaving(true);
    try { const result=await applyScholarship({programCode:selected.code,requestedAmount:Number(form.requestedAmount),guardianMonthlyIncome:Number(form.guardianMonthlyIncome),householdSize:Number(form.householdSize),statement:form.statement,zakatEligible:form.zakatEligible}); showToast(result.message,'success'); setSelected(null); }
    catch(error){showToast(error.message,'error');} finally{setSaving(false);}
  };

  return <div className="student-service-page scholarship-page">
    <header className="service-page-header"><span>FINANCIAL SUPPORT</span><h1>Scholarships</h1></header>
    <section className="service-stat-grid three"><Info icon={BadgeDollarSign} label="Applications" value={scholarships.length}/><Info icon={FileCheck2} label="Under Review" value={scholarships.filter(item=>['Applied','Under Review'].includes(item.status)).length}/><Info icon={Award} label="Total Awarded" value={money(awarded)}/></section>

    <section className="service-panel"><div className="service-panel-title"><div><h2>Available Scholarship Programs</h2><p>Select the support program that matches your circumstances.</p></div></div>
      <div className="scholarship-program-grid">{scholarshipPrograms.map(program=>{const Icon=programIcon(program.code);const existing=activeApplications.find(item=>item.programCode===program.code);return <article key={program.code} className="scholarship-program-card"><div className="scholarship-program-top"><span><Icon size={22}/></span><b>{program.supportType}</b></div><h3>{program.title}</h3><p>{program.description}</p><div className="scholarship-limit"><small>Maximum annual support</small><strong>{money(program.maximumSupport)}</strong></div><h4>Basic eligibility</h4><ul>{program.criteria.map(item=><li key={item}><CheckCircle2 size={15}/>{item}</li>)}</ul><button className={existing?'btn btn-glass':'btn btn-primary'} disabled={Boolean(existing)} onClick={()=>openApply(program)}>{existing?`${existing.status}`:'Apply Now'}</button></article>})}</div>
    </section>

    <section className="service-panel"><div className="service-panel-title"><div><h2>My Applications</h2><p>Application and award history for your student account.</p></div></div><div className="service-table-wrap"><table className="service-table scholarship-application-table"><thead><tr><th>Program</th><th>Type</th><th>Academic Year</th><th>Requested</th><th>Awarded</th><th>Submitted</th><th>Status</th></tr></thead><tbody>{scholarships.map(item=><tr key={item.id}><td><strong>{item.title}</strong><small>{item.provider}</small></td><td>{item.supportType||'Scholarship'}</td><td>{item.academicYear}</td><td>{money(item.requestedAmount||item.amount)}</td><td>{Number(item.amount)>0?money(item.amount):'—'}</td><td><span className="service-icon-text"><CalendarDays size={14}/>{item.submittedDate||item.awardedDate||'Recorded'}</span></td><td><b className={`service-status ${badgeClass(item.status)}`}>{item.status}</b></td></tr>)}{!scholarships.length&&<tr><td colSpan="7"><div className="service-empty embedded"><GraduationCap size={32}/><h2>No applications yet</h2><p>Choose an available scholarship program above to submit your first application.</p></div></td></tr>}</tbody></table></div></section>

    {selected && createPortal(<div className="scholarship-modal-backdrop" onMouseDown={event=>event.target===event.currentTarget&&close()}><section className="scholarship-apply-modal" role="dialog" aria-modal="true" aria-labelledby="scholarship-title"><header><div><span>{selected.supportType}</span><h2 id="scholarship-title">{selected.title}</h2></div><button type="button" onClick={close} aria-label="Close"><X size={21}/></button></header><div className="scholarship-modal-summary"><p>{selected.description}</p><div><small>Maximum support</small><strong>{money(selected.maximumSupport)}</strong></div></div><form onSubmit={submit}><div className="scholarship-form-grid"><div><label className="input-label">Requested amount (Rs.)</label><input className="input-field" type="number" min="1" max={selected.maximumSupport} required value={form.requestedAmount} onChange={event=>setForm({...form,requestedAmount:event.target.value})}/></div><div><label className="input-label">Guardian monthly income (Rs.)</label><input className="input-field" type="number" min="0" required value={form.guardianMonthlyIncome} onChange={event=>setForm({...form,guardianMonthlyIncome:event.target.value})}/></div><div><label className="input-label">Household members</label><input className="input-field" type="number" min="1" max="50" required value={form.householdSize} onChange={event=>setForm({...form,householdSize:event.target.value})}/></div><div><label className="input-label">Required documents</label><div className="scholarship-document-list">{selected.documents.map(item=><span key={item}>{item}</span>)}</div></div></div><label className="input-label">Why do you need this support?</label><textarea className="input-field" rows="5" minLength="30" maxLength="1500" required value={form.statement} onChange={event=>setForm({...form,statement:event.target.value})} placeholder="Explain your financial or academic circumstances clearly."/>{selected.code==='ZAKAT-EDUCATION'&&<label className="scholarship-declaration"><input type="checkbox" required checked={form.zakatEligible} onChange={event=>setForm({...form,zakatEligible:event.target.checked})}/><span>I confirm that I am eligible to receive Zakat and that the information provided is correct.</span></label>}<footer><button type="button" className="btn btn-glass" onClick={close}>Cancel</button><button className="btn btn-primary" disabled={saving}>{saving?'Submitting…':'Submit Application'}</button></footer></form></section></div>,document.body)}
  </div>;
}

function Info({icon:Icon,label,value}){return <article><span><Icon size={20}/></span><div><small>{label}</small><strong>{value}</strong></div></article>;}
