import React, { useState } from 'react';
import { UserPlus, Edit, Trash2, Search, BookOpen } from 'lucide-react';
import { useData } from '../../contexts/DataContext';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { isStrongPassword, passwordPattern } from '../../utils/validation';
import PhoneInput from '../../components/PhoneInput';

export default function TeacherManagement() {
  const { allUsers, updateUser, deleteUser, courses } = useData();
  const { createTeacherAccount } = useAuth();
  const { showToast } = useToast();

  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [newTeacher, setNewTeacher] = useState({
    name: '', email: '', password: '', subject: '', phone: ''
  });

  const teachers = allUsers ? allUsers.filter(u => u.role === 'teacher') : [];
  const normalizedSearch = searchTerm.trim().toLowerCase();
  const filtered = teachers.filter(t =>
    [t.name, t.email, t.subject, t.phone].some((value) => String(value || '').toLowerCase().includes(normalizedSearch))
  );

  const handleOpenModal = (t = null) => {
    if (t) {
      setEditingId(t.id);
      setNewTeacher({ name: t.name || '', email: t.email || '', password: '', subject: t.subject || '', phone: t.phone || '' });
    } else {
      setEditingId(null);
      setNewTeacher({ name: '', email: '', password: '', subject: '', phone: '' });
    }
    setIsModalOpen(true);
  };

  const handleSaveTeacher = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      if (editingId) {
        // Update existing teacher (only metadata, not email/password for now)
        await updateUser(editingId, {
          name: newTeacher.name,
          subject: newTeacher.subject,
          phone: newTeacher.phone
        });
        showToast(`Teacher "${newTeacher.name}" updated successfully!`, 'success');
      } else {
        // Create new teacher
        if (!isStrongPassword(newTeacher.password)) {
          showToast('Password needs 8+ characters, uppercase, lowercase, number and special character.', 'error');
          setIsLoading(false);
          return;
        }
        const created = await createTeacherAccount(newTeacher.email, newTeacher.password, newTeacher.name, newTeacher.subject);
        if (newTeacher.phone) await updateUser(created.id, { phone: newTeacher.phone });
        showToast(`Teacher "${newTeacher.name}" created successfully!`, 'success');
      }
      setIsModalOpen(false);
      setEditingId(null);
    } catch (err) {
      showToast('Error saving teacher: ' + err.message, 'error');
    }
    setIsLoading(false);
  };

  const handleDelete = async (teacher) => {
    if (!window.confirm(`Delete teacher "${teacher.name}"? This cannot be undone.`)) return;
    try {
      await deleteUser(teacher.id);
      showToast('Teacher record removed.', 'success');
    } catch (err) {
      showToast('Error: ' + err.message, 'error');
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', marginBottom: '0.25rem' }}>Teacher Management</h1>
          <p style={{ color: 'var(--text-muted)' }}>Onboard teachers and manage their subject assignments.</p>
        </div>
        <button className="btn btn-primary" onClick={() => handleOpenModal()}>
          <UserPlus size={18} /> Add Teacher
        </button>
      </div>

      {/* Add/Edit Teacher Modal */}
      {isModalOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="glass-card animate-fade-in" style={{ width: '100%', maxWidth: '520px', padding: '2rem' }}>
            <h2 style={{ marginBottom: '1.5rem' }}>{editingId ? 'Edit Teacher Details' : 'Add New Teacher'}</h2>
            <form onSubmit={handleSaveTeacher} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label className="input-label">Full Name</label>
                <input type="text" className="input-field" required minLength="2" maxLength="120" value={newTeacher.name}
                  onChange={e => setNewTeacher({ ...newTeacher, name: e.target.value })} placeholder="e.g. Maulana Tariq Khan" />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label className="input-label">Email (Login ID)</label>
                  <input type="email" className="input-field" required maxLength="190" disabled={!!editingId} value={newTeacher.email}
                    onChange={e => setNewTeacher({ ...newTeacher, email: e.target.value })} />
                </div>
                {!editingId && (
                  <div>
                    <label className="input-label">Temp Password</label>
                    <input type="password" className="input-field" required minLength={8} pattern={passwordPattern} value={newTeacher.password}
                      onChange={e => setNewTeacher({ ...newTeacher, password: e.target.value })} placeholder="Example: Teacher@123" />
                    <small style={{ color: 'var(--text-muted)' }}>8+ characters with uppercase, lowercase, number and special character.</small>
                  </div>
                )}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label className="input-label">Subject / Specialty</label>
                  <select className="input-field" value={newTeacher.subject}
                    onChange={e => setNewTeacher({ ...newTeacher, subject: e.target.value })}>
                    <option value="">Select Subject</option>
                    {courses && courses.map(c => (
                      <option key={c.id} value={c.name}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="input-label">Phone (Optional)</label>
                  <PhoneInput value={newTeacher.phone}
                    onChange={(phone) => setNewTeacher({ ...newTeacher, phone })} placeholder="03001234567" />
                  <small style={{ color: 'var(--text-muted)' }}>03 is fixed. Enter the remaining 9 digits.</small>
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '1rem' }}>
                <button type="button" className="btn btn-glass" onClick={() => setIsModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={isLoading}>
                  {isLoading ? 'Saving...' : (editingId ? 'Update Details' : 'Create Account')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Search */}
      <div className="glass-card" style={{ marginBottom: '1.5rem' }}>
        <div style={{ position: 'relative' }}>
          <Search size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input type="text" className="input-field" placeholder="Search by name, email, or subject..."
            style={{ paddingLeft: '2.5rem', margin: 0, width: '100%' }}
            value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
        </div>
      </div>

      {/* Teacher Table */}
      <div className="glass-card">
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border-glass)' }}>
              <th style={{ padding: '1rem', color: 'var(--text-muted)', fontWeight: '500' }}>Name</th>
              <th style={{ padding: '1rem', color: 'var(--text-muted)', fontWeight: '500' }}>Email</th>
              <th style={{ padding: '1rem', color: 'var(--text-muted)', fontWeight: '500' }}>Subject</th>
              <th style={{ padding: '1rem', color: 'var(--text-muted)', fontWeight: '500' }}>Joined</th>
              <th style={{ padding: '1rem', color: 'var(--text-muted)', fontWeight: '500', textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(t => (
              <tr key={t.id} style={{ borderBottom: '1px solid var(--border-glass)' }}>
                <td style={{ padding: '1rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: 'var(--primary-dark)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.875rem', fontWeight: 'bold', flexShrink: 0 }}>
                      {t.name?.charAt(0)}
                    </div>
                    <span style={{ fontWeight: '500' }}>{t.name}</span>
                  </div>
                </td>
                <td style={{ padding: '1rem', color: 'var(--text-muted)' }}>{t.email}</td>
                <td style={{ padding: '1rem' }}>
                  {t.subject ? (
                    <span className="badge badge-info" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                      <BookOpen size={12} />{t.subject}
                    </span>
                  ) : <span style={{ color: 'var(--text-muted)' }}>—</span>}
                </td>
                <td style={{ padding: '1rem', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                  {t.createdAt ? new Date(t.createdAt).toLocaleDateString() : '—'}
                </td>
                <td style={{ padding: '1rem', textAlign: 'right' }}>
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                    <button onClick={() => handleOpenModal(t)} style={{ background: 'transparent', border: 'none', color: 'var(--accent)', cursor: 'pointer', padding: '0.25rem' }} title="Edit">
                      <Edit size={16} />
                    </button>
                    <button onClick={() => handleDelete(t)} style={{ background: 'transparent', border: 'none', color: 'var(--danger)', cursor: 'pointer', padding: '0.25rem' }} title="Remove">
                      <Trash2 size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr><td colSpan="5" style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                No teachers found. Click "Add Teacher" to onboard staff.
              </td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
