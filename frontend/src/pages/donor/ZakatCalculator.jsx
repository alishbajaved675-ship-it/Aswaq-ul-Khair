import React, { useEffect, useMemo, useState } from 'react';
import { Calculator, CalendarDays, CircleDollarSign, Info, Printer, Save, ShieldCheck, WalletCards } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useData } from '../../contexts/DataContext';
import { useToast } from '../../contexts/ToastContext';
import { displayDate, islamicDate, money, nextIslamicAnniversary, zakatSummary } from './donorData';
import './donor.css';

const blank = { zakatYear: new Date().getFullYear(), goldValue: 0, silverValue: 0, cashSavings: 0, investments: 0, businessAssets: 0, receivables: 0, liabilities: 0, nisabThreshold: 0 };
const assetFields = [
  ['goldValue', 'Gold value', 'Eligible gold and jewellery value'],
  ['silverValue', 'Silver value', 'Eligible silver value'],
  ['cashSavings', 'Cash & savings', 'Cash, bank balance and savings'],
  ['investments', 'Investments', 'Shares and eligible investments'],
  ['businessAssets', 'Business assets', 'Cash and stock held for trade'],
  ['receivables', 'Money owed to you', 'Amounts reasonably expected to be repaid'],
];

export default function ZakatCalculator() {
  const { zakatProfile, donations, saveZakatProfile } = useData();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState(blank);
  const [saving, setSaving] = useState(false);
  useEffect(() => { if (zakatProfile) setForm({ ...blank, ...zakatProfile }); }, [zakatProfile]);

  const calculation = useMemo(() => {
    const assets = assetFields.reduce((total, [key]) => total + Number(form[key] || 0), 0);
    const net = Math.max(0, assets - Number(form.liabilities || 0));
    const due = Number(form.nisabThreshold || 0) > 0 && net >= Number(form.nisabThreshold) ? net * .025 : 0;
    return { assets, net, due };
  }, [form]);
  const account = zakatSummary(donations, { calculatedDue: calculation.due });
  const zakatHistory = donations.filter((item) => item.donationKind === 'Zakat' && ['Received', 'Delivered'].includes(item.status));
  const update = (key, value) => setForm((previous) => ({ ...previous, [key]: value }));
  const save = async (event) => {
    event.preventDefault(); setSaving(true);
    try {
      await saveZakatProfile(Object.fromEntries(Object.entries(form).map(([key, value]) => [key, Number(value || 0)])));
      showToast('Your Zakat calculation has been saved securely.', 'success');
    } catch (error) { showToast(error.message || 'Unable to save calculation.', 'error'); }
    finally { setSaving(false); }
  };

  return <div className="donor-page">
    <header className="donor-page-header">
      <div><span className="donor-eyebrow"><Calculator size={16} /> Zakat calculator</span><h1>Calculate and track your Zakat</h1><p>Enter eligible assets and liabilities to see your estimated annual amount.</p></div>
      <div className="donor-header-note"><ShieldCheck size={18} /><span>Your calculation is private to your donor account.</span></div>
    </header>

    <div className="donor-grid-2" style={{ gridTemplateColumns: 'minmax(0,1.35fr) minmax(300px,.65fr)' }}>
      <form className="donor-card" onSubmit={save}>
        <div className="donor-section-heading"><div><h2>Your wealth details</h2><p>Enter PKR values held for one lunar year where applicable.</p></div><div className="donor-field" style={{ minWidth: 120 }}><label htmlFor="zakat-year">Zakat year</label><input id="zakat-year" type="number" min="2020" max="2100" className="input-field" value={form.zakatYear} onChange={(event) => update('zakatYear', event.target.value)} /></div></div>
        <div className="donor-form-grid">{assetFields.map(([key,label,help]) => <div className="donor-field" key={key}><label htmlFor={key}>{label}</label><div className="donor-input-wrap"><span className="donor-input-prefix">Rs.</span><input id={key} type="number" min="0" max="10000000000" step="0.01" className="input-field" value={form[key]} onChange={(event) => update(key,event.target.value)} /></div><small>{help}</small></div>)}</div>
        <hr style={{ margin: '1.4rem 0', border: 0, borderTop: '1px solid #e1e8e5' }} />
        <div className="donor-form-grid"><div className="donor-field"><label htmlFor="liabilities">Immediate liabilities</label><div className="donor-input-wrap"><span className="donor-input-prefix">Rs.</span><input id="liabilities" type="number" min="0" max="10000000000" step="0.01" className="input-field" value={form.liabilities} onChange={(event) => update('liabilities',event.target.value)} /></div><small>Eligible debts and payments currently due</small></div><div className="donor-field"><label htmlFor="nisab">Nisab threshold used</label><div className="donor-input-wrap"><span className="donor-input-prefix">Rs.</span><input id="nisab" type="number" min="0" max="10000000000" step="0.01" className="input-field" value={form.nisabThreshold} onChange={(event) => update('nisabThreshold',event.target.value)} /></div><small>Enter the trusted current gold or silver Nisab value</small></div></div>
        <div className="donor-note" style={{ marginTop: '1.2rem' }}><Info size={19} /><span>This calculator is a planning aid. Zakat circumstances and scholarly opinions can differ; confirm complex cases and the current Nisab with a qualified scholar.</span></div>
        <button className="btn btn-primary" disabled={saving} style={{ marginTop: '1.2rem' }}><Save size={18} /> {saving ? 'Saving calculation…' : 'Save my Zakat calculation'}</button>
      </form>

      <aside className="donor-card donor-summary-panel">
        <span className="donor-eyebrow"><WalletCards size={16} /> {form.zakatYear} calculation</span><h2>Your Zakat summary</h2>
        <div style={{ marginTop: '1rem' }}><div className="donor-summary-row"><span>Total eligible assets</span><strong>{money(calculation.assets)}</strong></div><div className="donor-summary-row"><span>Less liabilities</span><strong>{money(form.liabilities)}</strong></div><div className="donor-summary-row"><span>Net Zakatable wealth</span><strong>{money(calculation.net)}</strong></div><div className="donor-summary-row"><span>Nisab threshold</span><strong>{money(form.nisabThreshold)}</strong></div></div>
        <div className="donor-summary-total"><span>Estimated Zakat due (2.5%)</span><strong>{money(calculation.due)}</strong></div>
        <div style={{ marginTop: '1rem' }}><div className="donor-summary-row"><span>Confirmed received</span><strong>{money(account.paid)}</strong></div><div className="donor-summary-row"><span>Current pledges</span><strong>{money(account.pledged)}</strong></div><div className="donor-summary-row"><span>Remaining to allocate</span><strong>{money(account.remaining)}</strong></div></div>
        <button type="button" className="btn donor-btn-light" style={{ width: '100%', marginTop: '1rem' }} onClick={() => navigate('/donor/give/zakat')}><CircleDollarSign size={18} /> Allocate my Zakat</button>
        <button type="button" className="btn donor-btn-outline" style={{ width: '100%', marginTop: '.65rem' }} onClick={() => window.print()}><Printer size={17} /> Print Zakat summary</button>
      </aside>
    </div>

    <section className="donor-card">
      <div className="donor-section-heading"><div><h2>Zakat payment history</h2><p>Your confirmed Zakat dates in both Gregorian and Islamic calendars, with the matching date for next year.</p></div></div>
      {zakatHistory.length ? <div className="donor-table-wrap"><table className="donor-table"><thead><tr><th>Reference</th><th>Amount</th><th>Paid date</th><th>Islamic date</th><th>Next Islamic anniversary</th></tr></thead><tbody>{zakatHistory.map((item) => { const paidDate=item.paidOn || item.donatedOn || item.date; const next=nextIslamicAnniversary(paidDate); return <tr key={item.id}><td><strong>{item.reference}</strong></td><td><strong>{money(item.amount)}</strong></td><td>{displayDate(paidDate)}</td><td>{islamicDate(paidDate)}</td><td><strong>{displayDate(next)}</strong><br/><small>{next ? islamicDate(next) : 'Not available'}</small></td></tr>; })}</tbody></table></div> : <div className="donor-empty"><CalendarDays size={30}/><h3>No confirmed Zakat payment yet</h3><p>After the accounts office confirms a Zakat contribution, its Islamic date and next annual date will appear here.</p></div>}
      <div className="donor-note" style={{marginTop:'1rem'}}><Info size={19}/><span>Islamic calendar dates can vary by one day based on local moon sighting. Use this date as a reminder and confirm the local Hijri date when paying next year.</span></div>
    </section>
  </div>;
}
