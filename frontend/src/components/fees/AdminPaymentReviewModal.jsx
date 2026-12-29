import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle2, Download, FileImage, ShieldCheck, X, XCircle } from 'lucide-react';
import { downloadApiFile, getApiFileObjectUrl } from '../../services/api';
import { FeeStatus, money } from './FeeVoucherModal';

export default function AdminPaymentReviewModal({ voucher, onClose, onReview }) {
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [proof, setProof] = useState({ loading: false, url: '', type: '', error: '' });

  useEffect(() => {
    let objectUrl = '';
    if (!voucher?.id) { setProof({ loading: false, url: '', type: '', error: '' }); return undefined; }
    setProof({ loading: true, url: '', type: '', error: '' });
    getApiFileObjectUrl(`/fees/vouchers/${voucher.id}/payment-proof`)
      .then((file) => { objectUrl = file.url; setProof({ loading: false, url: file.url, type: file.type, error: '' }); })
      .catch((requestError) => setProof({ loading: false, url: '', type: '', error: requestError.message || 'Unable to open the uploaded receipt.' }));
    return () => { if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [voucher?.id]);

  if (!voucher) return null;
  const pending = voucher.status === 'Pending Verification';
  const decide = async (decision) => {
    if (decision === 'Rejected' && note.trim().length < 5) {
      setError('Enter a clear rejection reason of at least 5 characters.');
      return;
    }
    setSaving(true); setError('');
    try { const success = await onReview(voucher, decision, note.trim()); if (success) onClose(); }
    finally { setSaving(false); }
  };
  const downloadProof = () => downloadApiFile(`/fees/vouchers/${voucher.id}/payment-proof`, voucher.proofOriginalName || `Payment-Proof-${voucher.voucherNo}`);

  return createPortal(<div className="fee-modal-overlay" role="presentation" onMouseDown={event => event.target === event.currentTarget && onClose()}>
    <section className="fee-review-modal" role="dialog" aria-modal="true" aria-labelledby="payment-review-title">
      <header className="fee-modal-header"><div><span className="fee-eyebrow">Parent payment submission</span><h2 id="payment-review-title">Review uploaded receipt</h2></div><button className="fee-icon-button" onClick={onClose} aria-label="Close"><X size={22}/></button></header>
      <div className="fee-review-body">
        <section className="fee-proof-viewer">
          <div className="fee-proof-toolbar"><div><FileImage size={19}/><strong>Uploaded payment proof</strong></div>{proof.url && <button className="btn btn-glass" onClick={downloadProof}><Download size={16}/> Download original</button>}</div>
          <div className="fee-proof-canvas">
            {proof.loading && <div className="fee-proof-empty"><span className="fee-spinner"/><strong>Opening uploaded receipt…</strong></div>}
            {!proof.loading && proof.url && proof.type.startsWith('image/') && <img src={proof.url} alt={`Payment receipt uploaded for ${voucher.studentName}`}/>} 
            {!proof.loading && proof.url && proof.type === 'application/pdf' && <iframe src={proof.url} title={`Payment receipt for ${voucher.studentName}`}/>} 
            {!proof.loading && !proof.url && <div className="fee-proof-empty"><FileImage size={34}/><strong>Receipt preview unavailable</strong><p>{proof.error || 'No proof file is attached to this payment submission.'}</p></div>}
          </div>
        </section>
        <aside className="fee-review-details">
          <div className="fee-review-heading"><div><span>Verification status</span><FeeStatus status={voucher.status}/></div><ShieldCheck size={30}/></div>
          <dl className="fee-review-list"><div><dt>Student</dt><dd>{voucher.studentName}<small>{voucher.studentId}</small></dd></div><div><dt>Voucher number</dt><dd>{voucher.voucherNo}</dd></div><div><dt>Billing period</dt><dd>{voucher.month} {voucher.year}</dd></div><div><dt>Amount paid</dt><dd className="fee-review-amount">{money(voucher.totalAmount)}</dd></div><div><dt>Payment method</dt><dd>{voucher.paymentMethod || '—'}</dd></div><div><dt>Transaction reference</dt><dd>{voucher.transactionReference || '—'}</dd></div><div><dt>Uploaded file</dt><dd>{voucher.proofOriginalName || 'Payment receipt'}{voucher.proofSize && <small>{Math.ceil(Number(voucher.proofSize) / 1024)} KB</small>}</dd></div><div><dt>Submitted</dt><dd>{voucher.submittedAt || '—'}</dd></div></dl>
          {voucher.reviewNote && <div className="fee-review-note"><strong>Accounts note</strong><p>{voucher.reviewNote}</p></div>}
          {pending && <><label className="input-label" htmlFor="reviewNote">Rejection reason <span style={{fontWeight:400}}>(required only when rejecting)</span></label><textarea id="reviewNote" className="input-field" rows="3" maxLength="500" value={note} onChange={event => setNote(event.target.value)} placeholder="Explain why this payment was rejected"/>{error && <p className="fee-review-error">{error}</p>}<div className="fee-review-actions"><button className="btn btn-glass" disabled={saving} onClick={() => decide('Rejected')}><XCircle size={17}/> Reject payment</button><button className="btn btn-primary" disabled={saving || !proof.url} onClick={() => decide('Verified')}><CheckCircle2 size={17}/> Accept & mark paid</button></div></>}
          {!pending && <div className="fee-review-closed"><CheckCircle2 size={19}/><span>This payment has already been reviewed. No further action is required.</span></div>}
        </aside>
      </div>
    </section>
  </div>, document.body);
}
