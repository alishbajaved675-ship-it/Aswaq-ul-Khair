import React, { useMemo } from 'react';
import { Calculator, Clock3, Download, HandHeart, Package, Target, WalletCards } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useData } from '../../contexts/DataContext';
import { useAuth } from '../../contexts/AuthContext';
import { displayDate, islamicDate, money, needIcon, nextIslamicAnniversary, zakatSummary } from './donorData';
import './donor.css';

export default function DonorDashboard() {
  const { user } = useAuth();
  const { needs, donations, inKindDonations, zakatProfile } = useData();
  const navigate = useNavigate();
  const zakat = zakatSummary(donations, zakatProfile);
  const validDonations = donations.filter((item) => item.status !== 'Cancelled');
  const totalGiving = validDonations.reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const supportedNeeds = new Set(validDonations.map((item) => item.need)).size;
  const latestZakatPayment = validDonations.find((item) => item.donationKind === 'Zakat' && ['Received', 'Delivered'].includes(item.status));
  const latestZakatDate = latestZakatPayment?.paidOn || latestZakatPayment?.donatedOn || latestZakatPayment?.date;
  const nextZakatDate = nextIslamicAnniversary(latestZakatDate);
  const activeNeeds = useMemo(() => needs
    .filter((item) => !['Completed', 'Closed'].includes(item.status))
    .sort((a, b) => (Number(b.amount) - Number(b.collected)) - (Number(a.amount) - Number(a.collected)))
    .slice(0, 3), [needs]);

  const downloadStatement = () => {
    const rows = [['Reference', 'Purpose', 'Program', 'Amount (PKR)', 'Date', 'Status'], ...donations.map((item) => [item.reference, item.need, item.donationKind, item.amount, item.date, item.status])];
    const csv = rows.map((row) => row.map((value) => `"${String(value ?? '').replaceAll('"', '""')}"`).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `Aswaq-ul-Khair-Giving-Statement-${new Date().getFullYear()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const actions = [
    { title: 'Donate money', text: 'Zakat, Sadaqah, Fitrana and education support', icon: HandHeart, path: '/donor/give' },
    { title: 'Donate goods', text: 'Ration, clothing, footwear and essentials', icon: Package, path: '/donor/in-kind' },
    { title: 'Calculate Zakat', text: 'Calculate, save and track your annual Zakat', icon: Calculator, path: '/donor/calculations/zakat' },
  ];

  return <div className="donor-page">
    <header className="donor-page-header">
      <div><span className="donor-eyebrow">Donor portal</span><h1>Welcome, {user?.name || 'Donor'}</h1></div>
      <button className="btn btn-primary" onClick={() => navigate('/donor/give')}><HandHeart size={18} /> Make a donation</button>
    </header>

    <section className="donor-primary-actions" aria-label="Donation options">
      {actions.map(({ title, text, icon: Icon, path: actionPath }) => <button key={title} className="donor-primary-action" onClick={() => navigate(actionPath)}>
        <span><Icon size={22} /></span><div><strong>{title}</strong><p>{text}</p></div>
      </button>)}
    </section>

    <section className="donor-grid-4" aria-label="Giving summary">
      <div className="donor-metric"><div className="donor-metric-top"><span>Total monetary giving</span><span className="donor-metric-icon"><WalletCards size={19} /></span></div><strong>{money(totalGiving)}</strong><small>All active contributions</small></div>
      <div className="donor-metric"><div className="donor-metric-top"><span>Zakat remaining</span><span className="donor-metric-icon"><Calculator size={19} /></span></div><strong>{money(zakat.remaining)}</strong><small>{zakatProfile ? `${money(zakat.paid)} confirmed paid` : 'Calculate your annual Zakat'}</small></div>
      <div className="donor-metric"><div className="donor-metric-top"><span>Needs supported</span><span className="donor-metric-icon"><Target size={19} /></span></div><strong>{supportedNeeds}</strong><small>Verified causes selected</small></div>
      <div className="donor-metric"><div className="donor-metric-top"><span>Goods donations</span><span className="donor-metric-icon"><Package size={19} /></span></div><strong>{inKindDonations.length}</strong><small>Collection requests recorded</small></div>
    </section>

    <section className="donor-dashboard-grid">
      <div className="donor-card">
        <div className="donor-section-heading"><div><h2>Priority needs</h2><p>Verified needs currently accepting support.</p></div><button className="donor-link" onClick={() => navigate('/donor/needs')}>View all</button></div>
        <div className="donor-compact-list">
          {activeNeeds.map((need) => {
            const Icon = needIcon(need.type);
            const progress = Math.min(100, (Number(need.collected || 0) / Number(need.amount || 1)) * 100);
            return <button className="donor-compact-need" key={need.id} onClick={() => navigate('/donor/needs')}>
              <span className="donor-need-icon"><Icon size={19} /></span>
              <div><div className="donor-compact-row"><strong>{need.type}</strong><span>{Math.round(progress)}%</span></div><p>{need.description}</p><div className="donor-progress"><span style={{ width: `${progress}%` }} /></div></div>
            </button>;
          })}
          {!activeNeeds.length && <div className="donor-empty">No active needs at the moment.</div>}
        </div>
      </div>

      <div className="donor-card">
        <div className="donor-section-heading"><div><h2>Zakat summary</h2><p>{zakatProfile ? `Saved for ${zakatProfile.zakatYear}` : 'No calculation saved yet.'}</p></div><button className="donor-link" onClick={() => navigate('/donor/calculations/zakat')}>Open calculator</button></div>
        <div className="donor-zakat-simple">
          <div><span>Calculated due</span><strong>{money(zakat.due)}</strong></div>
          <div><span>Confirmed paid</span><strong>{money(zakat.paid)}</strong></div>
          <div><span>Pledged</span><strong>{money(zakat.pledged)}</strong></div>
          <div className="highlight"><span>Remaining</span><strong>{money(zakat.remaining)}</strong></div>
        </div>
        {latestZakatPayment && <div className="donor-zakat-reminder"><div><span>Last confirmed Zakat</span><strong>{islamicDate(latestZakatDate)}</strong><small>{displayDate(latestZakatDate)}</small></div><div><span>Next matching Islamic date</span><strong>{islamicDate(nextZakatDate)}</strong><small>{displayDate(nextZakatDate)}</small></div></div>}
      </div>
    </section>

    <section className="donor-card">
      <div className="donor-section-heading"><div><h2>Recent donations</h2><p>Your latest monetary donation records.</p></div><button className="btn btn-glass" disabled={!donations.length} onClick={downloadStatement}><Download size={16} /> Download statement</button></div>
      <div className="donor-table-wrap"><table className="donor-table"><thead><tr><th>Reference</th><th>Purpose</th><th>Type</th><th>Amount</th><th>Date</th><th>Status</th></tr></thead><tbody>{donations.slice(0, 6).map((item) => <tr key={item.id}><td><strong>{item.reference}</strong></td><td>{item.need}</td><td>{item.donationKind}</td><td><strong>{money(item.amount)}</strong></td><td>{item.date}</td><td><span className={`donor-status ${String(item.status).toLowerCase()}`}>{item.status === 'Pledged' && <Clock3 size={12} />}{item.status}</span></td></tr>)}{!donations.length && <tr><td colSpan="6" className="donor-empty">Your donation history will appear here.</td></tr>}</tbody></table></div>
    </section>
  </div>;
}
