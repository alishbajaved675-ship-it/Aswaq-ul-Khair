import React, { useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { User, Lock, Settings as SettingsIcon, Shield } from 'lucide-react';
import { api } from '../../services/api';
import PasswordChecklist from '../../components/PasswordChecklist';
import PhoneInput from '../../components/PhoneInput';
import { isStrongPassword, passwordPattern } from '../../utils/validation';

export default function Settings() {
  const { user, role, updateProfile, changePassword } = useAuth();
  const { showToast } = useToast();
  
  const [activeTab, setActiveTab] = useState('profile');
  
  // Profile State
  const [profilePhone, setProfilePhone] = useState(user?.phone || '');
  
  // Password State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // App Settings (Admin only)
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [academicYear, setAcademicYear] = useState('2025-2026');

  useEffect(() => {
    if (role !== 'admin') return;
    api('/settings').then((settings) => {
      setMaintenanceMode(Boolean(settings.maintenanceMode));
      setAcademicYear(settings.academicYear || '2025-2026');
    }).catch(() => {});
  }, [role]);

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    try {
      await updateProfile(profilePhone);
      showToast('Phone number updated successfully!', 'success');
    } catch {
      showToast('Failed to update profile.', 'error');
    }
  };

  const handleUpdatePassword = async (e) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      showToast('New passwords do not match!', 'error');
      return;
    }
    if (!isStrongPassword(newPassword)) {
      showToast('Please meet every password requirement.', 'error');
      return;
    }
    try {
      await changePassword(currentPassword, newPassword);
      showToast('Password updated successfully!', 'success');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch {
      showToast('Failed to update password.', 'error');
    }
  };

  const handleSaveAppSettings = async (e) => {
    e.preventDefault();
    try {
      await api('/settings', { method: 'PUT', body: { maintenanceMode, academicYear } });
      showToast('App settings saved globally.', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to save app settings.', 'error');
    }
  };

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '2rem' }}>
        <SettingsIcon size={28} color="var(--primary)" />
        <div>
          <h1 style={{ fontSize: '1.5rem', marginBottom: '0.25rem' }}>Account Settings</h1>
          <p style={{ color: 'var(--text-muted)' }}>Manage your personal profile and security preferences.</p>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '1rem', borderBottom: '1px solid var(--border-glass)', marginBottom: '2rem' }}>
        <button 
          className={`nav-link ${activeTab === 'profile' ? 'active' : ''}`}
          onClick={() => setActiveTab('profile')}
          style={{ background: 'none', border: 'none', padding: '0.75rem 1rem', cursor: 'pointer', color: activeTab === 'profile' ? 'var(--primary)' : 'var(--text-muted)', borderBottom: activeTab === 'profile' ? '2px solid var(--primary)' : '2px solid transparent' }}
        >
          <User size={18} /> Profile
        </button>
        <button 
          className={`nav-link ${activeTab === 'security' ? 'active' : ''}`}
          onClick={() => setActiveTab('security')}
          style={{ background: 'none', border: 'none', padding: '0.75rem 1rem', cursor: 'pointer', color: activeTab === 'security' ? 'var(--primary)' : 'var(--text-muted)', borderBottom: activeTab === 'security' ? '2px solid var(--primary)' : '2px solid transparent' }}
        >
          <Lock size={18} /> Security
        </button>
        {role === 'admin' && (
          <button 
            className={`nav-link ${activeTab === 'app' ? 'active' : ''}`}
            onClick={() => setActiveTab('app')}
            style={{ background: 'none', border: 'none', padding: '0.75rem 1rem', cursor: 'pointer', color: activeTab === 'app' ? 'var(--primary)' : 'var(--text-muted)', borderBottom: activeTab === 'app' ? '2px solid var(--primary)' : '2px solid transparent' }}
          >
            <Shield size={18} /> App Settings
          </button>
        )}
      </div>

      {/* Tab Content */}
      {activeTab === 'profile' && (
        <div className="glass-card animate-fade-in">
          <h3 style={{ marginBottom: '1.5rem' }}>Personal Information</h3>
          <form onSubmit={handleUpdateProfile} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div>
                <label className="input-label">Full Name</label>
                <input type="text" className="input-field" value={user?.displayName || user?.name || ''} disabled />
              </div>
              <div>
                <label className="input-label">Email Address (Read-only)</label>
                <input type="email" className="input-field" disabled value={user?.email || ''} />
              </div>
            </div>
            <div>
              <label className="input-label">Phone Number</label>
              <PhoneInput value={profilePhone} onChange={setProfilePhone} placeholder="e.g. 03001234567" />
              <small style={{ color: 'var(--text-muted)' }}>03 is fixed. Enter the remaining 9 digits.</small>
            </div>
            <div>
              <label className="input-label">Your Role</label>
              <input type="text" className="input-field" disabled value={role ? role.charAt(0).toUpperCase() + role.slice(1) : ''} />
            </div>
            <div style={{ marginTop: '1rem', display: 'flex', justifyContent: 'flex-end' }}>
              <button type="submit" className="btn btn-primary">Save Phone Number</button>
            </div>
          </form>
        </div>
      )}

      {activeTab === 'security' && (
        <div className="glass-card animate-fade-in">
          <h3 style={{ marginBottom: '1.5rem' }}>Change Password</h3>
          <form onSubmit={handleUpdatePassword} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div>
              <label className="input-label">Current Password</label>
              <input type="password" className="input-field" required value={currentPassword} onChange={e => setCurrentPassword(e.target.value)} />
            </div>
            <div>
              <label className="input-label">New Password</label>
              <input type="password" className="input-field" required value={newPassword} onChange={e => setNewPassword(e.target.value)} minLength={8} pattern={passwordPattern} />
              <PasswordChecklist password={newPassword} />
            </div>
            <div>
              <label className="input-label">Confirm New Password</label>
              <input type="password" className="input-field" required value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} minLength={8} pattern={passwordPattern} />
            </div>
            <div style={{ marginTop: '1rem', display: 'flex', justifyContent: 'flex-end' }}>
              <button type="submit" className="btn btn-accent">Update Password</button>
            </div>
          </form>
        </div>
      )}

      {activeTab === 'app' && role === 'admin' && (
        <div className="glass-card animate-fade-in">
          <h3 style={{ marginBottom: '1.5rem' }}>Global Application Settings</h3>
          <form onSubmit={handleSaveAppSettings} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div>
              <label className="input-label">Current Academic Year</label>
              <select className="input-field" value={academicYear} onChange={e => setAcademicYear(e.target.value)}>
                <option value="2024-2025">2024 - 2025</option>
                <option value="2025-2026">2025 - 2026</option>
                <option value="2026-2027">2026 - 2027</option>
              </select>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1rem', background: 'rgba(255,255,255,0.05)', borderRadius: 'var(--radius-sm)' }}>
              <input 
                type="checkbox" 
                id="maintenance" 
                checked={maintenanceMode} 
                onChange={e => setMaintenanceMode(e.target.checked)} 
                style={{ width: '20px', height: '20px', cursor: 'pointer' }}
              />
              <label htmlFor="maintenance" style={{ cursor: 'pointer', flex: 1 }}>
                <div style={{ fontWeight: '600' }}>Maintenance Mode</div>
                <div style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>Display a "System under maintenance" message to all non-admin users.</div>
              </label>
            </div>
            <div style={{ marginTop: '1rem', display: 'flex', justifyContent: 'flex-end' }}>
              <button type="submit" className="btn btn-primary">Save App Settings</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
