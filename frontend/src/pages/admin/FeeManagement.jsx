import React, { useMemo, useState } from 'react';
import { Banknote, Clock3, Eye, FileCheck2, FilePlus2, Search, ShieldCheck, TriangleAlert } from 'lucide-react';
import { useData } from '../../contexts/DataContext';
import { useToast } from '../../contexts/ToastContext';
import FeeVoucherModal, { FeeStatus, money } from '../../components/fees/FeeVoucherModal';
import AdminPaymentReviewModal from '../../components/fees/AdminPaymentReviewModal';
import { todayIso } from '../../utils/validation';
import '../fees.css';

const addDays = (days) => { const date = new Date(); date.setDate(date.getDate() + days); return date.toISOString().split('T')[0]; };
const initialForm = () => ({ scope: 'all', studentId: '', courseId: '', month: String(new Date().getMonth() + 1), year: String(new Date().getFullYear()), tuitionFee: '1500', hostelFee: '0', otherCharges: '0', discount: '0', previousBalance: '0', dueDate: addDays(10), notes: '' });

export default function FeeManagement() {
  const { students, courses, feeVouchers, createFeeVoucher, createBulkFeeVouchers, reviewFeePayment } = useData();
  const { showToast } = useToast();
  const [tab, setTab] = useState('vouchers');
  const [form, setForm] = useState(initialForm);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('All');
  const [selected, setSelected] = useState(null);
  const [reviewing, setReviewing] = useState(null);
  const [saving, setSaving] = useState(false);

  const totals = useMemo(() => ({
    collected: feeVouchers.filter(v => v.status === 'Paid').reduce((sum, v) => sum + Number(v.totalAmount), 0),
    pending: feeVouchers.filter(v => ['Unpaid', 'Overdue', 'Rejected'].includes(v.status)).reduce((sum, v) => sum + Number(v.totalAmount), 0),
    review: feeVouchers.filter(v => v.status === 'Pending Verification').length,
    overdue: feeVouchers.filter(v => v.status === 'Overdue').length,
  }), [feeVouchers]);

  const filtered = feeVouchers.filter(v => (status === 'All' || v.status === status) && `${v.studentName} ${v.studentId} ${v.voucherNo}`.toLowerCase().includes(search.toLowerCase()));
  const setField = (name, value) => setForm(previous => ({ ...previous, [name]: value }));
  const computedTotal = ['tuitionFee', 'hostelFee', 'otherCharges', 'previousBalance'].reduce((sum, key) => sum + Number(form[key] || 0), 0) - Number(form.discount || 0);

  const generate = async (event) => {
    event.preventDefault(); setSaving(true);
    try {
      const payload = { ...form, month: Number(form.month), year: Number(form.year), tuitionFee: Number(form.tuitionFee), hostelFee: Number(form.hostelFee), otherCharges: Number(form.otherCharges), discount: Number(form.discount), previousBalance: Number(form.previousBalance) };
      const result = form.scope === 'student' ? await createFeeVoucher(payload) : await createBulkFeeVouchers(payload);
      showToast(result.message || 'Fee voucher generated.', 'success'); setTab('vouchers');
    } catch (error) { showToast(error.message, 'error'); } finally { setSaving(false); }
  };

  const review = async (voucher, decision, note = '') => {
    if (decision === 'Verified' && !window.confirm(`Verify ${money(voucher.totalAmount)} for ${voucher.studentName}? This will issue a paid receipt.`)) return;
    try { const result = await reviewFeePayment(voucher.id, { decision, reviewNote: note }); showToast(result.message, 'success'); return true; }
    catch (error) { showToast(error.message, 'error'); return false; }
  };

  return <div className="fee-page">
    <header className="fee-page-header"><div><span className="fee-eyebrow">Accounts office</span><h1>Fee Vouchers & Payments</h1><p>Generate monthly vouchers, verify online payments, and issue receipts.</p></div><button className="btn btn-primary" onClick={() => setTab('generate')}><FilePlus2 size={18}/> Generate vouchers</button></header>
    <section className="fee-summary-grid">
      <div className="fee-summary-card"><span><Banknote size={21}/></span><div><small>Verified collection</small><strong>{money(totals.collected)}</strong></div></div>
      <div className="fee-summary-card"><span><Clock3 size={21}/></span><div><small>Outstanding amount</small><strong>{money(totals.pending)}</strong></div></div>
      <div className="fee-summary-card"><span><FileCheck2 size={21}/></span><div><small>Awaiting verification</small><strong>{totals.review}</strong></div></div>
      <div className="fee-summary-card"><span><TriangleAlert size={21}/></span><div><small>Overdue vouchers</small><strong>{totals.overdue}</strong></div></div>
    </section>
    <div className="fee-tabs"><button className={`fee-tab ${tab === 'vouchers' ? 'active' : ''}`} onClick={() => setTab('vouchers')}>Voucher register</button><button className={`fee-tab ${tab === 'generate' ? 'active' : ''}`} onClick={() => setTab('generate')}>Generate vouchers</button></div>

    {tab === 'generate' ? <section className="fee-generator">
      <div className="fee-generator-info"><ShieldCheck size={30}/><h2>Controlled monthly billing</h2><p>Amounts are calculated by the server and one voucher is maintained for each student and billing month.</p><ul><li>Single student, course, or all active students</li><li>Separate tuition, hostel, discount, and balance</li><li>Downloadable voucher with unique reference</li></ul></div>
      <form className="glass-card fee-generator-form" onSubmit={generate}>
        <h2 style={{fontSize:'1.2rem',marginBottom:'1rem'}}>Voucher details</h2><div className="fee-form-grid">
          <div><label className="input-label">Generate for</label><select className="input-field" value={form.scope} onChange={e => setField('scope', e.target.value)}><option value="all">All active students</option><option value="course">One course</option><option value="student">One student</option></select></div>
          {form.scope === 'course' && <div className="fee-form-span-2"><label className="input-label">Course</label><select className="input-field" required value={form.courseId} onChange={e => setField('courseId', e.target.value)}><option value="">Select course</option>{courses.map(course => <option key={course.id} value={course.id}>{course.name}</option>)}</select></div>}
          {form.scope === 'student' && <div className="fee-form-span-2"><label className="input-label">Student</label><select className="input-field" required value={form.studentId} onChange={e => setField('studentId', e.target.value)}><option value="">Select student</option>{students.map(student => <option key={student.id} value={student.id}>{student.name} — {student.id}</option>)}</select></div>}
          <div><label className="input-label">Billing month</label><select className="input-field" value={form.month} onChange={e => setField('month', e.target.value)}>{Array.from({length:12},(_,i) => <option key={i+1} value={i+1}>{new Date(2026,i).toLocaleString('default',{month:'long'})}</option>)}</select></div>
          <div><label className="input-label">Billing year</label><input className="input-field" type="number" min={new Date().getFullYear()} max="2100" required value={form.year} onChange={e => setField('year', e.target.value)}/><small className="field-help">Previous-year vouchers cannot be generated.</small></div>
          <div><label className="input-label">Due date</label><input className="input-field" type="date" min={todayIso()} required value={form.dueDate} onChange={e => setField('dueDate', e.target.value)}/></div>
          <div><label className="input-label">Tuition fee (Rs.)</label><input className="input-field" type="number" min="0" max="10000000" required value={form.tuitionFee} onChange={e => setField('tuitionFee', e.target.value)}/></div>
          <div><label className="input-label">Hostel fee (Rs.)</label><input className="input-field" type="number" min="0" max="10000000" value={form.hostelFee} onChange={e => setField('hostelFee', e.target.value)}/></div>
          <div><label className="input-label">Other charges (Rs.)</label><input className="input-field" type="number" min="0" max="10000000" value={form.otherCharges} onChange={e => setField('otherCharges', e.target.value)}/></div>
          <div><label className="input-label">Previous balance (Rs.)</label><input className="input-field" type="number" min="0" max="10000000" value={form.previousBalance} onChange={e => setField('previousBalance', e.target.value)}/></div>
          <div><label className="input-label">Discount (Rs.)</label><input className="input-field" type="number" min="0" max="10000000" value={form.discount} onChange={e => setField('discount', e.target.value)}/></div>
          <div><label className="input-label">Calculated total</label><input className="input-field" disabled value={money(Math.max(0, computedTotal))}/></div>
          <div className="fee-form-span-2"><label className="input-label">Accounts note</label><input className="input-field" maxLength="500" value={form.notes} onChange={e => setField('notes', e.target.value)} placeholder="Optional message shown on the voucher"/></div>
        </div><div className="fee-generator-actions"><button type="button" className="btn btn-glass" onClick={() => setForm(initialForm())}>Reset</button><button className="btn btn-primary" disabled={saving || computedTotal <= 0}>{saving ? 'Generating…' : 'Generate fee vouchers'}</button></div>
      </form>
    </section> : <section className="glass-card">
      <div className="fee-toolbar" style={{marginBottom:'1rem'}}><div style={{position:'relative',flex:'1'}}><Search size={18} style={{position:'absolute',left:'1rem',top:'50%',transform:'translateY(-50%)',color:'var(--text-muted)'}}/><input className="input-field" style={{width:'100%',paddingLeft:'2.6rem'}} value={search} onChange={e => setSearch(e.target.value)} placeholder="Search student, roll number, or voucher"/></div><select className="input-field" value={status} onChange={e => setStatus(e.target.value)}><option>All</option><option>Unpaid</option><option>Pending Verification</option><option>Paid</option><option>Overdue</option><option>Rejected</option></select></div>
      <div className="fee-table-wrap"><table className="fee-table"><thead><tr><th>Voucher</th><th>Student</th><th>Billing period</th><th>Due date</th><th>Amount</th><th>Status</th><th style={{textAlign:'right'}}>Actions</th></tr></thead><tbody>{filtered.map(v => <tr key={v.id}><td><strong>{v.voucherNo}</strong></td><td><strong>{v.studentName}</strong><br/><small style={{color:'var(--text-muted)'}}>{v.studentId}</small></td><td>{v.month} {v.year}</td><td>{v.dueDate}</td><td><strong>{money(v.totalAmount)}</strong></td><td><FeeStatus status={v.status}/></td><td><div className="fee-table-actions"><button className={v.status === 'Pending Verification' ? 'btn btn-primary' : 'btn btn-glass'} onClick={() => v.requestId ? setReviewing(v) : setSelected(v)} title={v.requestId ? 'Review parent payment' : 'View fee voucher'}><Eye size={16}/>{v.status === 'Pending Verification' ? 'Review payment' : 'View'}</button></div></td></tr>)}{!filtered.length && <tr><td colSpan="7" style={{textAlign:'center',padding:'2.5rem',color:'var(--text-muted)'}}>No vouchers match this view.</td></tr>}</tbody></table></div>
    </section>}
    <FeeVoucherModal voucher={selected} onClose={() => setSelected(null)}/>
    <AdminPaymentReviewModal voucher={reviewing} onClose={() => setReviewing(null)} onReview={review}/>
  </div>;
}
