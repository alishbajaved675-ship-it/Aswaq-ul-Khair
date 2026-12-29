import React, { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import Navbar from './Navbar';
import Sidebar from './Sidebar';
import { useAuth } from '../../contexts/AuthContext';

export default function Layout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const { role } = useAuth();
  const { pathname } = useLocation();
  const mainRef = useRef(null);

  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [pathname]);

  return (
    <div className={`flex h-screen overflow-hidden ${role === 'donor' ? 'donor-workspace' : ''}`} style={{ display: 'flex', height: '100vh', width: '100vw' }}>
      <Sidebar isOpen={sidebarOpen} setIsOpen={setSidebarOpen} />
      
      <div className="flex-1 flex flex-col relative" style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <Navbar toggleSidebar={() => setSidebarOpen(!sidebarOpen)} />
        
        <main ref={mainRef} className="flex-1 overflow-y-auto p-6" style={{ flex: 1, overflowY: 'auto', padding: role === 'donor' ? '1.75rem' : '1.5rem', scrollBehavior: 'auto' }}>
          <div className="max-w-7xl mx-auto w-full" style={{ maxWidth: role === 'donor' ? '90rem' : '80rem', margin: '0 auto', width: '100%' }}>
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
