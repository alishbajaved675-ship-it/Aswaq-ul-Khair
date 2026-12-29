import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { HandHeart, Search, ShieldCheck, Target, X } from 'lucide-react';
import { useData } from '../../contexts/DataContext';
import { useToast } from '../../contexts/ToastContext';
import { givingPrograms, money, needIcon } from './donorData';
import './donor.css';

export default function DonationNeeds() {
  const { needs, donateToNeed } = useData();
  const { showToast } = useToast();
  const [amounts, setAmounts] = useState({});
  const [kinds, setKinds] = useState({});
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('active');
  const [savingId, setSavingId] = useState('');
  const [selectedNeed, setSelectedNeed] = useState(null);
  const visibleNeeds = useMemo(() => needs.filter((need) => {
    if (filter === 'active' && ['Completed','Closed'].includes(need.status)) return false;
    if (filter === 'zakat' && (!need.zakatEligible || ['Completed','Closed'].includes(need.status))) return false;
    const text = `${need.type} ${need.description}`.toLowerCase();
    return text.includes(query.toLowerCase());
  }), [needs, filter, query]);

  useEffect(() => {
    if (!selectedNeed) return undefined;
    const closeOnEscape = (event) => { if (event.key === 'Escape' && !savingId) setSelectedNeed(null); };
    document.addEventListener('keydown', closeOnEscape);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', closeOnEscape); document.body.style.overflow = previousOverflow; };
  }, [selectedNeed, savingId]);

  const donate = async (need) => {
    const kind = kinds[need.id] || (need.zakatEligible ? 'Zakat' : 'Sadaqah');
    const amount = Number(amounts[need.id]);
    if (!amount || amount <= 0) return showToast('Enter a valid contribution amount.', 'error');
    setSavingId(need.id);
    try {
      await donateToNeed(need.id, amount, kind);
      setAmounts((previous) => ({ ...previous, [need.id]: '' }));
      showToast('Your pledge has been recorded with a reference number.', 'success');
      setSelectedNeed(null);
    } catch (error) { showToast(error.message || 'Unable to record pledge.', 'error'); }
    finally { setSavingId(''); }
  };

  return <div className="donor-page">
    <header className="donor-page-header">
      <div><span className="donor-eyebrow"><Target size={16} /> Verified needs</span><h1>Support a current need</h1><p>See what is required, how much has been raised and where your donation will go.</p></div>
      <div className="donor-header-note"><ShieldCheck size={18} /><span>All needs are published by authorised administration.</span></div>
    </header>

    <section className="donor-card">
      <div style={{ display:'flex', flexWrap:'wrap', gap:'.75rem', justifyContent:'space-between', alignItems:'center' }}>
        <div style={{ display:'flex', gap:'.5rem', flexWrap:'wrap' }}>{[['active','Active needs'],['zakat','Zakat eligible'],['all','All needs']].map(([key,label]) => <button key={key} className={`btn ${filter === key ? 'btn-primary' : 'btn-glass'}`} onClick={() => setFilter(key)}>{label}</button>)}</div>
        <div style={{ position:'relative', minWidth:260, flex:'0 1 360px' }}><Search size={17} style={{ position:'absolute', left:'.85rem', top:'50%', transform:'translateY(-50%)', color:'var(--text-muted)' }} /><input className="input-field" style={{ width:'100%', paddingLeft:'2.5rem' }} placeholder="Search needs" value={query} onChange={(event) => setQuery(event.target.value)} /></div>
      </div>
    </section>

    <section className="donor-grid-3">
      {visibleNeeds.map((need) => {
        const Icon=needIcon(need.type);
        const progress=Math.min(100,(Number(need.collected||0)/Number(need.amount||1))*100);
        const closed=['Completed','Closed'].includes(need.status);
        return <article className="donor-need-card" key={need.id}>
          <div className="donor-need-head"><div><div style={{ display:'flex', gap:'.4rem', flexWrap:'wrap' }}><span className="donor-status">{need.status}</span>{need.zakatEligible && <span className="donor-status">Zakat eligible</span>}</div><h3 style={{ marginTop:'.75rem' }}>{need.type}</h3></div><span className="donor-need-icon"><Icon size={22} /></span></div>
          <p>{need.description}</p>
          <div className="donor-progress-labels"><strong>{money(need.collected)} raised</strong><span>Goal {money(need.amount)}</span></div><div className="donor-progress"><span style={{ width:`${progress}%` }} /></div><div className="donor-progress-labels"><span>{Math.round(progress)}% funded</span><strong>{money(Math.max(0,need.amount-need.collected))} needed</strong></div>
          {!closed && <button className="btn btn-primary donor-need-action" onClick={() => setSelectedNeed(need)}><HandHeart size={17} /> Support this need</button>}
        </article>;
      })}
      {!visibleNeeds.length && <div className="donor-card donor-empty" style={{ gridColumn:'1/-1' }}><Target size={32} style={{ marginBottom:'.65rem' }} /><h3>No matching needs</h3><p style={{ marginTop:'.35rem' }}>Try another filter or check again when new madrassah needs are published.</p></div>}
    </section>

    {selectedNeed && createPortal(<div className="donor-modal-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !savingId) setSelectedNeed(null); }}>
      <section className="donor-modal donor-need-modal" role="dialog" aria-modal="true" aria-labelledby="need-dialog-title">
        <header className="donor-modal-header">
          <div className="donor-modal-title"><span className="donor-program-icon"><HandHeart size={22} /></span><div><span className="donor-eyebrow">Verified need</span><h2 id="need-dialog-title">Support {selectedNeed.type}</h2><p>{selectedNeed.description}</p></div></div>
          <button type="button" className="donor-modal-close" onClick={() => setSelectedNeed(null)} aria-label="Close donation form"><X size={20} /></button>
        </header>
        <div className="donor-need-modal-body">
          <div className="donor-selected-need">
            <div className="donor-progress-labels"><strong>{money(selectedNeed.collected)} raised</strong><span>Goal {money(selectedNeed.amount)}</span></div>
            <div className="donor-progress"><span style={{ width: `${Math.min(100, (Number(selectedNeed.collected || 0) / Number(selectedNeed.amount || 1)) * 100)}%` }} /></div>
            <div className="donor-progress-labels"><span>{selectedNeed.zakatEligible ? 'Zakat eligible' : 'Approved need'}</span><strong>{money(Math.max(0, selectedNeed.amount - selectedNeed.collected))} remaining</strong></div>
          </div>
          <div className="donor-field"><label htmlFor="need-donation-type">Donation type</label><select id="need-donation-type" className="input-field" value={kinds[selectedNeed.id] || (selectedNeed.zakatEligible ? 'Zakat' : 'Sadaqah')} onChange={(event) => setKinds((previous) => ({ ...previous, [selectedNeed.id]: event.target.value }))}>{Object.values(givingPrograms).filter((program) => program.name !== 'Zakat' || selectedNeed.zakatEligible).map((program) => <option key={program.name}>{program.name}</option>)}</select></div>
          <div className="donor-field"><label htmlFor="need-donation-amount">Contribution amount</label><div className="donor-input-wrap"><span className="donor-input-prefix">Rs.</span><input id="need-donation-amount" autoFocus type="number" min="1" max="100000000" step="1" className="input-field" value={amounts[selectedNeed.id] || ''} onChange={(event) => setAmounts((previous) => ({ ...previous, [selectedNeed.id]: event.target.value }))} placeholder="Enter amount" /></div></div>
        </div>
        <footer className="donor-modal-footer"><div><ShieldCheck size={17} /><span>Your pledge will stay linked to this verified need.</span></div><div><button type="button" className="btn btn-glass" onClick={() => setSelectedNeed(null)}>Cancel</button><button className="btn btn-primary" disabled={savingId === selectedNeed.id} onClick={() => donate(selectedNeed)}><HandHeart size={17} /> {savingId === selectedNeed.id ? 'Recording…' : 'Confirm pledge'}</button></div></footer>
      </section>
    </div>, document.body)}
  </div>;
}

