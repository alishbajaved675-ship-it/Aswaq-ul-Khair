import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { CircleDollarSign, Info, ShieldCheck, X } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { useData } from '../../contexts/DataContext';
import { useToast } from '../../contexts/ToastContext';
import { givingPrograms, money, zakatSummary } from './donorData';
import './donor.css';

const quickAmounts = [1000, 2500, 5000, 10000];

export default function GivingPrograms() {
  const { kind } = useParams();
  const navigate = useNavigate();
  const { needs, donations, zakatProfile, donateToNeed } = useData();
  const { showToast } = useToast();
  const [activeKey,setActiveKey] = useState(givingPrograms[kind] ? kind : 'zakat');
  const [formOpen,setFormOpen] = useState(Boolean(givingPrograms[kind]));
  const [selectedNeed,setSelectedNeed] = useState('');
  const [amount,setAmount] = useState('');
  const [saving,setSaving] = useState(false);
  const program = givingPrograms[activeKey];
  const Icon = program.icon;

  useEffect(() => {
    if (givingPrograms[kind]) {
      setActiveKey(kind);
      setSelectedNeed('');
      setAmount('');
      setFormOpen(true);
    } else {
      setFormOpen(false);
    }
  }, [kind]);

  useEffect(() => {
    if (!formOpen) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === 'Escape' && !saving) {
        setFormOpen(false);
        navigate('/donor/give', { replace:true });
      }
    };
    document.addEventListener('keydown', closeOnEscape);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', closeOnEscape);
      document.body.style.overflow = previousOverflow;
    };
  }, [formOpen, saving, navigate]);

  const availableNeeds = useMemo(() => needs.filter((need) => !['Completed','Closed'].includes(need.status) && (activeKey !== 'zakat' || need.zakatEligible)), [needs, activeKey]);
  const programDonations = donations.filter((donation) => donation.donationKind === program.name && donation.status !== 'Cancelled');
  const programTotal = programDonations.reduce((sum, donation) => sum + Number(donation.amount || 0), 0);
  const zakat = zakatSummary(donations, zakatProfile);
  const selectedNeedDetails = availableNeeds.find((item) => item.id === selectedNeed);

  const openProgram = (key) => {
    setActiveKey(key);
    setSelectedNeed('');
    setAmount('');
    navigate(`/donor/give/${key}`);
  };
  const closeForm = () => {
    if (saving) return;
    setFormOpen(false);
    navigate('/donor/give', { replace:true });
  };
  const submit = async (event) => {
    event.preventDefault();
    if (!selectedNeed) return showToast('Please select an approved need.', 'error');
    if (!Number(amount) || Number(amount) <= 0) return showToast('Please enter a valid amount.', 'error');
    setSaving(true);
    try {
      await donateToNeed(selectedNeed, Number(amount), program.name);
      showToast(`${program.name} pledge recorded with a tracking reference.`, 'success');
      setAmount('');
      setSelectedNeed('');
      setFormOpen(false);
      navigate('/donor/give', { replace:true });
    } catch (error) { showToast(error.message || 'Unable to record pledge.', 'error'); }
    finally { setSaving(false); }
  };

  return <div className="donor-page">
    <header className="donor-page-header">
      <div><span className="donor-eyebrow"><CircleDollarSign size={16} /> Donate money</span><h1>Choose a donation type</h1><p>Select a category, choose a verified need and record your contribution.</p></div>
      <div className="donor-header-note"><ShieldCheck size={18} /><span>Every donation receives a tracking reference.</span></div>
    </header>

    <section className="donor-card">
      <div className="donor-section-heading"><div><h2>Select a donation type</h2><p>Choose the option that matches your intention.</p></div></div>
      <div className="donor-program-grid">{Object.entries(givingPrograms).map(([key,item]) => { const ProgramIcon=item.icon; return <button key={key} className={`donor-program-card tone-${item.tone}`} onClick={() => openProgram(key)}><span className="donor-program-icon"><ProgramIcon size={23} /></span><h3>{item.name}</h3><p>{item.short}</p><span>Add donation details</span></button>; })}</div>
    </section>

    {formOpen && createPortal(<div className="donor-modal-overlay" role="presentation" onMouseDown={(event) => { if (event.target===event.currentTarget) closeForm(); }}>
      <section className="donor-modal donor-money-modal" role="dialog" aria-modal="true" aria-labelledby="money-dialog-title">
        <header className="donor-modal-header">
          <div className="donor-modal-title"><span className="donor-program-icon"><Icon size={23} /></span><div><span className="donor-eyebrow">{program.eligibility}</span><h2 id="money-dialog-title">Make a {program.name} pledge</h2><p>{program.short}</p></div></div>
          <button type="button" className="donor-modal-close" onClick={closeForm} aria-label="Close donation form"><X size={20} /></button>
        </header>

        <form onSubmit={submit}>
          <div className="donor-modal-body donor-money-body">
            <aside className="donor-program-summary">
              <span className={`donor-program-icon tone-${program.tone}`}><Icon size={24} /></span>
              <h3>About {program.name}</h3>
              <p>{program.description}</p>
              <div className="donor-program-guidance"><ShieldCheck size={18} /><span>{program.guidance}</span></div>
              <div className="donor-program-totals"><div><span>Your recorded total</span><strong>{money(programTotal)}</strong></div>{activeKey==='zakat' && <div><span>Zakat remaining</span><strong>{money(zakat.remaining)}</strong><small>{zakatProfile ? `Based on your saved ${zakatProfile.zakatYear} calculation` : 'Complete your Zakat calculation first'}</small></div>}</div>
            </aside>

            <div className="donor-money-form">
              <div><h3>Donation details</h3><p>Choose where your contribution should be directed.</p></div>
              <div className="donor-field"><label htmlFor="approved-need">Approved madrassah need</label><select id="approved-need" className="input-field" required value={selectedNeed} onChange={(event) => setSelectedNeed(event.target.value)}><option value="">Select an approved need</option>{availableNeeds.map((need) => <option value={need.id} key={need.id}>{need.type} · {money(Math.max(0,need.amount-need.collected))} remaining</option>)}</select><small>{activeKey==='zakat' ? 'Only administration-verified Zakat-eligible needs are shown.' : 'Completed and closed needs are not shown.'}</small></div>

              <div className="donor-field"><label>Quick amount</label><div className="donor-amount-options">{quickAmounts.map((value) => <button key={value} type="button" className={Number(amount)===value?'active':''} onClick={() => setAmount(value)}>{money(value)}</button>)}</div></div>
              <div className="donor-field"><label htmlFor="pledge-amount">Contribution amount</label><div className="donor-input-wrap"><span className="donor-input-prefix">Rs.</span><input id="pledge-amount" type="number" min="1" max="100000000" step="1" className="input-field" required value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="Enter a custom amount" /></div></div>

              {selectedNeedDetails && (() => { const progress=Math.min(100,(selectedNeedDetails.collected/selectedNeedDetails.amount)*100); return <div className="donor-selected-need"><div><span className="donor-status">{selectedNeedDetails.zakatEligible?'Zakat eligible':'Approved need'}</span><h4>{selectedNeedDetails.type}</h4><p>{selectedNeedDetails.description}</p></div><div className="donor-progress-labels"><span>{money(selectedNeedDetails.collected)} raised</span><strong>{Math.round(progress)}%</strong></div><div className="donor-progress"><span style={{ width:`${progress}%` }} /></div></div>; })()}
              {!availableNeeds.length && <div className="donor-note"><Info size={19} /><span>{activeKey==='zakat'?'No verified Zakat-eligible need is currently open.':'No active approved need is currently available.'}</span></div>}
            </div>
          </div>

          <footer className="donor-modal-footer"><div><Info size={17} /><span>This portal records a pledge; it does not process a card or bank payment.</span></div><div><button type="button" className="btn btn-glass" onClick={closeForm}>Cancel</button><button className="btn btn-primary" disabled={saving || !availableNeeds.length}><Icon size={18} /> {saving?'Recording…':`Confirm ${program.name}`}</button></div></footer>
        </form>
      </section>
    </div>, document.body)}

    <section className="donor-card">
      <div className="donor-section-heading"><div><h2>Money donation history</h2><p>View every pledge, purpose and confirmation status.</p></div></div>
      <div className="donor-table-wrap"><table className="donor-table"><thead><tr><th>Reference</th><th>Donation type</th><th>Purpose</th><th>Amount</th><th>Date</th><th>Status</th></tr></thead><tbody>{donations.map((item) => <tr key={item.id}><td style={{ fontWeight:700 }}>{item.reference}</td><td>{item.donationKind}</td><td>{item.need}</td><td style={{ fontWeight:700 }}>{money(item.amount)}</td><td>{item.date}</td><td><span className={`donor-status ${String(item.status).toLowerCase()}`}>{item.status}</span></td></tr>)}{!donations.length && <tr><td colSpan="6" className="donor-empty">Your money donation history will appear here.</td></tr>}</tbody></table></div>
    </section>
  </div>;
}

