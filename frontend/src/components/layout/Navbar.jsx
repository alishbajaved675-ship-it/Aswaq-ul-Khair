import React, { useState } from 'react';
import { Menu, Bell, User, LogOut, Check, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useData } from '../../contexts/DataContext';

export default function Navbar({ toggleSidebar }) {
  const { logout, role, user } = useAuth();
  const { announcements } = useData();
  const [showNotifications, setShowNotifications] = useState(false);
  const [readIds, setReadIds] = useState(() => JSON.parse(localStorage.getItem('aswaq_read_notifications') || '[]'));
  const notifications = announcements.map((item) => ({ id: item.id, title: item.title || 'Notification', message: item.text, time: item.date, read: readIds.includes(item.id), type: item.type || 'info' }));
  const unreadCount = notifications.filter((item) => !item.read).length;
  const markAllAsRead = () => {
    const ids = notifications.map((item) => item.id);
    setReadIds(ids);
    localStorage.setItem('aswaq_read_notifications', JSON.stringify(ids));
  };

  const handleLogout = async () => {
    try {
      await logout();
    } catch (err) {
      console.error("Logout failed:", err);
    }
  };

  return (
    <header className={role === 'donor' ? 'donor-navbar' : ''} style={{ 
      height: '70px', 
      background: 'var(--surface-card)', 
      backdropFilter: 'blur(10px)',
      borderBottom: '1px solid var(--border-glass)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '0 1.5rem',
      zIndex: 50,
      position: 'relative'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
        <button 
          onClick={toggleSidebar}
          style={{ 
            background: 'transparent', 
            border: 'none', 
            color: 'var(--text)', 
            cursor: 'pointer',
            padding: '0.5rem',
            borderRadius: 'var(--radius-sm)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
          onMouseOver={(e) => e.currentTarget.style.background = 'rgba(0,121,107,0.08)'}
          onMouseOut={(e) => e.currentTarget.style.background = 'transparent'}
        >
          <Menu size={24} />
        </button>
        {role === 'donor' && <div className="donor-navbar-title"><span>Donation Portal</span><small><ShieldCheck size={13} /> Secure donor account</small></div>}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', position: 'relative' }}>
        <button 
          onClick={() => setShowNotifications(!showNotifications)}
          style={{ background: 'transparent', border: 'none', color: 'var(--text)', cursor: 'pointer', position: 'relative' }}
        >
          <Bell size={20} />
          {unreadCount > 0 && (
            <span style={{ 
              position: 'absolute', top: '-4px', right: '-4px', background: 'var(--danger)', 
              width: '14px', height: '14px', borderRadius: '50%', fontSize: '9px', fontWeight: 'bold',
              display: 'flex', alignItems: 'center', justifyContent: 'center'
            }}>
              {unreadCount}
            </span>
          )}
        </button>

        {showNotifications && (
          <div className="glass-card animate-fade-in" style={{ 
            position: 'absolute', top: '50px', right: '150px', width: '320px', padding: '1rem', 
            zIndex: 100, display: 'flex', flexDirection: 'column', gap: '0.5rem',
            background: 'var(--surface-2)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
              <h4 style={{ margin: 0 }}>Notifications</h4>
              {unreadCount > 0 && (
                <button onClick={markAllAsRead} style={{ background: 'none', border: 'none', color: 'var(--primary)', cursor: 'pointer', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                  <Check size={12} /> Mark all read
                </button>
              )}
            </div>
            <div style={{ maxHeight: '300px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {notifications.map(n => (
                <div key={n.id} style={{ padding: '0.75rem', borderRadius: 'var(--radius-sm)', background: n.read ? 'transparent' : 'rgba(255,255,255,0.05)', borderLeft: `2px solid var(--${n.type})` }}>
                  <h5 style={{ fontSize: '0.875rem', marginBottom: '0.25rem' }}>{n.title}</h5>
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{n.message}</p>
                  <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', marginTop: '0.25rem', display: 'block' }}>{n.time}</span>
                </div>
              ))}
              {notifications.length === 0 && <p style={{ padding: '0.75rem', color: 'var(--text-muted)', fontSize: '0.8rem' }}>No notifications.</p>}
            </div>
          </div>
        )}
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', borderLeft: '1px solid var(--border-glass)', paddingLeft: '1.5rem' }}>
          <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: 'var(--primary-dark)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <User size={18} color="var(--accent)" />
          </div>
          {role === 'donor' && <div className="donor-navbar-user"><strong>{user?.name || 'Donor'}</strong><span>Verified donor account</span></div>}
          
          <button 
            onClick={handleLogout}
            style={{ background: 'transparent', border: 'none', color: 'var(--danger)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem' }}
          >
            <LogOut size={16} />
            Logout
          </button>
        </div>
      </div>
    </header>
  );
}
