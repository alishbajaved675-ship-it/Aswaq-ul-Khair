import React, { createContext, useContext, useState } from 'react';

const NotificationContext = createContext();

export function useNotifications() {
  return useContext(NotificationContext);
}

export function NotificationProvider({ children }) {
  const [notifications, setNotifications] = useState([
    { id: 1, title: 'New Donation Need', message: 'Admin posted a need for Hifz Books.', time: '10 mins ago', read: false, type: 'info' },
    { id: 2, title: 'Attendance Alert', message: 'Your child was marked absent today.', time: '2 hours ago', read: false, type: 'warning' },
    { id: 3, title: 'Result Published', message: 'Term 1 results are now available.', time: '1 day ago', read: true, type: 'success' },
  ]);

  const markAllAsRead = () => {
    setNotifications(notifications.map(n => ({ ...n, read: true })));
  };

  const addNotification = (notif) => {
    setNotifications([{ id: Date.now(), time: 'Just now', read: false, ...notif }, ...notifications]);
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <NotificationContext.Provider value={{ notifications, unreadCount, markAllAsRead, addNotification }}>
      {children}
    </NotificationContext.Provider>
  );
}
