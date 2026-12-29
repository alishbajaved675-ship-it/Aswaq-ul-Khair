import React, { useMemo, useState } from 'react';
import { Banknote, CheckCircle2, Clock3, Eye, FileText } from 'lucide-react';
import { useData } from '../../contexts/DataContext';
import { useToast } from '../../contexts/ToastContext';
import FeeVoucherModal, { FeeStatus, money } from '../../components/fees/FeeVoucherModal';
import '../fees.css';

export default function ParentFees() {
  const { students, feeVouchers, submitFeePayment } = useData();
  const { showToast } = useToast();
  const [studentId, setStudentId] = useState('all');
  const [selected, setSelected] = useState(null);
  const visible = studentId === 'all' ? feeVouchers : feeVouchers.filter(v => v.studentId === studentId);
  const summary = useMemo(() => ({
    due: visible.filter(v => ['Unpaid','Overdue','Rejected'].includes(v.status)).reduce((sum,v) => sum + Number(v.totalAmount),0),
    paid: visible.filter(v => v.status === 'Paid').reduce((sum,v) => sum + Number(v.totalAmount),0),
    review: visible.filter(v => v.status === 'Pending Verification').length,
  }), [visible]);
  const submit = async (id, body) => {
    try { const result = await submitFeePayment(id, body); showToast(result.message, 'success'); }
    catch (error) { showToast(error.message, 'error'); throw error; }
  };
  return <div className="fee-page">
    <header className="fee-page-header"><div><span className="fee-eyebrow">Parent finance center</span><h1>Fees & Vouchers</h1><p>Review your children’s vouchers, pay by QR, and track verification.</p></div>{students.length > 1 && <select className="input-field" style={{margin:0,minWidth:220}} value={studentId} onChange={e => setStudentId(e.target.value)}><option value="all">All children</option>{students.map(student => <option key={student.id} value={student.id}>{student.name}</option>)}</select>}</header>
    <section className="fee-summary-grid" style={{gridTemplateColumns:'repeat(3,minmax(0,1fr))'}}><div className="fee-summary-card"><span><Banknote size={21}/></span><div><small>Total outstanding</small><strong>{money(summary.due)}</strong></div></div><div className="fee-summary-card"><span><CheckCircle2 size={21}/></span><div><small>Verified payments</small><strong>{money(summary.paid)}</strong></div></div><div className="fee-summary-card"><span><Clock3 size={21}/></span><div><small>Awaiting verification</small><strong>{summary.review}</strong></div></div></section>
    <section className="glass-card"><div style={{display:'flex',alignItems:'center',gap:'.7rem',marginBottom:'1rem'}}><FileText size={21} color="var(--primary)"/><h2 style={{fontSize:'1.15rem'}}>Voucher history</h2></div><div className="fee-table-wrap"><table className="fee-table"><thead><tr><th>Child</th><th>Billing period</th><th>Due date</th><th>Amount</th><th>Status</th><th style={{textAlign:'right'}}>Action</th></tr></thead><tbody>{visible.map(v => <tr key={v.id}><td><strong>{v.studentName}</strong><br/><small style={{color:'var(--text-muted)'}}>{v.studentId}</small></td><td>{v.month} {v.year}</td><td>{v.dueDate}</td><td><strong>{money(v.totalAmount)}</strong></td><td><FeeStatus status={v.status}/></td><td><div className="fee-table-actions"><button className={['Paid','Pending Verification'].includes(v.status) ? 'btn btn-glass' : 'btn btn-primary'} onClick={() => setSelected(v)}><Eye size={16}/>{['Paid','Pending Verification'].includes(v.status) ? 'View' : 'Pay fee'}</button></div></td></tr>)}{!visible.length && <tr><td colSpan="6" style={{textAlign:'center',padding:'2.5rem',color:'var(--text-muted)'}}>No fee vouchers have been issued yet.</td></tr>}</tbody></table></div></section>
    <div className="glass-card" style={{display:'flex',gap:'.8rem',alignItems:'flex-start'}}><CheckCircle2 size={22} color="var(--primary)"/><div><strong>How online payment works</strong><p style={{margin:'.35rem 0 0',color:'var(--text-muted)',lineHeight:1.6}}>Open an unpaid voucher, scan its QR reference, and enter the transaction ID. The voucher becomes paid after the accounts office verifies the payment.</p></div></div>
    <FeeVoucherModal voucher={selected} onClose={() => setSelected(null)} onSubmitPayment={submit}/>
  </div>;
}
