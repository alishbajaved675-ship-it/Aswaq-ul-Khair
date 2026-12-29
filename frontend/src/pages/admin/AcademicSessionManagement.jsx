import React, { useEffect, useMemo, useState } from 'react';
import { Award, CalendarDays, CheckCircle2, Clock3, Download, GraduationCap, History, Plus, Save, Search, Sparkles, TrendingUp, UserCheck, Users, X } from 'lucide-react';
import { useData } from '../../contexts/DataContext';
import { useToast } from '../../contexts/ToastContext';
import ViewportModal from '../../components/ViewportModal';
import { todayIso } from '../../utils/validation';
import './academicSessions.css';
import './promotionActions.css';

const outcomes = ['Promoted', 'Repeat Class', 'Graduated', 'Transferred', 'Withdrawn', 'Result Pending'];
const pageContent = {
  sessions: ['ACADEMIC YEAR CONTROL', 'Academic Sessions', 'Create, activate, and close each academic year with a permanent audit trail.', CalendarDays],
  progression: ['CLASS STRUCTURE', 'Class Progression', 'Define the approved next class for every program and identify final graduating classes.', TrendingUp],
  promotion: ['SESSION-END PROCESSING', 'Student Promotion', 'Review attendance, results, and dues before processing each student’s session outcome.', UserCheck],
  history: ['PERMANENT RECORDS', 'Promotion History', 'Review every promotion, repeat, graduation, transfer, withdrawal, and pending decision.', History],
  graduates: ['ALUMNI RECORDS', 'Graduates', 'View and download the official list of students who completed their programs.', GraduationCap],
};

const statusClass = (value) => String(value || '').toLowerCase().replaceAll(' ', '-');
const automaticOutcome = (student, course) => {
  if (student.resultAverage === null) return { decision: 'Result Pending', eligible: false, label: 'Results pending' };
  if (Number(student.resultAverage) < 60) return { decision: 'Repeat Class', eligible: false, label: 'Below passing mark' };
  if (course.isTerminal) return { decision: 'Graduated', eligible: true, label: 'Passed — ready to graduate' };
  if (course.nextCourseId) return { decision: 'Promoted', eligible: true, label: `Passed — promote to ${course.nextCourse}` };
  return { decision: 'Result Pending', eligible: false, label: 'Next class not configured' };
};

async function downloadDecisionReport(title, rows) {
  const [{ jsPDF }, autoTableModule] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);
  const document = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const logoResponse = await fetch('/logo.png');
  if (logoResponse.ok) {
    const logoBlob = await logoResponse.blob();
    const logo = await new Promise((resolve) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.readAsDataURL(logoBlob); });
    document.addImage(logo, 'PNG', 14, 9, 18, 18);
  }
  document.setTextColor(0, 91, 80); document.setFont('helvetica', 'bold'); document.setFontSize(16); document.text('ASWAQ-UL-KHAIR', 36, 15);
  document.setFontSize(9); document.setTextColor(80, 98, 92); document.text('Madrassah Management System', 36, 21);
  document.setDrawColor(0, 121, 107); document.line(14, 31, 283, 31);
  document.setFontSize(13); document.setTextColor(32, 49, 45); document.text(title, 14, 39);
  document.setFont('helvetica', 'normal'); document.setFontSize(8); document.text(`Generated ${new Date().toLocaleString('en-PK', { timeZone: 'Asia/Karachi' })} | ${rows.length} records`, 14, 44);
  autoTableModule.default(document, { startY: 48, head: [['Student', 'Roll No.', 'Session', 'Previous Class', 'New Class', 'Decision', 'Effective Date', 'Processed By']], body: rows.map((row) => [row.studentName, row.studentId, row.sessionName, row.fromCourse, row.toCourse || '-', row.decision, row.effectiveDate, row.processedBy]), theme: 'grid', styles: { fontSize: 8, cellPadding: 2.2 }, headStyles: { fillColor: [0, 121, 107] }, alternateRowStyles: { fillColor: [245, 249, 247] } });
  const pages = document.getNumberOfPages();
  for (let page = 1; page <= pages; page += 1) { document.setPage(page); document.setFontSize(8); document.setTextColor(105, 120, 115); document.text(`Official academic record | Page ${page} of ${pages}`, 283, 202, { align: 'right' }); }
  document.save(`Aswaq-Ul-Khair-${title.replaceAll(' ', '-')}-${todayIso()}.pdf`);
}

export default function AcademicSessionManagement({ mode = 'sessions' }) {
  const { academicSessions = [], progressions = [], promotionHistory = [], graduates = [], courses = [], createAcademicSession, updateAcademicSessionStatus, saveCourseProgressions, getPromotionCandidates, processStudentPromotions } = useData();
  const { showToast } = useToast();
  const [sessionModal, setSessionModal] = useState(false);
  const [sessionForm, setSessionForm] = useState({ name: '', startDate: '', endDate: '' });
  const [rules, setRules] = useState({});
  const [saving, setSaving] = useState(false);
  const [selection, setSelection] = useState({ sessionId: '', courseId: '', effectiveDate: todayIso() });
  const [candidateData, setCandidateData] = useState(null);
  const [candidateLoading, setCandidateLoading] = useState(false);
  const [studentDecisions, setStudentDecisions] = useState({});
  const [search, setSearch] = useState('');
  const [historySession, setHistorySession] = useState('all');
  const [historyDecision, setHistoryDecision] = useState('all');

  useEffect(() => {
    const configured = {};
    progressions.forEach((rule) => { configured[rule.fromCourseId] = rule.isTerminal ? 'terminal' : rule.toCourseId || ''; });
    setRules(configured);
  }, [progressions]);

  const activeSession = academicSessions.find((session) => session.status === 'Active');
  const processedTotal = academicSessions.reduce((total, session) => total + Number(session.processedStudents || 0), 0);
  const header = pageContent[mode] || pageContent.sessions;
  const HeaderIcon = header[3];
  const filteredHistory = useMemo(() => {
    const term = search.trim().toLowerCase();
    return promotionHistory.filter((row) => (historySession === 'all' || row.sessionName === historySession) && (historyDecision === 'all' || row.decision === historyDecision) && [row.studentName, row.studentId, row.sessionName, row.fromCourse, row.toCourse, row.decision, row.processedBy].some((value) => String(value || '').toLowerCase().includes(term)));
  }, [promotionHistory, search, historySession, historyDecision]);
  const filteredGraduates = useMemo(() => { const term = search.trim().toLowerCase(); return graduates.filter((row) => [row.studentName,row.studentId,row.sessionName,row.fromCourse].some((value) => String(value || '').toLowerCase().includes(term))); }, [graduates, search]);

  const addSession = async (event) => {
    event.preventDefault(); setSaving(true);
    try { const result = await createAcademicSession(sessionForm); showToast(result.message, 'success'); setSessionModal(false); setSessionForm({ name: '', startDate: '', endDate: '' }); }
    catch (error) { showToast(error.message, 'error'); } finally { setSaving(false); }
  };
  const changeSessionStatus = async (session, status) => {
    if (status === 'Closed' && !window.confirm(`Close ${session.name}? Promotion history will remain available, but the session cannot be reopened.`)) return;
    try { const result = await updateAcademicSessionStatus(session.id, status); showToast(result.message, 'success'); } catch (error) { showToast(error.message, 'error'); }
  };
  const saveRules = async () => {
    const configuredRules = Object.entries(rules).filter(([, value]) => value).map(([fromCourseId, value]) => ({ fromCourseId, toCourseId: value === 'terminal' ? null : value, isTerminal: value === 'terminal' }));
    setSaving(true); try { const result = await saveCourseProgressions(configuredRules); showToast(result.message, 'success'); } catch (error) { showToast(error.message, 'error'); } finally { setSaving(false); }
  };
  const loadCandidates = async () => {
    if (!selection.sessionId || !selection.courseId) return showToast('Select the active session and class.', 'error');
    setCandidateLoading(true);
    try {
      const data = await getPromotionCandidates(selection.sessionId, selection.courseId); setCandidateData(data);
      const defaults = {};
      data.students.forEach((student) => { const outcome = automaticOutcome(student, data.course); const finalized = student.existingDecision && student.existingDecision !== 'Result Pending'; defaults[student.id] = { selected: !finalized && outcome.eligible, decision: outcome.decision, eligible: outcome.eligible, label: outcome.label, toCourseId: outcome.decision === 'Promoted' ? data.course.nextCourseId || '' : '', notes: '' }; });
      setStudentDecisions(defaults);
    } catch (error) { showToast(error.message, 'error'); } finally { setCandidateLoading(false); }
  };
  const setStudentDecision = (studentId, patch) => setStudentDecisions((current) => ({ ...current, [studentId]: { ...current[studentId], ...patch } }));
  const selectedCount = Object.values(studentDecisions).filter((decision) => decision.selected).length;
  const submitPromotionDecisions = async (selected, confirmation) => {
    if (!selected.length) return showToast('Select at least one student.', 'error');
    if (selected.some((item) => item.decision === 'Promoted' && !item.toCourseId)) return showToast('Select the destination class for every promoted student.', 'error');
    if (!window.confirm(confirmation)) return;
    setSaving(true); try { const result = await processStudentPromotions({ sessionId: selection.sessionId, effectiveDate: selection.effectiveDate, decisions: selected }); showToast(result.message, 'success'); await loadCandidates(); } catch (error) { showToast(error.message, 'error'); } finally { setSaving(false); }
  };
  const processDecisions = () => {
    const selected = Object.entries(studentDecisions).filter(([, decision]) => decision.selected && decision.eligible).map(([studentId, decision]) => ({ studentId, decision: decision.decision, toCourseId: decision.decision === 'Promoted' ? decision.toCourseId || null : null, notes: 'Automatically processed after achieving the passing result.' }));
    return submitPromotionDecisions(selected, `Promote or graduate ${selected.length} passed student${selected.length === 1 ? '' : 's'}? Their class enrolment will update immediately.`);
  };
  const processOneStudent = (studentId) => {
    const decision = studentDecisions[studentId];
    if (!decision || decision.decision === 'Result Pending') return showToast('This student’s result is still pending.', 'error');
    const isRepeat = decision.decision === 'Repeat Class';
    const action = decision.decision === 'Graduated' ? 'Graduate' : isRepeat ? 'Keep this student in the current class' : 'Promote';
    return submitPromotionDecisions([{
      studentId,
      decision: decision.decision,
      toCourseId: decision.decision === 'Promoted' ? decision.toCourseId : null,
      notes: isRepeat ? 'Student remains in the current class because the passing requirement was not achieved.' : 'Automatically processed after achieving the passing result.',
    }], `${action} now?`);
  };

  return <div className="academic-admin-page">
    <header className="academic-admin-header"><span><HeaderIcon size={25}/></span><div><small>{header[0]}</small><h1>{header[1]}</h1><p>{header[2]}</p></div>{mode === 'sessions' && <button className="btn btn-primary" onClick={() => setSessionModal(true)}><Plus size={17}/> New Session</button>}</header>
    <section className="academic-session-summary"><article><span><CalendarDays size={19}/></span><div><small>Active session</small><strong>{activeSession?.name || 'Not activated'}</strong></div></article><article><span><Clock3 size={19}/></span><div><small>Planned sessions</small><strong>{academicSessions.filter((session) => session.status === 'Planned').length}</strong></div></article><article><span><UserCheck size={19}/></span><div><small>Processed decisions</small><strong>{processedTotal}</strong></div></article><article><span><GraduationCap size={19}/></span><div><small>Total graduates</small><strong>{graduates.length}</strong></div></article></section>

    {mode === 'sessions' && <SessionView sessions={academicSessions} changeStatus={changeSessionStatus}/>} 
    {mode === 'progression' && <ProgressionView courses={courses} rules={rules} setRules={setRules} saveRules={saveRules} saving={saving}/>} 
    {mode === 'promotion' && <PromotionView sessions={academicSessions} courses={courses} selection={selection} setSelection={(next) => { setSelection(next); setCandidateData(null); }} loadCandidates={loadCandidates} loading={candidateLoading} data={candidateData} decisions={studentDecisions} setDecision={setStudentDecision} selectedCount={selectedCount} process={processDecisions} processOne={processOneStudent} saving={saving}/>} 
    {mode === 'history' && <HistoryView rows={filteredHistory} sessions={academicSessions} search={search} setSearch={setSearch} session={historySession} setSession={setHistorySession} decision={historyDecision} setDecision={setHistoryDecision} download={() => downloadDecisionReport('Promotion History', filteredHistory)}/>} 
    {mode === 'graduates' && <GraduateView rows={filteredGraduates} search={search} setSearch={setSearch} download={() => downloadDecisionReport('Graduates', filteredGraduates)}/>} 

    {sessionModal && <ViewportModal onClose={() => setSessionModal(false)}><form className="academic-session-modal" onSubmit={addSession}><header><div><small>NEW ACADEMIC YEAR</small><h2>Create Academic Session</h2><p>Dates are used to calculate session attendance and results.</p></div><button type="button" onClick={() => setSessionModal(false)} aria-label="Close"><X size={20}/></button></header><div className="academic-session-form"><div><label className="input-label">Session Name</label><input className="input-field" required minLength="4" maxLength="80" value={sessionForm.name} onChange={(event) => setSessionForm({ ...sessionForm, name: event.target.value })} placeholder="e.g. 2026–2027"/></div><div><label className="input-label">Start Date</label><input className="input-field" type="date" required value={sessionForm.startDate} onChange={(event) => setSessionForm({ ...sessionForm, startDate: event.target.value })}/></div><div><label className="input-label">End Date</label><input className="input-field" type="date" min={sessionForm.startDate || undefined} required value={sessionForm.endDate} onChange={(event) => setSessionForm({ ...sessionForm, endDate: event.target.value })}/></div></div><footer><button type="button" className="btn btn-glass" onClick={() => setSessionModal(false)}>Cancel</button><button className="btn btn-primary" disabled={saving}>{saving ? 'Creating…' : 'Create Session'}</button></footer></form></ViewportModal>}
  </div>;
}

function SessionView({ sessions, changeStatus }) {
  return <section className="academic-panel"><div className="academic-panel-title"><div><span><CalendarDays size={19}/></span><div><h2>Academic Year Register</h2><p>Only one session can be active at a time</p></div></div><b>{sessions.length} sessions</b></div><div className="academic-session-list">{sessions.map((session) => <article key={session.id}><div className="academic-session-date"><strong>{session.name}</strong><span>{session.startDate} — {session.endDate}</span></div><span className={`academic-status ${statusClass(session.status)}`}>{session.status}</span><dl><div><dt>Processed</dt><dd>{session.processedStudents}</dd></div><div><dt>Promoted</dt><dd>{session.promotedStudents}</dd></div><div><dt>Graduated</dt><dd>{session.graduatedStudents}</dd></div></dl><div className="academic-session-actions">{session.status === 'Planned' && <button className="btn btn-primary" onClick={() => changeStatus(session, 'Active')}><CheckCircle2 size={16}/> Activate</button>}{session.status === 'Active' && <button className="btn btn-glass" onClick={() => changeStatus(session, 'Closed')}><Clock3 size={16}/> Close Session</button>}{session.status === 'Closed' && <span><CheckCircle2 size={16}/> Archived safely</span>}</div></article>)}{!sessions.length && <EmptyState icon={CalendarDays} title="No academic sessions" text="Create the first session to begin structured year-end processing."/>}</div></section>;
}

function ProgressionView({ courses, rules, setRules, saveRules, saving }) {
  return <section className="academic-panel"><div className="academic-panel-title"><div><span><TrendingUp size={19}/></span><div><h2>Approved Class Path</h2><p>Choose the next class or identify a final graduating class</p></div></div><button className="btn btn-primary" onClick={saveRules} disabled={saving}><Save size={16}/>{saving ? 'Saving…' : 'Save Structure'}</button></div><div className="progression-list">{courses.map((course, index) => { const destination = rules[course.id]; return <article key={course.id}><span className="progression-index">{index + 1}</span><div><strong>{course.name}</strong><small>{(course.subjects || []).length} configured subjects</small></div><TrendingUp size={18}/><div><label className="input-label">Next class</label><select className="input-field" value={destination || ''} onChange={(event) => setRules((current) => ({ ...current, [course.id]: event.target.value }))}><option value="">Not configured</option>{courses.filter((item) => item.id !== course.id).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}<option value="terminal">Final class — students graduate</option></select></div><span className={`progression-result ${destination === 'terminal' ? 'final' : destination ? 'next' : ''}`}>{destination === 'terminal' ? <><Award size={16}/> Final program</> : destination ? <><CheckCircle2 size={16}/> Path configured</> : 'Action required'}</span></article>; })}</div></section>;
}

function PromotionView({ sessions, courses, selection, setSelection, loadCandidates, loading, data, decisions, setDecision, selectedCount, process, processOne, saving }) {
  const activeSessions = sessions.filter((session) => session.status === 'Active');
  const selectedSession = activeSessions.find((session) => String(session.id) === String(selection.sessionId));
  const toggleAll = (checked) => data?.students.forEach((student) => { const decision = decisions[student.id]; if (decision?.eligible && (!student.existingDecision || student.existingDecision === 'Result Pending')) setDecision(student.id, { selected: checked }); });
  return <>
    <section className="academic-panel promotion-selector">
      <div><label className="input-label">Active Session</label><select className="input-field" value={selection.sessionId} onChange={(event) => { const session = activeSessions.find((item) => String(item.id) === event.target.value); setSelection({ ...selection, sessionId: event.target.value, effectiveDate: session?.endDate || todayIso() }); }}><option value="">Select session</option>{activeSessions.map((session) => <option key={session.id} value={session.id}>{session.name}</option>)}</select></div>
      <div><label className="input-label">Current Class</label><select className="input-field" value={selection.courseId} onChange={(event) => setSelection({ ...selection, courseId: event.target.value })}><option value="">Select class</option>{courses.map((course) => <option key={course.id} value={course.id}>{course.name}</option>)}</select></div>
      <div><label className="input-label">Effective Date</label><input className="input-field" type="date" min={selectedSession?.startDate} max={selectedSession?.endDate} required value={selection.effectiveDate} onChange={(event) => setSelection({ ...selection, effectiveDate: event.target.value })}/></div>
      <button className="btn btn-primary" onClick={loadCandidates} disabled={loading || !selection.sessionId || !selection.courseId}><Users size={17}/>{loading ? 'Loading…' : 'Load Students'}</button>
    </section>
    {!activeSessions.length && <div className="academic-callout warning"><Clock3 size={20}/><div><strong>No active academic session</strong><p>Create and activate a session before promoting students.</p></div></div>}
    {data && <section className="academic-panel promotion-register">
      <div className="academic-panel-title"><div><span><UserCheck size={19}/></span><div><h2>{data.course.name} Promotion Register</h2><p>Passing mark: 60% · {data.course.isTerminal ? 'Passed students will graduate' : data.course.nextCourse ? `Passed students move to ${data.course.nextCourse}` : 'Configure the next class before promotion'}</p></div></div><b>{selectedCount} passed selected</b></div>
      <div className="promotion-table-wrap"><table className="promotion-table"><thead><tr><th><input type="checkbox" onChange={(event) => toggleAll(event.target.checked)}/></th><th>Student</th><th>Attendance</th><th>Final Result</th><th>Fee Balance</th><th>Automatic Outcome</th><th>Promotion Action</th></tr></thead><tbody>
        {data.students.map((student) => {
          const decision = decisions[student.id] || {};
          const finalized = student.existingDecision && student.existingDecision !== 'Result Pending';
          const actionable = decision.decision && decision.decision !== 'Result Pending';
          return <tr key={student.id} className={finalized ? 'processed' : ''}>
            <td><input type="checkbox" disabled={Boolean(finalized) || !decision.eligible} checked={Boolean(decision.selected)} onChange={(event) => setDecision(student.id, { selected: event.target.checked })}/></td>
            <td><strong>{student.name}</strong><small>{student.id}</small>{student.existingDecision && <span className="processed-label">{student.existingDecision === 'Result Pending' ? 'Pending — ready to resolve' : student.existingDecision}</span>}</td>
            <td><strong>{student.attendancePercentage === null ? 'No data' : `${student.attendancePercentage}%`}</strong><small>{student.presentDays}/{student.attendanceDays} present</small></td>
            <td><strong className={student.resultAverage !== null && student.resultAverage >= 60 ? 'text-success' : 'text-danger'}>{student.resultAverage === null ? 'Pending' : `${student.resultAverage}%`}</strong><small>{student.resultAverage === null ? 'Results incomplete' : student.resultAverage >= 60 ? 'Passed' : 'Failed — remains in class'}</small></td>
            <td><strong className={student.outstandingFees > 0 ? 'text-danger' : 'text-success'}>Rs. {student.outstandingFees.toLocaleString()}</strong></td>
            <td><span className={`decision-pill ${statusClass(decision.decision)}`}>{decision.decision || 'Result Pending'}</span><small>{decision.label}</small></td>
            <td><div className="automatic-promotion-action"><strong>{decision.decision === 'Promoted' ? data.course.nextCourse : decision.decision === 'Graduated' ? 'Program completed' : decision.label}</strong><button className="btn btn-primary" disabled={saving || finalized || !actionable} onClick={() => processOne(student.id)}>{decision.decision === 'Graduated' ? <><GraduationCap size={15}/> Graduate</> : decision.decision === 'Repeat Class' ? <><Clock3 size={15}/> Keep in Class</> : <><TrendingUp size={15}/> Promote Student</>}</button></div></td>
          </tr>;
        })}
      </tbody></table>{!data.students.length && <EmptyState icon={Users} title="No eligible students" text="This class has no active students awaiting promotion."/>}</div>
      {data.students.length > 0 && <div className="promotion-confirm-bar"><div><Sparkles size={20}/><span><strong>{selectedCount} passed students ready</strong><small>Only students with a result average of 60% or above are selected.</small></span></div><button className="btn btn-primary" disabled={saving || !selectedCount} onClick={process}>{saving ? 'Promoting…' : 'Promote All Passed Students'}</button></div>}
    </section>}
  </>;
}

function HistoryView({ rows, sessions, search, setSearch, session, setSession, decision, setDecision, download }) {
  return <section className="academic-panel"><HistoryToolbar search={search} setSearch={setSearch}><select className="input-field" value={session} onChange={(event) => setSession(event.target.value)}><option value="all">All sessions</option>{sessions.map((item) => <option key={item.id} value={item.name}>{item.name}</option>)}</select><select className="input-field" value={decision} onChange={(event) => setDecision(event.target.value)}><option value="all">All decisions</option>{outcomes.map((item) => <option key={item}>{item}</option>)}</select><button className="btn btn-primary" disabled={!rows.length} onClick={download}><Download size={16}/> Download PDF</button></HistoryToolbar><DecisionTable rows={rows}/></section>;
}

function GraduateView({ rows, search, setSearch, download }) {
  return <><section className="graduate-hero"><span><Award size={31}/></span><div><small>OFFICIAL ALUMNI REGISTER</small><h2>{rows.length} Graduated Students</h2><p>Students remain in permanent history and are never deleted from the system.</p></div><button className="btn btn-primary" disabled={!rows.length} onClick={download}><Download size={17}/> Download Graduate List</button></section><section className="academic-panel"><HistoryToolbar search={search} setSearch={setSearch}/><DecisionTable rows={rows}/></section></>;
}

function HistoryToolbar({ search, setSearch, children }) { return <div className="academic-history-toolbar"><div className="academic-search"><Search size={17}/><input className="input-field" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search student, class, session, or decision"/></div>{children}</div>; }
function DecisionTable({ rows }) { return <div className="promotion-table-wrap"><table className="promotion-table history"><thead><tr><th>Student</th><th>Session</th><th>Previous Class</th><th>New Class</th><th>Decision</th><th>Effective Date</th><th>Processed By</th><th>Notes</th></tr></thead><tbody>{rows.map((row) => <tr key={row.id}><td><strong>{row.studentName}</strong><small>{row.studentId}</small></td><td>{row.sessionName}</td><td>{row.fromCourse}</td><td>{row.toCourse || '—'}</td><td><span className={`decision-pill ${statusClass(row.decision)}`}>{row.decision}</span></td><td>{row.effectiveDate}</td><td>{row.processedBy}</td><td>{row.notes || '—'}</td></tr>)}</tbody></table>{!rows.length && <EmptyState icon={History} title="No records found" text="Processed session decisions will appear here permanently."/>}</div>; }
function EmptyState({ icon: Icon, title, text }) { return <div className="academic-empty"><Icon size={34}/><strong>{title}</strong><p>{text}</p></div>; }
