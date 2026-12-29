import React, { useState } from 'react';
import { CheckCircle2, Eye, FileText, WalletCards } from 'lucide-react';
import { useData } from '../../contexts/DataContext';
import FeeVoucherModal, { FeeStatus, money } from '../../components/fees/FeeVoucherModal';
import '../fees.css';

export default function StudentFees() {
  const { feeVouchers } = useData();
  const [selected, setSelected] = useState(null);
  const paid = feeVouchers.filter(v => v.status === 'Paid').reduce((sum,v) => sum + Number(v.totalAmount),0);
  const due = feeVouchers.filter(v => ['Unpaid','Overdue','Rejected'].includes(v.status)).reduce((sum,v) => sum + Number(v.totalAmount),0);
  return <div className="fee-page">
    <header className="fee-page-header"><div><span className="fee-eyebrow">Student finance record</span><h1>My Fees</h1><p>View issued vouchers and verified payment receipts. Payments are submitted by your parent or guardian.</p></div></header>
    <section className="fee-summary-grid" style={{gridTemplateColumns:'repeat(3,minmax(0,1fr))'}}><div className="fee-summary-card"><span><WalletCards size={21}/></span><div><small>Outstanding</small><strong>{money(due)}</strong></div></div><div className="fee-summary-card"><span><CheckCircle2 size={21}/></span><div><small>Total verified</small><strong>{money(paid)}</strong></div></div><div className="fee-summary-card"><span><FileText size={21}/></span><div><small>Vouchers issued</small><strong>{feeVouchers.length}</strong></div></div></section>
    <section className="glass-card"><div className="fee-table-wrap"><table className="fee-table"><thead><tr><th>Voucher</th><th>Billing period</th><th>Due date</th><th>Amount</th><th>Status</th><th style={{textAlign:'right'}}>Action</th></tr></thead><tbody>{feeVouchers.map(v => <tr key={v.id}><td><strong>{v.voucherNo}</strong></td><td>{v.month} {v.year}</td><td>{v.dueDate}</td><td><strong>{money(v.totalAmount)}</strong></td><td><FeeStatus status={v.status}/></td><td><div className="fee-table-actions"><button className="btn btn-glass" onClick={() => setSelected(v)}><Eye size={16}/> View</button></div></td></tr>)}{!feeVouchers.length && <tr><td colSpan="6" style={{textAlign:'center',padding:'2.5rem',color:'var(--text-muted)'}}>No fee vouchers have been issued yet.</td></tr>}</tbody></table></div></section>
    <FeeVoucherModal voucher={selected} onClose={() => setSelected(null)}/>
  </div>;
}
