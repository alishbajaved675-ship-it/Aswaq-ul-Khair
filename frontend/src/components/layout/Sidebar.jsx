import React, { useEffect, useMemo, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import {
  BadgeDollarSign, BarChart3, BedDouble, Bell, BookOpen, BookText, Calculator, Calendar, CalendarCheck, CalendarRange,
  ChevronDown, ClipboardList, DollarSign, Gift, GraduationCap, HandHeart, Heart,
  Clock3, Home, LayoutDashboard, NotebookPen, Package, PencilLine, PlusCircle, Settings,
  ShieldCheck, TableProperties, Target, TrendingUp, UserCheck, UserCog, Users, UsersRound,
} from 'lucide-react';

const item = (name, path, Icon) => ({ name, path, Icon });

const navigationByRole = {
  admin: [
    item('Dashboard', '/admin', LayoutDashboard),
    { name: 'People', Icon: Users, children: [item('Students', '/admin/students', Users), item('Teachers', '/admin/teachers', GraduationCap), item('Parents', '/admin/parents', UserCog), item('Donors', '/admin/donors', HandHeart)] },
    { name: 'Academics', Icon: BookOpen, children: [item('Courses', '/admin/courses', BookText), item('Timetable', '/admin/timetable', Calendar), item('Academic Sessions', '/admin/academic-sessions', CalendarRange), item('Class Progression', '/admin/class-progression', TrendingUp), item('Student Promotion', '/admin/student-promotion', UserCheck), item('Promotion History', '/admin/promotion-history', Clock3), item('Graduates', '/admin/graduates', GraduationCap)] },
    { name: 'Operations', Icon: Home, children: [item('Hostel', '/admin/hostel', Home), item('Fees', '/admin/fees', DollarSign), item('Donations', '/admin/donations', Heart)] },
    item('Reports Center', '/admin/reports', BarChart3),
    item('Notifications', '/admin/notifications', Bell),
  ],
  teacher: [
    item('Dashboard', '/teacher', LayoutDashboard),
    { name: 'Attendance', Icon: UserCheck, children: [item('Mark Attendance', '/teacher/attendance/mark', PlusCircle), item('Modify Attendance', '/teacher/attendance/modify', PencilLine), item('View Attendance', '/teacher/attendance/summary', CalendarRange)] },
    { name: 'Results', Icon: GraduationCap, children: [item('Add Result', '/teacher/results/add', PlusCircle), item('View Results', '/teacher/results/view', TableProperties)] },
    { name: 'Assignments', Icon: ClipboardList, children: [item('Upload Assignment', '/teacher/assignments/upload', PlusCircle), item('View Assignments', '/teacher/assignments/view', TableProperties)] },
    item('Course Progress', '/teacher/progress', TrendingUp),
    item('Course Content', '/teacher/content', NotebookPen),
    item('Timetable', '/teacher/timetable', Calendar),
    item('Notifications', '/teacher/notifications', Bell),
  ],
  parent: [
    item('Dashboard', '/parent', LayoutDashboard),
    { name: 'My Children', Icon: Users, children: [item('Attendance', '/parent/attendance', UserCheck), item('Results', '/parent/results', GraduationCap), item('Course Progress', '/parent/progress', TrendingUp), item('Timetable', '/parent/timetable', Calendar)] },
    item('Fees & Vouchers', '/parent/fees', DollarSign),
    item('Notifications', '/parent/notifications', Bell),
  ],
  donor: [
    item('Overview', '/donor', LayoutDashboard),
    { name: 'Calculators', Icon: Calculator, children: [item('Zakat Calculator', '/donor/calculations/zakat', Calculator), item('Fitrana Calculator', '/donor/calculations/fitrana', Gift)] },
    { name: 'Make a Donation', Icon: HandHeart, children: [item('Donate Money', '/donor/give', HandHeart), item('Donate Goods', '/donor/in-kind', Package), item('Browse Needs', '/donor/needs', Target)] },
  ],
  student: [
    item('Dashboard', '/student', LayoutDashboard),
    { name: 'My Academics', Icon: BookOpen, children: [item('Courses', '/student/courses', BookOpen), item('Course Content', '/student/content', NotebookPen)] },
    { name: 'Assignments', Icon: ClipboardList, children: [item('Assignment Summary', '/student/assignments/summary', ClipboardList), item('Pending Assignments', '/student/assignments/pending', Clock3)] },
    item('Attendance', '/student/attendance', UserCheck),
    item('Results', '/student/results', GraduationCap),
    item('Timetable', '/student/timetable', Calendar),
    item('Date Sheet', '/student/date-sheet', CalendarCheck),
    item('Hostel', '/student/hostel', BedDouble),
    item('Sibling Information', '/student/siblings', UsersRound),
    item('Scholarship', '/student/scholarship', BadgeDollarSign),
    item('Fees', '/student/fees', DollarSign),
  ],
};

export default function Sidebar({ isOpen }) {
  const { role } = useAuth();
  const { pathname } = useLocation();
  const navigation = useMemo(() => navigationByRole[role] || [], [role]);
  const activeGroup = navigation.find((entry) => entry.children?.some((child) => pathname === child.path || pathname.startsWith(`${child.path}/`)))?.name;
  const [expanded, setExpanded] = useState(() => activeGroup ? [activeGroup] : []);

  useEffect(() => {
    if (activeGroup) setExpanded((current) => current.includes(activeGroup) ? current : [...current, activeGroup]);
  }, [activeGroup]);

  const toggleGroup = (name) => setExpanded((current) => current.includes(name) ? current.filter((itemName) => itemName !== name) : [...current, name]);
  const settings = role ? item('Settings', `/${role}/settings`, Settings) : null;

  const renderLink = (link, child = false) => {
    const Icon = link.Icon;
    return <NavLink key={link.path} to={link.path} end={link.path.split('/').length <= 2} className={({ isActive }) => `sidebar-link${child ? ' sidebar-child-link' : ''}${isActive ? ' active' : ''}`}>
      <Icon size={child ? 17 : 19} aria-hidden="true"/><span>{link.name}</span>
    </NavLink>;
  };

  return <aside className={`app-sidebar${role === 'donor' ? ' donor-sidebar' : ''}${isOpen ? ' is-open' : ''}`}>
    <div className="sidebar-brand">
      <img src="/logo.png" alt="Aswaq-ul-Khair Logo"/>
      <div><h2>Aswaq-ul-Khair</h2><span>{role === 'donor' ? 'Giving with Amanah' : 'Madrassah System'}</span></div>
    </div>

    <nav className="sidebar-nav" aria-label={`${role || 'User'} navigation`}>
      <span className="sidebar-section-label">MAIN MENU</span>
      {navigation.map((entry) => {
        if (!entry.children) return renderLink(entry);
        const open = expanded.includes(entry.name);
        const Icon = entry.Icon;
        return <div className={`sidebar-group${open ? ' open' : ''}`} key={entry.name}>
          <button type="button" className={`sidebar-group-button${activeGroup === entry.name ? ' active' : ''}`} onClick={() => toggleGroup(entry.name)} aria-expanded={open}>
            <Icon size={19} aria-hidden="true"/><span>{entry.name}</span><ChevronDown className="sidebar-chevron" size={17} aria-hidden="true"/>
          </button>
          {open && <div className="sidebar-group-children">{entry.children.map((child) => renderLink(child, true))}</div>}
        </div>;
      })}
      {settings && <><span className="sidebar-section-label sidebar-account-label">ACCOUNT</span>{renderLink(settings)}</>}
    </nav>

    {role === 'donor' && <div className="donor-sidebar-trust"><ShieldCheck size={18}/><div><strong>Transparent giving</strong><span>Every pledge is referenced and tracked.</span></div></div>}
    <div className="sidebar-role">Logged in as <strong>{role}</strong></div>
  </aside>;
}
