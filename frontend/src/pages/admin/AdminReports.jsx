import React, { useMemo, useState } from 'react';
import { BarChart3, BookOpen, Database, Download, FileSpreadsheet, GraduationCap, Heart, Home, Package, Search, Users, WalletCards, X } from 'lucide-react';
import { useData } from '../../contexts/DataContext';
import { money } from '../donor/donorData';
import './reports.css';

const displayDate = (value) => value || '—';
const yesNo = (value) => value ? 'Verified' : 'Not verified';
const EMPTY_LIST = [];
const pdfCell = (value) => String(value ?? '-').replaceAll('—', '-');

const loadBrandLogo = async () => {
  const response = await fetch('/logo.png');
  if (!response.ok) return null;
  const blob = await response.blob();
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(blob);
  });
};

export default function AdminReports() {
  const data = useData();
  const students = data.students || EMPTY_LIST;
  const users = data.allUsers || EMPTY_LIST;
  const courses = data.courses || EMPTY_LIST;
  const timetables = data.timetables || EMPTY_LIST;
  const rooms = data.rooms || EMPTY_LIST;
  const donations = data.donations || EMPTY_LIST;
  const inKindDonations = data.inKindDonations || EMPTY_LIST;
  const feeVouchers = data.feeVouchers || EMPTY_LIST;
  const attendance = data.attendance || EMPTY_LIST;
  const assignments = data.assignments || EMPTY_LIST;
  const courseContents = data.courseContents || EMPTY_LIST;
  const courseProgress = data.courseProgress || EMPTY_LIST;
  const promotionHistory = data.promotionHistory || EMPTY_LIST;
  const graduates = data.graduates || EMPTY_LIST;
  const [reportKey, setReportKey] = useState('students');
  const [search, setSearch] = useState('');

  const reports = useMemo(() => {
    const teachers = users.filter((user) => user.role === 'teacher');
    const parents = users.filter((user) => user.role === 'parent');
    const donors = users.filter((user) => user.role === 'donor');
    const courseRows = courses.map((course) => [course.name, (course.subjects || []).join(', ') || 'No subjects assigned', students.filter((student) => student.class === course.name).length, students.filter((student) => student.class === course.name && student.status === 'Active').length]);
    const teachingRows = timetables.map((entry) => [entry.teacher || 'Unassigned', entry.courseName || 'Not assigned', entry.subject || 'Not assigned', entry.day || '—', entry.time || '—', entry.room || '—']);
    const goodsRows = inKindDonations.flatMap((donation) => (donation.items || []).map((item) => [donation.reference || donation.id, donation.donorName || donation.donorEmail || 'Donor', donation.category, item.name, item.quantity, item.unit, donation.status]));
    const attendanceRows = attendance.map((session) => {
      const records = session.records || [];
      const present = records.filter((record) => String(record.status).toLowerCase() === 'present').length;
      return [session.date, session.courseName || session.className || '—', session.subject || '—', session.teacher || session.teacherName || '—', records.length, present, Math.max(0, records.length - present)];
    });

    return {
      students: { label: 'Student Directory', group: 'People', headers: ['Roll No.', 'Student Name', 'Class', 'Guardian', 'Status', 'Email'], rows: students.map((student) => [student.id, student.name, student.class || 'Not assigned', student.guardian || '—', student.status, student.email || '—']) },
      teachers: { label: 'Teacher Directory', group: 'People', headers: ['Teacher ID', 'Teacher Name', 'Email', 'Phone', 'Subject', 'Account'], rows: teachers.map((teacher) => [teacher.id, teacher.name, teacher.email, teacher.phone || '—', teacher.subject || 'Not assigned', yesNo(teacher.verified)]) },
      parents: { label: 'Parent Directory', group: 'People', headers: ['Parent ID', 'Parent Name', 'Email', 'Phone', 'Linked Children', 'Account'], rows: parents.map((parent) => [parent.id, parent.name, parent.email, parent.phone || '—', students.filter((student) => student.parentId === parent.id).length, yesNo(parent.verified)]) },
      donors: { label: 'Donor Directory', group: 'People', headers: ['Donor ID', 'Donor Name', 'Email', 'Phone', 'Account'], rows: donors.map((donor) => [donor.id, donor.name, donor.email, donor.phone || '—', yesNo(donor.verified)]) },
      courses: { label: 'Courses & Enrolment', group: 'Academics', headers: ['Class / Program', 'Subjects', 'Total Students', 'Active Students'], rows: courseRows },
      teaching: { label: 'Teacher Class Assignments', group: 'Academics', headers: ['Teacher', 'Class / Program', 'Subject', 'Day', 'Time', 'Room'], rows: teachingRows },
      attendance: { label: 'Attendance Sessions', group: 'Academics', headers: ['Date', 'Class / Program', 'Subject', 'Teacher', 'Students', 'Present', 'Absent'], rows: attendanceRows },
      assignments: { label: 'Assignment Records', group: 'Academics', headers: ['Title', 'Class / Program', 'Subject', 'Start Date', 'Due Date', 'Status'], rows: assignments.map((item) => [item.title, item.courseName || item.className || '—', item.subject || '—', displayDate(item.startDate), displayDate(item.dueDate), item.status || 'Open']) },
      content: { label: 'Course Content Records', group: 'Academics', headers: ['Title', 'Class / Program', 'Subject', 'Teacher', 'Upload Date'], rows: courseContents.map((item) => [item.title, item.courseName || item.className || '—', item.subject || '—', item.teacher || item.author || '—', displayDate(item.uploadDate || item.date)]) },
      progress: { label: 'Course Progress Records', group: 'Academics', headers: ['Class / Program', 'Subject', 'Topic', 'Date', 'Teacher'], rows: courseProgress.map((item) => [item.courseName || item.className || '—', item.subject || '—', item.topic || item.title || '—', displayDate(item.date), item.teacher || item.teacherName || '—']) },
      promotions: { label: 'Session Promotion History', group: 'Academics', headers: ['Student', 'Roll No.', 'Session', 'Previous Class', 'New Class', 'Decision', 'Effective Date'], rows: promotionHistory.map((item) => [item.studentName, item.studentId, item.sessionName, item.fromCourse, item.toCourse || '—', item.decision, item.effectiveDate]) },
      graduates: { label: 'Official Graduate Register', group: 'Academics', headers: ['Graduate', 'Roll No.', 'Session', 'Completed Program', 'Graduation Date'], rows: graduates.map((item) => [item.studentName, item.studentId, item.sessionName, item.fromCourse, item.effectiveDate]) },
      fees: { label: 'Fee Voucher Records', group: 'Finance', headers: ['Voucher No.', 'Student', 'Billing Period', 'Due Date', 'Amount', 'Status'], rows: feeVouchers.map((item) => [item.voucherNo || item.id, item.studentName || item.student || '—', [item.month, item.year].filter(Boolean).join(' ') || '—', displayDate(item.dueDate), money(item.totalAmount || item.amount || 0), item.status]) },
      donations: { label: 'Monetary Donations', group: 'Donations', headers: ['Reference', 'Donor', 'Category', 'Amount', 'Date', 'Status'], rows: donations.map((item) => [item.reference || item.id, item.donorName || item.donorEmail || 'Donor', item.donationKind || item.category || 'General Donation', money(item.amount || 0), displayDate(item.date || item.createdAt), item.status]) },
      goods: { label: 'Goods & Ration Donations', group: 'Donations', headers: ['Reference', 'Donor', 'Category', 'Item', 'Quantity', 'Unit', 'Status'], rows: goodsRows },
      hostel: { label: 'Hostel Rooms & Residents', group: 'Operations', headers: ['Room', 'Floor', 'Occupied', 'Capacity', 'Residents', 'Status'], rows: rooms.map((room) => [room.no, room.floor, room.occupied, room.capacity, (room.occupants || []).map((occupant) => occupant.name).join(', ') || 'No residents', room.status]) },
    };
  }, [users, students, courses, timetables, rooms, donations, inKindDonations, feeVouchers, attendance, assignments, courseContents, courseProgress, promotionHistory, graduates]);

  const current = reports[reportKey];
  const filteredRows = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return current.rows;
    return current.rows.filter((row) => row.some((value) => String(value ?? '').toLowerCase().includes(term)));
  }, [current, search]);

  const reportGroups = useMemo(() => Object.entries(reports).reduce((groups, [key, report]) => {
    (groups[report.group] ||= []).push([key, report]);
    return groups;
  }, {}), [reports]);

  const downloadCurrent = async () => {
    const [{ jsPDF }, autoTableModule] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);
    const autoTable = autoTableModule.default;
    const landscape = current.headers.length >= 7;
    const document = new jsPDF({ orientation: landscape ? 'landscape' : 'portrait', unit: 'mm', format: 'a4' });
    const logo = await loadBrandLogo();
    const generated = new Date().toLocaleString('en-PK', { timeZone: 'Asia/Karachi', dateStyle: 'medium', timeStyle: 'short' });
    const drawHeader = () => {
      if (logo) document.addImage(logo, 'PNG', 14, 9, 18, 18);
      document.setTextColor(0, 91, 80);
      document.setFont('helvetica', 'bold');
      document.setFontSize(16);
      document.text('ASWAQ-UL-KHAIR', logo ? 36 : 14, 15);
      document.setFontSize(9);
      document.setTextColor(75, 95, 89);
      document.text('Madrassah Management System', logo ? 36 : 14, 21);
      document.setDrawColor(0, 121, 107);
      document.setLineWidth(0.6);
      document.line(14, 31, document.internal.pageSize.getWidth() - 14, 31);
      document.setFontSize(12);
      document.setTextColor(32, 49, 45);
      document.text(current.label, 14, 38);
      document.setFont('helvetica', 'normal');
      document.setFontSize(8);
      document.setTextColor(100, 116, 111);
      document.text(`Generated: ${generated}  |  Records: ${filteredRows.length}${search ? `  |  Filter: ${search}` : ''}`, 14, 43);
    };
    drawHeader();
    autoTable(document, {
      startY: 47,
      head: [current.headers.map(pdfCell)],
      body: filteredRows.map((row) => row.map(pdfCell)),
      theme: 'grid',
      margin: { top: 47, right: 14, bottom: 17, left: 14 },
      styles: { font: 'helvetica', fontSize: landscape ? 7.2 : 8, cellPadding: 2.2, overflow: 'linebreak', valign: 'middle', textColor: [42, 62, 56], lineColor: [210, 224, 219], lineWidth: 0.2 },
      headStyles: { fillColor: [0, 121, 107], textColor: [255, 255, 255], fontStyle: 'bold', halign: 'left' },
      alternateRowStyles: { fillColor: [245, 249, 247] },
      didDrawPage: (hookData) => { if (hookData.pageNumber > 1) drawHeader(); },
    });
    const pages = document.getNumberOfPages();
    for (let page = 1; page <= pages; page += 1) {
      document.setPage(page);
      document.setFontSize(8);
      document.setTextColor(110, 124, 119);
      document.text('Official system-generated report', 14, document.internal.pageSize.getHeight() - 8);
      document.text(`Page ${page} of ${pages}`, document.internal.pageSize.getWidth() - 14, document.internal.pageSize.getHeight() - 8, { align: 'right' });
    }
    document.setProperties({ title: `${current.label} - Aswaq-ul-Khair`, subject: 'Administrative report', author: 'Aswaq-ul-Khair Madrassah Management System' });
    document.save(`Aswaq-Ul-Khair-${reportKey}-${new Date().toISOString().slice(0,10)}.pdf`);
  };

  const hostelOccupants = rooms.reduce((total, room) => total + Number(room.occupied || 0), 0);
  const feeCollected = feeVouchers.filter((item) => item.status === 'Paid').reduce((total, item) => total + Number(item.totalAmount || item.amount || 0), 0);
  const summary = [
    ['Students', students.length, Users], ['Teachers', users.filter((user) => user.role === 'teacher').length, GraduationCap], ['Courses', courses.length, BookOpen], ['Hostel Residents', hostelOccupants, Home],
    ['Donations', donations.length + inKindDonations.length, Heart], ['Fees Collected', money(feeCollected), WalletCards], ['Assignments', assignments.length, FileSpreadsheet], ['Graduates', graduates.length, BarChart3],
  ];

  return <div className="reports-page">
    <header className="reports-header"><div><span>ADMINISTRATION INTELLIGENCE</span><h1>Reports Center</h1><p>Select exactly what you want to review, search the live database records, and download the visible results.</p></div><div className="reports-header-icon"><Database size={25}/></div></header>
    <section className="reports-summary-grid">{summary.map(([label,value,Icon]) => <article key={label}><span><Icon size={20}/></span><div><small>{label}</small><strong>{value}</strong></div></article>)}</section>
    <section className="glass-card report-explorer">
      <div className="report-explorer-head"><div><span><FileSpreadsheet size={20}/></span><div><h2>Build a Report</h2><p>Choose a dataset, then search any name, class, status, date, item, or reference.</p></div></div><b>{filteredRows.length} record{filteredRows.length === 1 ? '' : 's'}</b></div>
      <div className="report-controls">
        <div><label className="input-label" htmlFor="report-type">What do you want to see?</label><select id="report-type" className="input-field" value={reportKey} onChange={(event) => { setReportKey(event.target.value); setSearch(''); }}>{Object.entries(reportGroups).map(([group, options]) => <optgroup key={group} label={group}>{options.map(([key, report]) => <option key={key} value={key}>{report.label}</option>)}</optgroup>)}</select></div>
        <div><label className="input-label" htmlFor="report-search">Search this report</label><div className="report-search"><Search size={18}/><input id="report-search" className="input-field" value={search} onChange={(event) => setSearch(event.target.value)} placeholder={`Search ${current.label.toLowerCase()}...`}/>{search && <button type="button" onClick={() => setSearch('')} aria-label="Clear report search"><X size={16}/></button>}</div></div>
        <button className="btn btn-primary report-download" onClick={downloadCurrent} disabled={!filteredRows.length}><Download size={18}/> Download PDF Report</button>
      </div>
    </section>
    <ReportTable title={current.label} subtitle={search ? `Showing matches for “${search}”` : 'Showing all available database records'} headers={current.headers} rows={filteredRows}/>
  </div>;
}

function ReportTable({ title, subtitle, headers, rows }) {
  return <section className="glass-card reports-table-card"><div className="reports-section-title"><div><Package size={19}/><div><h2>{title}</h2><p>{subtitle}</p></div></div><b>{rows.length} shown</b></div><div className="reports-table-wrap"><table><thead><tr>{headers.map((header) => <th key={header}>{header}</th>)}</tr></thead><tbody>{rows.map((row, index) => <tr key={`${index}-${row[0]}`}>{row.map((value, cell) => <td key={cell}>{value ?? '—'}</td>)}</tr>)}</tbody></table>{!rows.length && <div className="reports-empty"><Search size={30}/><strong>No matching records</strong><p>Try another search or select a different report.</p></div>}</div></section>;
}
