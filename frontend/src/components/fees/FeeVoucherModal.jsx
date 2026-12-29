import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { QRCodeSVG } from 'qrcode.react';
import { Download, FileUp, ShieldCheck, X } from 'lucide-react';

export const money = (value) => `Rs. ${Number(value || 0).toLocaleString()}`;

export function FeeStatus({ status }) {
  return <span className={`fee-status fee-status-${String(status).toLowerCase().replaceAll(' ', '-')}`}>{status}</span>;
}

const escapeHtml = (value) => String(value ?? '').replace(/[&<>'"]/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' })[character]);

export function downloadVoucher(voucher) {
  const receipt = voucher.status === 'Paid';
  const row = (label, amount) => `<tr><td>${label}</td><td>${money(amount)}</td></tr>`;
  const documentContent = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${escapeHtml(voucher.voucherNo)}</title><style>
    body{font:16px Arial;color:#18312c;margin:36px}.sheet{border:2px solid #087f6d;border-radius:18px;padding:30px;max-width:760px;margin:auto}
    header{display:flex;justify-content:space-between;border-bottom:2px solid #e3ece9;padding-bottom:18px}.brand{font-size:24px;font-weight:800;color:#087f6d}.muted{color:#61736f}
    .meta{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:24px 0}.meta div{background:#f3f8f6;padding:12px;border-radius:9px}table{width:100%;border-collapse:collapse}td{padding:12px;border-bottom:1px solid #e3ece9}td:last-child{text-align:right;font-weight:700}.total td{font-size:20px;color:#087f6d;border-top:2px solid #087f6d}.stamp{margin-top:24px;padding:14px;text-align:center;background:#e7f7f1;border-radius:10px;font-weight:800}.foot{text-align:center;margin-top:24px;font-size:13px;color:#61736f}</style></head><body><div class="sheet">
    <header><div><div class="brand">Aswaq-ul-Khair</div><div class="muted">Madrassah Fee Office</div></div><div style="text-align:right"><strong>${receipt ? 'PAYMENT RECEIPT' : 'FEE VOUCHER'}</strong><br>${escapeHtml(voucher.voucherNo)}</div></header>
    <div class="meta"><div><span class="muted">Student</span><br><strong>${escapeHtml(voucher.studentName)}</strong></div><div><span class="muted">Roll No.</span><br><strong>${escapeHtml(voucher.studentId)}</strong></div><div><span class="muted">Billing Period</span><br><strong>${escapeHtml(voucher.month)} ${escapeHtml(voucher.year)}</strong></div><div><span class="muted">Due Date</span><br><strong>${escapeHtml(voucher.dueDate)}</strong></div></div>
    <table>${row('Tuition fee', voucher.tuitionFee)}${row('Hostel fee', voucher.hostelFee)}${row('Other charges', voucher.otherCharges)}${row('Previous balance', voucher.previousBalance)}${row('Discount', -Number(voucher.discount || 0))}<tr class="total"><td>Total payable</td><td>${money(voucher.totalAmount)}</td></tr></table>
    <div class="stamp">${receipt ? 'PAID' : `STATUS: ${escapeHtml(voucher.status).toUpperCase()}`}</div>
    <div class="foot">Computer-generated document • Aswaq-ul-Khair Madrassah Management System</div></div></body></html>`;
  const file = new Blob([documentContent], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${receipt ? 'Receipt' : 'Fee-Voucher'}-${voucher.voucherNo}.html`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export default function FeeVoucherModal({ voucher, onClose, onSubmitPayment }) {
  const [paymentMethod, setPaymentMethod] = useState('Raast QR');
  const [transactionReference, setTransactionReference] = useState('');
  const [proof, setProof] = useState(null);
  const [saving, setSaving] = useState(false);
  if (!voucher) return null;
  const canPay = onSubmitPayment && !['Paid', 'Pending Verification', 'Cancelled'].includes(voucher.status);
  const showPaymentPanel = voucher.status !== 'Paid';
  const qrValue = `ASWAQ-UL-KHAIR|${voucher.voucherNo}|${voucher.studentId}|PKR:${Number(voucher.totalAmount).toFixed(2)}`;

  const submit = async (event) => {
    event.preventDefault(); setSaving(true);
    try { await onSubmitPayment(voucher.id, { paymentMethod, transactionReference, proof }); onClose(); }
    finally { setSaving(false); }
  };

  return createPortal(<div className="fee-modal-overlay" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
    <section className="fee-modal" role="dialog" aria-modal="true" aria-labelledby="fee-voucher-title">
      <header className="fee-modal-header"><div><span className="fee-eyebrow">{voucher.status === 'Paid' ? 'Fee receipt' : 'Official fee voucher'}</span><h2 id="fee-voucher-title">{voucher.voucherNo}</h2></div><button className="fee-icon-button" onClick={onClose} aria-label="Close"><X size={22}/></button></header>
      <div className="fee-modal-body" style={showPaymentPanel ? undefined : {gridTemplateColumns:'1fr'}}>
        <div className="fee-voucher-sheet">
          <div className="fee-voucher-brand"><div><strong>Aswaq-ul-Khair</strong><span>Madrassah Fee Office</span></div><FeeStatus status={voucher.status}/></div>
          <div className="fee-voucher-meta"><div><span>Student</span><strong>{voucher.studentName}</strong></div><div><span>Roll No.</span><strong>{voucher.studentId}</strong></div><div><span>Billing period</span><strong>{voucher.month} {voucher.year}</strong></div><div><span>Due date</span><strong>{voucher.dueDate}</strong></div></div>
          <div className="fee-breakdown">
            <div><span>Tuition fee</span><strong>{money(voucher.tuitionFee)}</strong></div><div><span>Hostel fee</span><strong>{money(voucher.hostelFee)}</strong></div><div><span>Other charges</span><strong>{money(voucher.otherCharges)}</strong></div><div><span>Previous balance</span><strong>{money(voucher.previousBalance)}</strong></div><div><span>Discount</span><strong>- {money(voucher.discount)}</strong></div><div className="fee-breakdown-total"><span>Total payable</span><strong>{money(voucher.totalAmount)}</strong></div>
          </div>
          {voucher.notes && <p className="fee-note"><strong>Note:</strong> {voucher.notes}</p>}
          <button className="btn btn-glass" onClick={() => downloadVoucher(voucher)}><Download size={17}/> Download {voucher.status === 'Paid' ? 'receipt' : 'voucher'}</button>
        </div>
        {showPaymentPanel && <aside className="fee-payment-panel">
          {canPay ? <form onSubmit={submit}>
            <span className="fee-eyebrow">Fee payment</span><h3>Scan, pay, and upload receipt</h3>
            <div className="fee-qr"><QRCodeSVG value={qrValue} size={172} level="H"/><span>{voucher.voucherNo}</span></div>
            <div className="fee-trust"><ShieldCheck size={19}/><span>The QR contains only this voucher reference and amount. It does not expose personal data.</span></div>
            <label className="input-label" htmlFor="paymentMethod">Payment method</label><select id="paymentMethod" className="input-field" value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}><option>Raast QR</option><option>JazzCash</option><option>Easypaisa</option><option>Bank Transfer</option></select>
            <label className="input-label" htmlFor="transactionReference">Transaction reference</label><input id="transactionReference" className="input-field" required minLength="6" maxLength="80" pattern="[A-Za-z0-9._/-]+" value={transactionReference} onChange={(e) => setTransactionReference(e.target.value)} placeholder="e.g. RAAST-928374"/>
            <label className={`fee-file-label${proof ? ' has-file' : ''}`}><FileUp size={19}/><span>{proof ? proof.name : 'Upload paid receipt or transaction proof'}<small>PNG, JPG, or PDF · maximum 5 MB</small></span><input type="file" required accept=".png,.jpg,.jpeg,.pdf,application/pdf,image/png,image/jpeg" onChange={(event) => setProof(event.target.files?.[0] || null)}/></label>
            <button className="btn btn-primary" disabled={saving || !proof} style={{width:'100%',marginTop:'1rem'}}>{saving ? 'Uploading receipt…' : 'Submit receipt for verification'}</button>
          </form> : <div className="fee-payment-state"><ShieldCheck size={44}/><h3>{voucher.status}</h3><p>{voucher.status === 'Pending Verification' ? 'Your transaction was submitted and is waiting for accounts-office review.' : 'This voucher is not currently payable.'}</p>{voucher.transactionReference && <div className="fee-reference"><span>Transaction reference</span><strong>{voucher.transactionReference}</strong></div>}</div>}
        </aside>}
      </div>
    </section>
  </div>, document.body);
}
