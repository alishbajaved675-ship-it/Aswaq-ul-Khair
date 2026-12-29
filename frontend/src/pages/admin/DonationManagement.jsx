import React, { useState } from 'react';
import { PlusCircle, HeartHandshake, CheckCircle, Clock, Receipt, Edit, Trash2, Package, Search } from 'lucide-react';
import { useData } from '../../contexts/DataContext';
import { useToast } from '../../contexts/ToastContext';

export default function DonationManagement() {
  const { needs, addNeed, updateNeed, deleteNeed, donations, deleteDonation, inKindDonations, updateInKindStatus, updateDonationStatus } = useData();
  const { showToast } = useToast();
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [newNeed, setNewNeed] = useState({ type: 'General Fund', description: '', amount: '', zakatEligible: false });
  const [search, setSearch] = useState('');
  const normalizedSearch = search.trim().toLowerCase();
  const matchesSearch = (...values) => values.some(value => String(value || '').toLowerCase().includes(normalizedSearch));
  const filteredNeeds = needs.filter(item => matchesSearch(item.type,item.description,item.status,item.code));
  const filteredDonations = donations.filter(item => matchesSearch(item.reference,item.donorName,item.need,item.donationKind,item.status,item.amount));

  const handleOpenModal = (need = null) => {
    if (need) {
      setEditingId(need.id);
      setNewNeed({ type: need.type, description: need.description, amount: need.amount, zakatEligible: Boolean(need.zakatEligible) });
    } else {
      setEditingId(null);
      setNewNeed({ type: 'General Fund', description: '', amount: '', zakatEligible: false });
    }
    setIsModalOpen(true);
  };

  const handleSaveNeed = async (e) => {
    e.preventDefault();
    try {
      if (editingId) {
        await updateNeed(editingId, {
          type: newNeed.type,
          description: newNeed.description,
          amount: Number(newNeed.amount),
          zakatEligible: newNeed.zakatEligible
        });
        showToast('Donation need updated successfully!', 'success');
      } else {
        await addNeed({
          type: newNeed.type,
          description: newNeed.description,
          amount: Number(newNeed.amount),
          zakatEligible: newNeed.zakatEligible
        });
        showToast('Donation need posted successfully!', 'success');
      }
      setIsModalOpen(false);
      setNewNeed({ type: 'General Fund', description: '', amount: '', zakatEligible: false });
      setEditingId(null);
    } catch (err) {
      showToast('Error: ' + err.message, 'error');
    }
  };

  const handleDeleteNeed = async (id) => {
    if (!window.confirm("Are you sure you want to delete this Need?")) return;
    try {
      await deleteNeed(id);
      showToast('Need deleted successfully.', 'success');
    } catch (err) {
      showToast('Error: ' + err.message, 'error');
    }
  };

  const handleDeleteDonation = async (id) => {
    if (!window.confirm("Are you sure you want to delete this donation record?")) return;
    try {
      await deleteDonation(id);
      showToast('Donation record deleted.', 'success');
    } catch (err) {
      showToast('Error: ' + err.message, 'error');
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', marginBottom: '0.25rem' }}>Zakat & Donation Management</h1>
          <p style={{ color: 'var(--text-muted)' }}>Post student needs and track transparent donations.</p>
        </div>
        <button className="btn btn-accent" onClick={() => handleOpenModal()}>
          <PlusCircle size={18} /> Post New Need
        </button>
      </div>

      <div className="glass-card" style={{marginBottom:'1.5rem'}}><div style={{position:'relative'}}><Search size={18} style={{position:'absolute',left:'1rem',top:'50%',transform:'translateY(-50%)',color:'var(--text-muted)'}}/><input className="input-field" style={{margin:0,width:'100%',paddingLeft:'2.6rem'}} value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search needs, donors, references, categories, or statuses"/></div></div>

      {isModalOpen && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.7)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="glass-card animate-fade-in" style={{ width: '100%', maxWidth: '500px', padding: '2rem' }}>
            <h2 style={{ marginBottom: '1.5rem' }}>{editingId ? 'Edit Donation Need' : 'Post New Donation Need'}</h2>
            <form onSubmit={handleSaveNeed} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label className="input-label">Need Type</label>
                <select className="input-field" value={newNeed.type} onChange={e => setNewNeed({...newNeed, type: e.target.value})}>
                  <option value="General Fund">General Fund</option>
                  <option value="Zakat Assistance">Zakat Assistance</option>
                  <option value="Sadaqah Support">Sadaqah Support</option>
                  <option value="Fitrana Distribution">Fitrana Distribution</option>
                  <option value="Education / Fee Assistance">Education / Fee Assistance</option>
                  <option value="Utility Bills">Utility Bills</option>
                  <option value="Student Books">Student Books</option>
                  <option value="Food/Ration">Food/Ration</option>
                  <option value="Hostel Maintenance">Hostel Maintenance</option>
                </select>
              </div>
              <div>
                <label className="input-label">Description</label>
                <textarea className="input-field" required rows="3" value={newNeed.description} onChange={e => setNewNeed({...newNeed, description: e.target.value})} placeholder="Describe the need..."></textarea>
              </div>
              <div>
                <label className="input-label">Goal Amount (Rs.)</label>
                <input type="number" className="input-field" required min="100" max="100000000" step="1" value={newNeed.amount} onChange={e => setNewNeed({...newNeed, amount: e.target.value})} placeholder="e.g. 5000" />
              </div>
              <label style={{ display: 'flex', gap: '0.65rem', alignItems: 'flex-start', padding: '0.85rem', borderRadius: '8px', background: 'rgba(0,121,107,0.08)', cursor: 'pointer' }}><input type="checkbox" checked={newNeed.zakatEligible} onChange={(event) => setNewNeed({ ...newNeed, zakatEligible: event.target.checked })} style={{ marginTop: '0.2rem' }} /><span><strong style={{ display: 'block', fontSize: '0.85rem' }}>Verified as Zakat eligible</strong><small style={{ color: 'var(--text-muted)' }}>Enable only after confirming the recipient and purpose are eligible.</small></span></label>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '1rem' }}>
                <button type="button" className="btn btn-glass" onClick={() => setIsModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-accent">{editingId ? 'Save Changes' : 'Post Need'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem' }}>
        {filteredNeeds.map((need) => {
          const progress = Math.min(100, (need.collected / need.amount) * 100);
          return (
            <div key={need.id} className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <span className={`badge ${
                  need.status === 'Completed' ? 'badge-success' : 
                  need.status === 'In Progress' ? 'badge-info' : 'badge-warning'
                }`}>
                  {need.status === 'Completed' ? <CheckCircle size={12} style={{ marginRight: '4px' }}/> : 
                   need.status === 'Pending' ? <Clock size={12} style={{ marginRight: '4px' }}/> : null}
                  {need.status}
                </span>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button onClick={() => handleOpenModal(need)} style={{ background: 'transparent', border: 'none', color: 'var(--accent)', cursor: 'pointer', padding: '0.25rem' }} title="Edit Need">
                    <Edit size={16} />
                  </button>
                  <button onClick={() => handleDeleteNeed(need.id)} style={{ background: 'transparent', border: 'none', color: 'var(--danger)', cursor: 'pointer', padding: '0.25rem' }} title="Delete Need">
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
              
              <div>
                <h3 style={{ fontSize: '1.1rem', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <HeartHandshake size={18} color="var(--accent)" />
                  {need.type}
                </h3>
                {need.zakatEligible && <span className="badge badge-success" style={{ marginBottom: '0.5rem' }}>Zakat Eligible</span>}
                <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>{need.description}</p>
              </div>

              <div style={{ marginTop: 'auto', paddingTop: '1rem', borderTop: '1px solid var(--border-glass)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem', marginBottom: '0.5rem' }}>
                  <span><span style={{ color: 'var(--success)' }}>Rs. {need.collected}</span> collected</span>
                  <span style={{ color: 'var(--text-muted)' }}>Goal: Rs. {need.amount}</span>
                </div>
                
                {/* Progress Bar */}
                <div style={{ width: '100%', height: '8px', background: 'rgba(255,255,255,0.1)', borderRadius: '4px', overflow: 'hidden' }}>
                  <div style={{ 
                    height: '100%', 
                    width: `${progress}%`, 
                    background: need.status === 'Completed' ? 'var(--success)' : 'linear-gradient(90deg, var(--accent), var(--accent-light))',
                    transition: 'width 1s ease'
                  }}></div>
                </div>
              </div>
            </div>
          );
        })}
        {filteredNeeds.length === 0 && (
          <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
            <p>No active needs posted.</p>
          </div>
        )}
      </div>

      <div className="glass-card" style={{ marginTop: '2rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}><Package size={20} color="var(--primary)" /><div><h3>Goods Donation Collection</h3><p style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>Schedule, receive and distribute clothes, footwear, ration and household goods.</p></div></div>
        <div style={{ overflowX: 'auto' }}><table style={{ width: '100%', borderCollapse: 'collapse' }}><thead><tr style={{ borderBottom: '1px solid var(--border-glass)' }}><th style={{ padding: '0.75rem', textAlign: 'left' }}>Reference / Donor</th><th style={{ padding: '0.75rem', textAlign: 'left' }}>Category & Items</th><th style={{ padding: '0.75rem', textAlign: 'left' }}>Collection</th><th style={{ padding: '0.75rem', textAlign: 'left' }}>Status</th></tr></thead><tbody>{inKindDonations.map((donation) => <tr key={donation.id} style={{ borderBottom: '1px solid var(--border-glass)' }}><td style={{ padding: '0.75rem' }}><strong>{donation.reference}</strong><div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>{donation.donorName}<br />{donation.phone}</div></td><td style={{ padding: '0.75rem' }}><span className="badge badge-info">{donation.category}</span><div style={{ marginTop: '0.4rem', fontSize: '0.8rem' }}>{donation.items.map((item) => `${item.name}: ${item.quantity} ${item.unit}`).join(' · ')}</div></td><td style={{ padding: '0.75rem', fontSize: '0.8rem' }}><strong>{donation.preferredDate}</strong><div style={{ color: 'var(--text-muted)', maxWidth: 260 }}>{donation.pickupAddress}</div></td><td style={{ padding: '0.75rem' }}><select className="input-field" value={donation.status} onChange={async (event) => { try { await updateInKindStatus(donation.id, event.target.value); showToast('Collection status updated.', 'success'); } catch (error) { showToast(error.message, 'error'); } }}>{['Pledged','Scheduled','Received','Distributed','Cancelled'].map((status) => <option key={status}>{status}</option>)}</select></td></tr>)}{!inKindDonations.length && <tr><td colSpan="4" style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>No goods donations pledged yet.</td></tr>}</tbody></table></div>
      </div>

      {/* Admin Donation Ledger */}
      <div className="glass-card" style={{ marginTop: '2rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}>
          <Receipt size={20} color="var(--accent)" />
          <h3>Full Donation Ledger</h3>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-glass)' }}>
                <th style={{ padding: '0.75rem 1rem', color: 'var(--text-muted)', fontWeight: '500' }}>Project / Need</th>
                <th style={{ padding: '0.75rem 1rem', color: 'var(--text-muted)', fontWeight: '500' }}>Donor</th>
                <th style={{ padding: '0.75rem 1rem', color: 'var(--text-muted)', fontWeight: '500' }}>Donation Type</th>
                <th style={{ padding: '0.75rem 1rem', color: 'var(--text-muted)', fontWeight: '500' }}>Amount</th>
                <th style={{ padding: '0.75rem 1rem', color: 'var(--text-muted)', fontWeight: '500' }}>Date</th>
                <th style={{ padding: '0.75rem 1rem', color: 'var(--text-muted)', fontWeight: '500' }}>Status</th>
                <th style={{ padding: '0.75rem 1rem', color: 'var(--text-muted)', fontWeight: '500', textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredDonations.length > 0 ? [...filteredDonations].reverse().map(row => (
                <tr key={row.id} style={{ borderBottom: '1px solid var(--border-glass)' }}>
                  <td style={{ padding: '0.75rem 1rem', fontWeight: '500' }}>{row.need}</td>
                  <td style={{ padding: '0.75rem 1rem' }}>
                    <div style={{ fontSize: '0.875rem' }}>{row.donorName || 'Anonymous'}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{row.donorEmail || ''}</div>
                  </td>
                  <td style={{ padding: '0.75rem 1rem' }}><span className="badge badge-info">{row.donationKind || 'General Donation'}</span></td>
                  <td style={{ padding: '0.75rem 1rem', color: 'var(--accent)', fontWeight: '600' }}>Rs. {Number(row.amount).toLocaleString()}</td>
                  <td style={{ padding: '0.75rem 1rem', color: 'var(--text-muted)', fontSize: '0.875rem' }}>{row.date}</td>
                  <td style={{ padding: '0.75rem 1rem' }}>
                    <select className="input-field" value={row.status || 'Pledged'} onChange={async (event) => { try { await updateDonationStatus(row.id, event.target.value); showToast('Donation status updated.', 'success'); } catch (error) { showToast(error.message, 'error'); } }}>{['Pledged','Received','Delivered','Cancelled'].map((status) => <option key={status}>{status}</option>)}</select>
                  </td>
                  <td style={{ padding: '0.75rem 1rem', textAlign: 'right' }}>
                    <button onClick={() => handleDeleteDonation(row.id)} style={{ background: 'transparent', border: 'none', color: 'var(--danger)', cursor: 'pointer', padding: '0.25rem' }} title="Delete Record">
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              )) : (
                <tr><td colSpan="7" style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>No donations received yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
