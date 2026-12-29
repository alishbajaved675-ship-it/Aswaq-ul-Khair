import React from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle, ArrowUpRight, BookOpen, CalendarDays, CheckCircle2, ClipboardList,
  Clock3, GraduationCap, ReceiptText, TrendingUp, UserRound, WalletCards, XCircle,
} from 'lucide-react';
import { Bar, Doughnut } from 'react-chartjs-2';
import {
  ArcElement, BarElement, CategoryScale, Chart as ChartJS, Legend, LinearScale, Tooltip,
} from 'chart.js';
import { useData } from '../../contexts/DataContext';
import { useAuth } from '../../contexts/AuthContext';
import { summarizeAttendance } from '../../utils/attendance';
import './studentDashboard.css';

ChartJS.register(ArcElement, BarElement, CategoryScale, LinearScale, Tooltip, Legend);

const money = (value) => `Rs. ${Number(value || 0).toLocaleString('en-PK')}`;

export default function StudentDashboard() {
  const { assignments = [], timetables = [], results = [], attendance = [], students = [], announcements = [], feeVouchers = [], courses = [], courseProgress = [] } = useData();
  const { user } = useAuth();
  const student = students.find((record) => record.userId === user?.uid || record.email?.toLowerCase() === user?.email?.toLowerCase());

  const studentResults = results.filter((result) => !student || result.studentId === student.id || result.student?.toLowerCase() === student.name?.toLowerCase());
  const studentAttendance = attendance.filter((entry) => entry.records?.some((record) => record.id === student?.id));
  const attendanceSummary = summarizeAttendance(studentAttendance, { studentIds: student?.id ? [student.id] : [] });
  const vouchers = feeVouchers.filter((voucher) => !student || !voucher.studentId || voucher.studentId === student.id);
  const outstanding = vouchers.filter((voucher) => ['Unpaid', 'Overdue', 'Rejected'].includes(voucher.status)).reduce((sum, voucher) => sum + Number(voucher.totalAmount || 0), 0);
  const verified = vouchers.filter((voucher) => voucher.status === 'Paid').reduce((sum, voucher) => sum + Number(voucher.totalAmount || 0), 0);
  const awaitingReview = vouchers.filter((voucher) => voucher.status === 'Pending Verification').length;
  const overdueCount = vouchers.filter((voucher) => voucher.status === 'Overdue').length;
  const averageResult = studentResults.length ? Math.round(studentResults.reduce((sum, result) => sum + Number(result.marks || 0), 0) / studentResults.length) : 0;

  const upcomingAssignments = assignments.filter((assignment) => {
    const isUpcoming = new Date(assignment.dueDate) >= new Date(new Date().toDateString());
    const submitted = assignment.submissions?.some((submission) => submission.studentId === student?.id);
    return isUpcoming && !submitted;
  });
  const todayName = new Date().toLocaleDateString('en-US', { weekday: 'long' });
  const todaysClasses = timetables.filter((entry) => entry.day === todayName && (!entry.students?.length || entry.students.some((record) => record.id === student?.id))).length;

  const assignedSubjects = [...new Set(courses.flatMap((course) => course.subjects || []))];
  const attendanceCourses = assignedSubjects;
  const attendanceByCourse = attendanceCourses.map((name) => ({ name, summary: summarizeAttendance(studentAttendance, { course: name, studentIds: student?.id ? [student.id] : [] }) }));

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { position: 'bottom', labels: { color: '#6d7773', usePointStyle: true, padding: 18 } }, tooltip: { displayColors: false } },
    scales: { x: { grid: { display: false }, ticks: { color: '#6d7773' } }, y: { beginAtZero: true, max: 100, grid: { color: 'rgba(0,91,80,.08)' }, ticks: { color: '#6d7773', callback: (value) => `${value}%` } } },
  };

  const registeredCourses = assignedSubjects.length;
  const subjectProgress = courseProgress.flatMap((enrollment) => enrollment.subjectProgress || []);
  const profileRows = [
    ['Student Name', student?.name || user?.name || '—'],
    ['Roll Number', student?.id || '—'],
    ['Guardian Name', student?.guardian || '—'],
    ['Current Class', student?.class || courseProgress[0]?.courseName || '—'],
    ['Registered Courses', registeredCourses],
    ['Student Status', student?.status || 'Active'],
    ['Email Address', student?.email || user?.email || '—'],
    ['Age', student?.age || '—'],
  ];

  return <div className="student-dashboard">
    <header className="student-page-heading">
      <div><span>STUDENT PORTAL</span><h1>Welcome, {student?.name || user?.name || 'Student'}</h1></div>
      <div className="student-date"><CalendarDays size={18}/><span>{new Date().toLocaleDateString('en-PK', { day: '2-digit', month: 'long', year: 'numeric' })}</span></div>
    </header>

    <section className="student-profile-card">
      <div className="student-profile-title"><span><UserRound size={22}/></span><div><h2>Student Information</h2><p>Official student profile details</p></div><span className="student-status">{student?.status || 'Active'}</span></div>
      <dl className="student-profile-grid">{profileRows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    </section>

    <section className="student-dues-card">
      <div className="student-dues-main"><span className="student-dues-icon"><WalletCards size={25}/></span><div><small>Total Outstanding Dues</small><strong>{money(outstanding)}</strong><p>{overdueCount ? `${overdueCount} overdue voucher${overdueCount === 1 ? '' : 's'} require attention.` : 'No overdue vouchers. Keep payments up to date.'}</p></div></div>
      <div className="student-dues-metrics"><div><small>Verified payments</small><strong>{money(verified)}</strong></div><div><small>Awaiting verification</small><strong>{awaitingReview}</strong></div><div><small>Vouchers issued</small><strong>{vouchers.length}</strong></div></div>
      <Link className="student-text-link" to="/student/fees">View fee details <ArrowUpRight size={16}/></Link>
    </section>

    <section className="student-summary-grid">
      <article><span className="green"><CheckCircle2 size={20}/></span><div><small>Attendance</small><strong>{attendanceSummary.percentage}%</strong><p>{attendanceSummary.present} present days</p></div></article>
      <article><span className="gold"><TrendingUp size={20}/></span><div><small>Academic Average</small><strong>{averageResult}%</strong><p>{studentResults.length} published results</p></div></article>
      <article><span className="blue"><ClipboardList size={20}/></span><div><small>Pending Assignments</small><strong>{upcomingAssignments.length}</strong><p>Upcoming submissions</p></div></article>
      <article><span className="purple"><BookOpen size={20}/></span><div><small>Today’s Classes</small><strong>{todaysClasses}</strong><p>{todayName} schedule</p></div></article>
    </section>

    <section className="student-analytics-grid">
      <article className="student-panel student-panel-wide">
        <div className="student-panel-heading"><div><h2>Course Attendance</h2><p>Attendance percentage for each recorded course</p></div><Link to="/student/attendance">View records</Link></div>
        <div className="student-chart">{attendanceByCourse.length ? <Bar data={{ labels: attendanceByCourse.map((course) => course.name), datasets: [{ label: 'Attendance', data: attendanceByCourse.map((course) => course.summary.percentage), backgroundColor: '#149384', borderRadius: 7, maxBarThickness: 56 }] }} options={chartOptions}/> : <EmptyState text="Attendance will appear after your teacher marks a class."/>}</div>
      </article>
      <article className="student-panel">
        <div className="student-panel-heading"><div><h2>Attendance Overview</h2><p>Present and absent records</p></div></div>
        <div className="student-doughnut">{attendanceSummary.total ? <Doughnut data={{ labels: ['Present', 'Absent'], datasets: [{ data: [attendanceSummary.present, attendanceSummary.absent], backgroundColor: ['#4caf7d', '#e05252'], borderWidth: 0, cutout: '72%' }] }} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { usePointStyle: true, color: '#6d7773', padding: 18 } } } }}/> : <EmptyState text="No attendance records yet."/>}</div>
        <div className="student-attendance-counts"><span><CheckCircle2/> {attendanceSummary.present} present</span><span><XCircle/> {attendanceSummary.absent} absent</span></div>
      </article>
    </section>

    <section className="student-analytics-grid">
      <article className="student-panel student-panel-wide">
        <div className="student-panel-heading"><div><h2>Academic Performance</h2><p>Your latest published subject results</p></div><Link to="/student/results">All results</Link></div>
        <div className="student-result-list">{studentResults.slice(-6).map((result) => <div key={result.id}><span className="result-subject-icon"><GraduationCap size={18}/></span><div><strong>{result.subject || result.exam || 'Assessment'}</strong><small>{result.status || 'Published result'}</small></div><span className="result-progress"><i style={{ width: `${Math.min(100, Number(result.marks || 0))}%` }}/></span><b>{Number(result.marks || 0)}%</b></div>)}{!studentResults.length && <EmptyState text="Published results will appear here."/>}</div>
      </article>
      <article className="student-panel">
        <div className="student-panel-heading"><div><h2>Course Progress</h2><p>Coverage recorded by your teachers</p></div><Link to="/student/courses">Open courses</Link></div>
        <div className="student-course-list">{subjectProgress.slice(0, 4).map((course) => <div key={course.subject}><div><strong>{course.subject}</strong><small>{course.lessons?.length || 0} topics recorded</small></div><b>{course.progress || 0}%</b><span><i style={{ width: `${course.progress || 0}%` }}/></span></div>)}{!subjectProgress.length && <EmptyState text="Course progress will appear when lessons are recorded."/>}</div>
      </article>
    </section>

    <section className="student-bottom-grid">
      <article className="student-panel"><div className="student-panel-heading"><div><h2>Upcoming Assignments</h2><p>Work that still needs submission</p></div><Link to="/student/assignments">View all</Link></div><div className="student-compact-list">{upcomingAssignments.slice(0, 4).map((assignment) => <div key={assignment.id}><span><ReceiptText size={18}/></span><div><strong>{assignment.title}</strong><small>{assignment.subject || 'Course assignment'}</small></div><time><Clock3 size={14}/> {assignment.dueDate}</time></div>)}{!upcomingAssignments.length && <EmptyState text="You are all caught up."/>}</div></article>
      <article className="student-panel"><div className="student-panel-heading"><div><h2>Latest Updates</h2><p>Important madrassah announcements</p></div></div><div className="student-compact-list">{announcements.slice(0, 4).map((notice) => <div key={notice.id}><span><AlertCircle size={18}/></span><div><strong>{notice.title}</strong><small>{notice.message || notice.description}</small></div></div>)}{!announcements.length && <EmptyState text="There are no new announcements."/>}</div></article>
    </section>
  </div>;
}

function EmptyState({ text }) {
  return <div className="student-empty">{text}</div>;
}
