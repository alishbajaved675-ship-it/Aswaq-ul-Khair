import React, { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../services/api';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [role, setRole] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const clearSession = () => { localStorage.removeItem('aswaq_token'); setUser(null); setRole(null); };

  useEffect(() => {
    const restore = async () => {
      if (!localStorage.getItem('aswaq_token')) return setLoading(false);
      try { const data = await api('/auth/me'); setUser(data.user); setRole(data.user.role); }
      catch { clearSession(); }
      finally { setLoading(false); }
    };
    restore();
    const unauthorized = () => clearSession();
    window.addEventListener('aswaq:unauthorized', unauthorized);
    return () => window.removeEventListener('aswaq:unauthorized', unauthorized);
  }, []);

  const acceptSession = (data) => { localStorage.setItem('aswaq_token', data.token); setUser(data.user); setRole(data.user.role); return { user: data.user, role: data.user.role }; };
  const login = async (email, password) => { setError(null); return acceptSession(await api('/auth/login', { method: 'POST', body: { email, password } })); };
  const logout = async () => clearSession();
  const resetPassword = (email) => api('/auth/forgot-password', { method: 'POST', body: { email } });
  const registerUser = async (email, password, name, selectedRole) => acceptSession(await api('/auth/register', { method: 'POST', body: { email, password, name, role: selectedRole } }));
  const createStudentAccount = async (email, password, studentName) => api('/users', { method: 'POST', body: { email, password, name: studentName, role: 'student' } });
  const createTeacherAccount = async (email, password, teacherName, subject) => api('/users', { method: 'POST', body: { email, password, name: teacherName, subject, role: 'teacher' } });
  const createParentAccount = async (email, password, parentName) => api('/users', { method: 'POST', body: { email, password, name: parentName, role: 'parent' } });
  const createDonorAccount = async (email, password, donorName) => api('/users', { method: 'POST', body: { email, password, name: donorName, role: 'donor' } });
  const updateProfile = async (phone) => { const data = await api('/users/me', { method: 'PUT', body: { phone } }); setUser(data.user); return data.user; };
  const changePassword = (currentPassword, newPassword) => api('/auth/password', { method: 'PUT', body: { currentPassword, newPassword } });

  return <AuthContext.Provider value={{ user, role, loading, error, login, logout, resetPassword, registerUser, createStudentAccount, createTeacherAccount, createParentAccount, createDonorAccount, updateProfile, changePassword, isMock: false }}>{!loading && children}</AuthContext.Provider>;
}
