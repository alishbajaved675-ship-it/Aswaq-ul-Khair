import React, { useMemo, useState } from 'react';
import { Calculator, Gift, HandHeart, Info, Users } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useData } from '../../contexts/DataContext';
import { money } from './donorData';
import './donor.css';

export default function FitranaCalculator() {
  const { donations } = useData();
  const navigate = useNavigate();
  const [people, setPeople] = useState(1);
  const [rate, setRate] = useState(0);
  const total = Math.max(0, Number(people || 0) * Number(rate || 0));
  const history = useMemo(() => donations.filter((item) => item.donationKind === 'Fitrana' && item.status !== 'Cancelled'), [donations]);
  const confirmed = history.filter((item) => ['Received', 'Delivered'].includes(item.status)).reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const pledged = history.filter((item) => item.status === 'Pledged').reduce((sum, item) => sum + Number(item.amount || 0), 0);

  return <div className="donor-page">
    <header className="donor-page-header"><div><span className="donor-eyebrow"><Gift size={16}/> Fitrana calculator</span><h1>Calculate your family’s Fitrana</h1><p>Enter the number of people and the locally approved Fitrana amount per person.</p></div><div className="donor-header-note"><Info size={18}/><span>Confirm the current rate with your madrassah or a qualified scholar.</span></div></header>

    <section className="donor-grid-2 fitrana-layout">
      <div className="donor-card">
        <div className="donor-section-heading"><div><h2>Calculation details</h2><p>Include every eligible person for whom you are responsible.</p></div></div>
        <div className="donor-form-grid">
          <div className="donor-field"><label htmlFor="fitrana-people">Number of people</label><div className="donor-input-wrap fitrana-icon-input"><Users size={17}/><input id="fitrana-people" type="number" min="1" max="1000" step="1" className="input-field" value={people} onChange={(event) => setPeople(event.target.value)} /></div><small>Adults and children included in your calculation</small></div>
          <div className="donor-field"><label htmlFor="fitrana-rate">Approved amount per person</label><div className="donor-input-wrap"><span className="donor-input-prefix">Rs.</span><input id="fitrana-rate" type="number" min="0" max="1000000" step="1" className="input-field" value={rate} onChange={(event) => setRate(event.target.value)} placeholder="Enter current local rate" /></div><small>Use the rate announced for the current Ramadan</small></div>
        </div>
        <div className="donor-note" style={{marginTop:'1.2rem'}}><Info size={19}/><span>Fitrana rates differ according to the selected staple and local prices. This tool calculates the total from the rate you enter; it does not decide the religious rate.</span></div>
      </div>

      <aside className="donor-card donor-summary-panel fitrana-summary">
        <span className="donor-eyebrow"><Calculator size={16}/> Your calculation</span><h2>Fitrana summary</h2>
        <div className="donor-summary-row"><span>People included</span><strong>{Number(people || 0)}</strong></div><div className="donor-summary-row"><span>Rate per person</span><strong>{money(rate)}</strong></div>
        <div className="donor-summary-total"><span>Total Fitrana</span><strong>{money(total)}</strong></div>
        <button type="button" className="btn donor-btn-light" disabled={!total} style={{width:'100%',marginTop:'1rem'}} onClick={() => navigate('/donor/give/fitrana')}><HandHeart size={18}/> Donate Fitrana</button>
      </aside>
    </section>

    <section className="donor-card"><div className="donor-section-heading"><div><h2>Your Fitrana record</h2><p>A summary of Fitrana contributions recorded through this portal.</p></div></div><div className="donor-zakat-simple"><div><span>Calculated today</span><strong>{money(total)}</strong></div><div><span>Confirmed received</span><strong>{money(confirmed)}</strong></div><div><span>Currently pledged</span><strong>{money(pledged)}</strong></div><div className="highlight"><span>Total records</span><strong>{history.length}</strong></div></div>{history.length > 0 && <div className="donor-table-wrap" style={{marginTop:'1rem'}}><table className="donor-table"><thead><tr><th>Reference</th><th>Purpose</th><th>Amount</th><th>Date</th><th>Status</th></tr></thead><tbody>{history.map((item) => <tr key={item.id}><td><strong>{item.reference}</strong></td><td>{item.need}</td><td><strong>{money(item.amount)}</strong></td><td>{item.date}</td><td><span className={`donor-status ${String(item.status).toLowerCase()}`}>{item.status}</span></td></tr>)}</tbody></table></div>}</section>
  </div>;
}
