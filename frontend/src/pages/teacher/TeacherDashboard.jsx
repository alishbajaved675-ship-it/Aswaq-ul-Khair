import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Bell, BookOpenCheck, CalendarDays, ChevronRight, ClipboardList, Clock3, GraduationCap, Users } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useData } from '../../contexts/DataContext';
import TeacherPageHeader from '../../components/teacher/TeacherPageHeader';
import StatsCard from '../../components/charts/StatsCard';
import './teacherPortal.css';

const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export default function TeacherDashboard() {
  const { user } = useAuth();
  const { students = [], courses = [], timetables = [], assignments = [], results = [], announcements = [] } = useData();
  const subjects = useMemo(() => [...new Set(courses.flatMap((course) => course.subjects || []))], [courses]);
  const todayName = days[new Date().getDay()];
  const todayClasses = useMemo(() => timetables.filter((entry) => entry.day === todayName).sort((a, b) => a.time.localeCompare(b.time)), [timetables, todayName]);
  const upcomingAssignments = assignments.filter((assignment) => new Date(`${assignment.dueDate}T23:59:59`) >= new Date()).length;
  const recentResults = results.filter((result) => result.editable).length;
  const nextClass = todayClasses[0];

  const actions = [
    { label: 'Mark attendance', detail: 'Record today’s class attendance', path: '/teacher/attendance/mark', Icon: CalendarDays },
    { label: 'Add result', detail: 'Publish marks for your students', path: '/teacher/results/add', Icon: GraduationCap },
    { label: 'Upload assignment', detail: 'Share classwork and documents', path: '/teacher/assignments/upload', Icon: ClipboardList },
    { label: 'Update progress', detail: 'Record today’s covered topic', path: '/teacher/progress', Icon: BookOpenCheck },
  ];

  return <div className="teacher-page">
    <TeacherPageHeader icon={BookOpenCheck} eyebrow="TEACHER PORTAL" title={`Welcome, ${user?.name || 'Teacher'}`} description="Your assigned classes, academic work, and schedule are organized here."><div className="teacher-header-date"><CalendarDays size={19}/><div><small>Today</small><strong>{new Date().toLocaleDateString('en-PK', { weekday:'long', day:'numeric', month:'long' })}</strong></div></div></TeacherPageHeader>

    <section className="teacher-dashboard-cards">
      <StatsCard title="My Students" value={students.length} icon={<Users size={20}/>} color="var(--primary)"/>
      <StatsCard title="Assigned Classes" value={courses.length} icon={<BookOpenCheck size={20}/>} color="var(--accent)"/>
      <StatsCard title="Subjects Taught" value={subjects.length} icon={<GraduationCap size={20}/>} color="var(--info)"/>
      <StatsCard title="Active Assignments" value={upcomingAssignments} icon={<ClipboardList size={20}/>} color="var(--success)"/>
      <StatsCard title="Recent Results" value={recentResults} icon={<GraduationCap size={20}/>} color="var(--warning)"/>
      <StatsCard title="Next Class" value={nextClass ? nextClass.time : 'No class'} icon={<Clock3 size={20}/>} color="var(--info)"/>
    </section>

    <section className="teacher-dashboard-grid">
      <div className="glass-card teacher-panel">
        <div className="teacher-panel-heading"><div><Clock3 size={20}/><div><h2>Today’s Schedule</h2><p>{todayClasses.length} scheduled {todayClasses.length === 1 ? 'class' : 'classes'}</p></div></div><Link to="/teacher/timetable">Full timetable</Link></div>
        <div className="teacher-schedule-list">{todayClasses.map((entry) => <div className="teacher-schedule-row" key={entry.id}><time>{entry.time}</time><div><strong>{entry.subject}</strong><span>{entry.courseName} · Room {entry.room || 'TBA'}</span></div></div>)}{!todayClasses.length && <div className="teacher-empty">No classes are scheduled for today.</div>}</div>
      </div>
      <div className="glass-card teacher-panel">
        <div className="teacher-panel-heading"><div><Bell size={20}/><div><h2>Recent Notifications</h2><p>Latest madrassah updates</p></div></div><Link to="/teacher/notifications">View all</Link></div>
        <div className="teacher-notice-list">{announcements.slice(0, 4).map((notice) => <div key={notice.id}><strong>{notice.title || 'Notification'}</strong><p>{notice.text}</p><small>{notice.date}</small></div>)}{!announcements.length && <div className="teacher-empty">No recent notifications.</div>}</div>
      </div>
    </section>

    <section className="glass-card teacher-panel">
      <div className="teacher-panel-heading"><div><BookOpenCheck size={20}/><div><h2>Quick Actions</h2><p>Continue your common teaching tasks</p></div></div>{recentResults > 0 && <span className="teacher-edit-window">{recentResults} recent result{recentResults === 1 ? '' : 's'} editable</span>}</div>
      <div className="teacher-action-grid">{actions.map(({ label, detail, path, Icon }) => <Link to={path} key={path}><span><Icon size={20}/></span><div><strong>{label}</strong><small>{detail}</small></div><ChevronRight size={18}/></Link>)}</div>
    </section>
  </div>;
}
