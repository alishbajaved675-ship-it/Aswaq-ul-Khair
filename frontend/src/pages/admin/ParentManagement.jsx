import React, { useState } from 'react';
import { Users, Search, Shield, ShieldCheck, ChevronDown, ChevronUp, Edit, Trash2, Link, UserPlus } from 'lucide-react';
import { useData } from '../../contexts/DataContext';
import { useToast } from '../../contexts/ToastContext';
import { passwordPattern } from '../../utils/validation';
import { useAuth } from '../../contexts/AuthContext';
import PhoneInput from '../../components/PhoneInput';
import ViewportModal from '../../components/ViewportModal';

export default function ParentManagement() {
  const { allUsers, students, updateUser, deleteUser, updateStudent, refresh } = useData();
  const { createParentAccount } = useAuth();
  const { showToast } = useToast();
  
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedParent, setExpandedParent] = useState(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingParent, setEditingParent] = useState(null);
  
  const [isLinkModalOpen, setIsLinkModalOpen] = useState(false);
  const [linkingParent, setLinkingParent] = useState(null);
  const [selectedStudentToLink, setSelectedStudentToLink] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newParent, setNewParent] = useState({ name: '', email: '', password: '', phone: '', studentId: '' });

  const parents = allUsers ? allUsers.filter(u => u.role === 'parent') : [];
  const filtered = parents.filter(p =>
    p.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getLinkedChildren = (parentUid) => {
    return students ? students.filter(s => s.parentId === parentUid) : [];
  };

  const handleToggleVerify = async (parent) => {
    try {
      const newStatus = parent.verified ? false : true;
      await updateUser(parent.id, { verified: newStatus });
      showToast(`Parent ${newStatus ? 'verified' : 'unverified'} successfully.`, 'success');
    } catch (err) {
      showToast('Error updating parent: ' + err.message, 'error');
    }
  };

  const handleDelete = async (parent) => {
    if (!window.confirm(`Delete parent "${parent.name}"? This cannot be undone.`)) return;
    try {
      // Unlink children first
      const children = getLinkedChildren(parent.id);
      for (const child of children) {
        await updateStudent(child.id, { parentId: '' });
      }
      await deleteUser(parent.id);
      showToast('Parent record removed.', 'success');
    } catch (err) {
      showToast('Error: ' + err.message, 'error');
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    try {
      await updateUser(editingParent.id, {
        name: editingParent.name,
        phone: editingParent.phone || ''
      });
      setIsEditModalOpen(false);
      showToast('Parent details updated.', 'success');
    } catch (err) {
      showToast('Error: ' + err.message, 'error');
    }
  };

  const handleLinkStudent = async (e) => {
    e.preventDefault();
    if (!selectedStudentToLink) return;
    try {
      await updateStudent(selectedStudentToLink, { parentId: linkingParent.id });
      setIsLinkModalOpen(false);
      setSelectedStudentToLink('');
      showToast('Student linked to parent successfully.', 'success');
    } catch (err) {
      showToast('Error: ' + err.message, 'error');
    }
  };

  const handleAddParent = async (e) => {
    e.preventDefault();
    try {
      const created = await createParentAccount(newParent.email, newParent.password, newParent.name);
      if (newParent.phone) await updateUser(created.id, { name: newParent.name, phone: newParent.phone });
      if (newParent.studentId) await updateStudent(newParent.studentId, { parentId: created.id, guardian: newParent.name });
      await refresh(['allUsers', 'students']);
      setNewParent({ name: '', email: '', password: '', phone: '', studentId: '' });
      setIsAddModalOpen(false);
      showToast('Parent account created and linked successfully.', 'success');
    } catch (err) {
      showToast('Unable to create parent: ' + err.message, 'error');
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', marginBottom: '0.25rem' }}>Parent Management</h1>
          <p style={{ color: 'var(--text-muted)' }}>
            View registered parents, verify accounts, and seamlessly link students.
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div className="glass-card" style={{ padding: '0.75rem 1.5rem', textAlign: 'center' }}>
            <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--primary)' }}>{parents.length}</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Registered Parents</div>
          </div>
          <button className="btn btn-primary" onClick={() => setIsAddModalOpen(true)}><UserPlus size={18} /> Add Parent</button>
        </div>
      </div>

      <div className="glass-card" style={{ marginBottom: '1.5rem' }}>
        <div style={{ position: 'relative' }}>
          <Search size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input type="text" className="input-field" placeholder="Search by name or email..."
            style={{ paddingLeft: '2.5rem', margin: 0, width: '100%' }}
            value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {filtered.map(parent => {
          const children = getLinkedChildren(parent.id || parent.uid);
          const isExpanded = expandedParent === parent.id;
          return (
            <div key={parent.id} className="glass-card" style={{ padding: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                <div style={{ width: '44px', height: '44px', borderRadius: '50%', background: 'var(--primary-dark)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1rem', fontWeight: 'bold', flexShrink: 0 }}>
                  {parent.name?.charAt(0)}
                </div>

                <div style={{ flex: 1, minWidth: '200px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                    <span style={{ fontWeight: '600' }}>{parent.name}</span>
                    {parent.verified
                      ? <span className="badge badge-success" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.7rem' }}><ShieldCheck size={11} />Verified</span>
                      : <span className="badge badge-warning" style={{ fontSize: '0.7rem' }}>Unverified</span>
                    }
                  </div>
                  <div style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>{parent.email} {parent.phone && `• ${parent.phone}`}</div>
                </div>

                <div style={{ textAlign: 'center', minWidth: '80px' }}>
                  <div style={{ fontSize: '1.25rem', fontWeight: 'bold', color: children.length > 0 ? 'var(--success)' : 'var(--text-muted)' }}>
                    {children.length}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    {children.length === 1 ? 'Child' : 'Children'}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button
                    onClick={() => handleToggleVerify(parent)}
                    className={`btn ${parent.verified ? 'btn-glass' : 'btn-primary'}`}
                    style={{ padding: '0.5rem 0.75rem', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                    <Shield size={14} />{parent.verified ? 'Unverify' : 'Verify'}
                  </button>
                  <button
                    onClick={() => setExpandedParent(isExpanded ? null : parent.id)}
                    style={{ background: 'transparent', border: '1px solid var(--border-glass)', borderRadius: 'var(--radius-sm)', color: 'var(--text-muted)', cursor: 'pointer', padding: '0.5rem 0.75rem', display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.8rem' }}>
                    {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />} Link / View
                  </button>
                  <button onClick={() => { setEditingParent(parent); setIsEditModalOpen(true); }} style={{ background: 'transparent', border: 'none', color: 'var(--accent)', cursor: 'pointer', padding: '0.25rem' }} title="Edit">
                    <Edit size={16} />
                  </button>
                  <button onClick={() => handleDelete(parent)} style={{ background: 'transparent', border: 'none', color: 'var(--danger)', cursor: 'pointer', padding: '0.25rem' }} title="Delete">
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>

              {isExpanded && (
                <div style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid var(--border-glass)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                    <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>Linked Students</div>
                    <button 
                      onClick={() => { setLinkingParent(parent); setIsLinkModalOpen(true); }}
                      className="btn btn-primary" style={{ padding: '0.4rem 0.75rem', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                      <Link size={14} /> Link a Student
                    </button>
                  </div>
                  
                  {children.length > 0 ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      {children.map(child => (
                        <div key={child.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255,255,255,0.03)', padding: '0.75rem 1rem', borderRadius: 'var(--radius-sm)' }}>
                          <div>
                            <div style={{ fontWeight: '500' }}>{child.name}</div>
                            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{child.class} · ID: {child.id}</div>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                            <span className={`badge ${child.status === 'Active' ? 'badge-success' : 'badge-warning'}`}>{child.status}</span>
                            <button 
                              onClick={async () => {
                                if(window.confirm(`Unlink ${child.name}?`)) {
                                  await updateStudent(child.id, { parentId: '' });
                                  showToast('Student unlinked.', 'success');
                                }
                              }}
                              style={{ background: 'transparent', border: 'none', color: 'var(--danger)', cursor: 'pointer', fontSize: '0.75rem' }}>
                              Unlink
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div style={{ padding: '1rem', textAlign: 'center', background: 'rgba(255,255,255,0.02)', borderRadius: 'var(--radius-sm)', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                      No students linked to this parent yet.
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
        {filtered.length === 0 && (
          <div className="glass-card" style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
            <Users size={40} style={{ opacity: 0.3, marginBottom: '1rem' }} />
            <p>No parents found.</p>
          </div>
        )}
      </div>

      {/* Edit Parent Modal */}
      {isAddModalOpen && (
        <ViewportModal onClose={() => setIsAddModalOpen(false)}>
          <div className="glass-card viewport-modal-panel" style={{ maxWidth: '460px', padding: '2rem' }}>
            <h2 style={{ marginBottom: '1.5rem' }}>Add Parent Account</h2>
            <form onSubmit={handleAddParent} style={{ display: 'grid', gap: '1rem' }}>
              <div><label className="input-label">Full Name</label><input className="input-field" required value={newParent.name} onChange={(e) => setNewParent({ ...newParent, name: e.target.value })} /></div>
              <div><label className="input-label">Email</label><input type="email" className="input-field" required value={newParent.email} onChange={(e) => setNewParent({ ...newParent, email: e.target.value })} /></div>
              <div><label className="input-label">Temporary Password</label><input type="password" minLength="8" pattern={passwordPattern} title="Use uppercase, lowercase, number and special character" className="input-field" required value={newParent.password} onChange={(e) => setNewParent({ ...newParent, password: e.target.value })} /><small style={{ color: 'var(--text-muted)' }}>8+ characters with uppercase, lowercase, number and special character.</small></div>
              <div><label className="input-label">Phone</label><PhoneInput value={newParent.phone} onChange={(phone) => setNewParent({ ...newParent, phone })} placeholder="03001234567" /><small style={{ color: 'var(--text-muted)' }}>03 is fixed. Enter the remaining 9 digits.</small></div>
              <div><label className="input-label">Link Child Now (Optional)</label><select className="input-field" value={newParent.studentId} onChange={(e) => setNewParent({ ...newParent, studentId: e.target.value })}><option value="">Link later</option>{students.map((student) => <option key={student.id} value={student.id}>{student.name} ({student.id})</option>)}</select></div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}><button type="button" className="btn btn-glass" onClick={() => setIsAddModalOpen(false)}>Cancel</button><button className="btn btn-primary">Create & Link Parent</button></div>
            </form>
          </div>
        </ViewportModal>
      )}

      {/* Edit Parent Modal */}
      {isEditModalOpen && (
        <ViewportModal onClose={() => setIsEditModalOpen(false)}>
          <div className="glass-card viewport-modal-panel" style={{ maxWidth: '400px', padding: '2rem' }}>
            <h2 style={{ marginBottom: '1.5rem' }}>Edit Parent</h2>
            <form onSubmit={handleSaveEdit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label className="input-label">Full Name</label>
                <input type="text" className="input-field" required value={editingParent.name} onChange={e => setEditingParent({...editingParent, name: e.target.value})} />
              </div>
              <div>
                <label className="input-label">Email (Read Only)</label>
                <input type="email" className="input-field" disabled value={editingParent.email} />
              </div>
              <div>
                <label className="input-label">Phone Number</label>
                <PhoneInput value={editingParent.phone || ''} onChange={(phone) => setEditingParent({...editingParent, phone})} placeholder="03001234567" />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '1rem' }}>
                <button type="button" className="btn btn-glass" onClick={() => setIsEditModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save Changes</button>
              </div>
            </form>
          </div>
        </ViewportModal>
      )}

      {/* Link Student Modal */}
      {isLinkModalOpen && (
        <ViewportModal onClose={() => setIsLinkModalOpen(false)}>
          <div className="glass-card viewport-modal-panel" style={{ maxWidth: '400px', padding: '2rem' }}>
            <h2 style={{ marginBottom: '1.5rem' }}>Link Student</h2>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
              Linking student to parent: <strong style={{ color: 'var(--text)' }}>{linkingParent?.name}</strong>
            </p>
            <form onSubmit={handleLinkStudent} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label className="input-label">Select Student</label>
                <select className="input-field" required value={selectedStudentToLink} onChange={e => setSelectedStudentToLink(e.target.value)}>
                  <option value="" disabled>Choose a student...</option>
                  {students && students.map(s => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.class}) {s.parentId ? '- Already Linked' : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '1rem' }}>
                <button type="button" className="btn btn-glass" onClick={() => setIsLinkModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Link Student</button>
              </div>
            </form>
          </div>
        </ViewportModal>
      )}
    </div>
  );
}
