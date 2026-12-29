import React, { useState } from 'react';
import { Edit, HandHeart, Search, Trash2, UserPlus } from 'lucide-react';
import { useData } from '../../contexts/DataContext';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { passwordPattern } from '../../utils/validation';
import PhoneInput from '../../components/PhoneInput';

const blank = { name: '', email: '', password: '', phone: '' };

export default function DonorManagement() {
  const { allUsers, donations, updateUser, deleteUser, refresh } = useData();
  const { createDonorAccount } = useAuth();
  const { showToast } = useToast();
  const [search, setSearch] = useState('');
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState(null);
  const [open, setOpen] = useState(false);

  const donors = allUsers.filter((user) => user.role === 'donor');
  const term = search.trim().toLowerCase();
  const filtered = donors.filter((donor) => [donor.name, donor.email, donor.phone].some((value) => String(value || '').toLowerCase().includes(term)));
  const totals = donations.reduce((map, donation) => ({ ...map, [donation.userId]: (map[donation.userId] || 0) + Number(donation.amount || 0) }), {});

  const save = async (event) => {
    event.preventDefault();
    try {
      if (editing) await updateUser(editing.id, { name: form.name, phone: form.phone });
      else { await createDonorAccount(form.email, form.password, form.name); await refresh(['allUsers']); }
      setOpen(false); setEditing(null); setForm(blank);
      showToast(editing ? 'Donor updated.' : 'Donor account created.', 'success');
    } catch (error) { showToast(error.message || 'Unable to save donor.', 'error'); }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div><h1 style={{ fontSize: '1.5rem', marginBottom: '0.25rem' }}>Donor Management</h1><p style={{ color: 'var(--text-muted)' }}>Manage donor accounts and review their contribution totals.</p></div>
        <button className="btn btn-primary" onClick={() => { setEditing(null); setForm(blank); setOpen(true); }}><UserPlus size={18} /> Add Donor</button>
      </div>
      <div className="glass-card" style={{ marginBottom: '1.5rem', position: 'relative' }}>
        <Search size={18} style={{ position: 'absolute', left: '2rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
        <input className="input-field" style={{ margin: 0, paddingLeft: '2.5rem' }} value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search donors by name, email, or phone..." />
      </div>
      <div className="glass-card" style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}><thead><tr style={{ borderBottom: '1px solid var(--border-glass)' }}><th style={{ padding: '1rem', textAlign: 'left' }}>Donor</th><th style={{ padding: '1rem', textAlign: 'left' }}>Email</th><th style={{ padding: '1rem', textAlign: 'left' }}>Total Contributions</th><th style={{ padding: '1rem', textAlign: 'right' }}>Actions</th></tr></thead>
          <tbody>{filtered.map((donor) => <tr key={donor.id} style={{ borderBottom: '1px solid var(--border-glass)' }}><td style={{ padding: '1rem' }}><span style={{ display: 'inline-flex', gap: '0.5rem', alignItems: 'center' }}><HandHeart size={17} color="var(--accent)" />{donor.name}</span></td><td style={{ padding: '1rem', color: 'var(--text-muted)' }}>{donor.email}</td><td style={{ padding: '1rem', color: 'var(--accent)', fontWeight: 600 }}>Rs. {Number(totals[donor.id] || 0).toLocaleString()}</td><td style={{ padding: '1rem', textAlign: 'right' }}><button onClick={() => { setEditing(donor); setForm({ name: donor.name, email: donor.email, password: '', phone: donor.phone || '' }); setOpen(true); }} style={{ border: 0, background: 'transparent', color: 'var(--accent)', cursor: 'pointer', marginRight: '0.5rem' }}><Edit size={16} /></button><button onClick={async () => { if (window.confirm(`Deactivate ${donor.name}?`)) { await deleteUser(donor.id); showToast('Donor deactivated.', 'success'); } }} style={{ border: 0, background: 'transparent', color: 'var(--danger)', cursor: 'pointer' }}><Trash2 size={16} /></button></td></tr>)}</tbody>
        </table>
        {filtered.length === 0 && <p style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>No donors found.</p>}
      </div>
      {open && <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><div className="glass-card" style={{ width: '100%', maxWidth: '460px', padding: '2rem' }}><h2 style={{ marginBottom: '1.5rem' }}>{editing ? 'Edit Donor' : 'Add Donor'}</h2><form onSubmit={save} style={{ display: 'grid', gap: '1rem' }}><div><label className="input-label">Full Name</label><input className="input-field" required minLength="2" maxLength="120" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div><div><label className="input-label">Email</label><input type="email" maxLength="190" className="input-field" required disabled={Boolean(editing)} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>{!editing && <div><label className="input-label">Temporary Password</label><input type="password" minLength="8" maxLength="128" pattern={passwordPattern} title="Use uppercase, lowercase, number and special character" className="input-field" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /><small style={{ color: 'var(--text-muted)' }}>8+ characters with uppercase, lowercase, number and special character.</small></div>}<div><label className="input-label">Phone</label><PhoneInput value={form.phone} onChange={(phone) => setForm({ ...form, phone })} placeholder="03001234567" /><small style={{ color: 'var(--text-muted)' }}>03 is fixed. Enter the remaining 9 digits.</small></div><div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}><button type="button" className="btn btn-glass" onClick={() => setOpen(false)}>Cancel</button><button className="btn btn-primary">{editing ? 'Update Donor' : 'Create Donor'}</button></div></form></div></div>}
    </div>
  );
}
