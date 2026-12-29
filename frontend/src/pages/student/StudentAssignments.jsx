import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle2, Clock3, Download, FileCheck2, FileText, Search, Upload, X } from 'lucide-react';
import { useData } from '../../contexts/DataContext';
import { useToast } from '../../contexts/ToastContext';
import { downloadApiFile } from '../../services/api';
import './studentAssignments.css';

const formatDate = (value) => value ? new Date(`${value}T00:00:00`).toLocaleDateString('en-PK', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';
const isOverdue = (assignment) => new Date(`${assignment.dueDate}T23:59:59`) < new Date();

export default function StudentAssignments({ mode = 'summary' }) {
  const { assignments = [], submitAssignment } = useData();
  const { showToast } = useToast();
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const [file, setFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const rows = useMemo(() => assignments.filter((assignment) => {
    const submitted = Boolean(assignment.submissions?.length);
    const matches = [assignment.title, assignment.subject, assignment.description].some((value) => String(value || '').toLowerCase().includes(search.trim().toLowerCase()));
    return matches && (mode !== 'pending' || !submitted);
  }), [assignments, mode, search]);

  const totals = useMemo(() => ({
    all: assignments.length,
    submitted: assignments.filter((item) => item.submissions?.length).length,
    pending: assignments.filter((item) => !item.submissions?.length).length,
    overdue: assignments.filter((item) => !item.submissions?.length && isOverdue(item)).length,
  }), [assignments]);

  useEffect(() => {
    const close = (event) => { if (event.key === 'Escape') setSelected(null); };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, []);

  const download = async (path, name) => {
    try { await downloadApiFile(path, name); }
    catch (error) { showToast(error.message, 'error'); }
  };

  const openUpload = (assignment) => { setSelected(assignment); setFile(null); };
  const closeUpload = () => { if (!submitting) { setSelected(null); setFile(null); } };

  const chooseFile = (event) => {
    const chosen = event.target.files?.[0] || null;
    if (chosen && chosen.size > 10 * 1024 * 1024) {
      event.target.value = '';
      setFile(null);
      return showToast('The assignment file must be 10 MB or smaller.', 'error');
    }
    setFile(chosen);
  };

  const submit = async () => {
    if (!file) return showToast('Select a PDF or Word document first.', 'error');
    setSubmitting(true);
    try {
      await submitAssignment(selected.id, file);
      showToast('Assignment submitted successfully.', 'success');
      setSelected(null);
      setFile(null);
    } catch (error) { showToast(error.message, 'error'); }
    finally { setSubmitting(false); }
  };

  return <div className="assignment-page">
    <header className="assignment-page-header"><div><span>COURSEWORK</span><h1>{mode === 'pending' ? 'Pending Assignments' : 'Assignment Summary'}</h1><p>{mode === 'pending' ? 'Only assignments without a submission are shown here.' : 'Review every assignment, download teacher files, and track submission status.'}</p></div></header>

    <section className="assignment-stats">
      <article><span><FileText size={20}/></span><div><small>All Assignments</small><strong>{totals.all}</strong></div></article>
      <article><span className="success"><CheckCircle2 size={20}/></span><div><small>Submitted</small><strong>{totals.submitted}</strong></div></article>
      <article><span className="warning"><Clock3 size={20}/></span><div><small>Pending</small><strong>{totals.pending}</strong></div></article>
      <article><span className="danger"><Clock3 size={20}/></span><div><small>Overdue</small><strong>{totals.overdue}</strong></div></article>
    </section>

    <section className="assignment-table-card">
      <div className="assignment-toolbar"><div className="assignment-search"><Search size={18}/><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search course, assignment, or details"/></div><span>{rows.length} record{rows.length === 1 ? '' : 's'}</span></div>
      <div className="assignment-table-wrap"><table className="assignment-table"><thead><tr><th>#</th><th>Course / Subject</th><th>Assignment</th><th>Published</th><th>Deadline</th><th>Submission</th><th>Status</th><th>Teacher File</th><th>Action</th></tr></thead><tbody>
        {rows.map((assignment, index) => {
          const submission = assignment.submissions?.[0];
          const overdue = isOverdue(assignment);
          const open = !overdue;
          return <tr key={assignment.id}>
            <td>{index + 1}</td>
            <td><strong>{assignment.courseName}</strong><small>{assignment.subject}</small></td>
            <td><strong>{assignment.title}</strong><small>{assignment.description || 'No additional instructions.'}</small></td>
            <td>{formatDate(assignment.startDate)}</td>
            <td><strong>{formatDate(assignment.dueDate)}</strong></td>
            <td><span className={`assignment-state ${submission ? 'submitted' : 'pending'}`}>{submission ? 'Submitted' : 'Pending'}</span>{submission && <small>{formatDate(String(submission.submittedAt).slice(0,10))}</small>}</td>
            <td><span className={`assignment-state ${open ? 'open' : 'closed'}`}>{open ? 'Open' : 'Closed'}</span></td>
            <td>{assignment.attachmentUrl ? <button className="assignment-link" onClick={() => download(assignment.attachmentUrl, assignment.attachmentName)}><Download size={15}/> Download</button> : <span className="assignment-muted">No file</span>}</td>
            <td>{open ? <button className="assignment-link upload" onClick={() => openUpload(assignment)}><Upload size={15}/>{submission ? 'Replace File' : 'Upload File'}</button> : <span className="assignment-state closed">Closed</span>}</td>
          </tr>;
        })}
        {!rows.length && <tr><td colSpan="9"><div className="assignment-empty"><FileCheck2 size={30}/><strong>{mode === 'pending' ? 'No pending assignments' : 'No assignments found'}</strong><span>{mode === 'pending' ? 'You have submitted all assigned work.' : 'Try changing your search.'}</span></div></td></tr>}
      </tbody></table></div>
    </section>

    {selected && createPortal(<div className="assignment-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) closeUpload(); }}>
      <section className="assignment-upload-modal" role="dialog" aria-modal="true" aria-labelledby="assignment-upload-title">
        <header><div><span>SUBMIT COURSEWORK</span><h2 id="assignment-upload-title">Upload Assignment</h2></div><button aria-label="Close upload" onClick={closeUpload}><X size={20}/></button></header>
        <div className="assignment-upload-info"><div><small>Class / Program</small><strong>{selected.courseName}</strong></div><div><small>Subject</small><strong>{selected.subject}</strong></div><div><small>Assignment Title</small><strong>{selected.title}</strong></div><div><small>Deadline</small><strong>{formatDate(selected.dueDate)}</strong></div></div>
        <div className="assignment-upload-note"><FileCheck2 size={18}/><p>Select the final PDF or Word document carefully. You can replace it only while the assignment remains open.</p></div>
        <label className={`assignment-dropzone${file ? ' has-file' : ''}`}><input type="file" accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={chooseFile}/>{file ? <><FileCheck2 size={30}/><strong>{file.name}</strong><span>{(file.size / 1024 / 1024).toFixed(2)} MB · Click to choose another file</span></> : <><Upload size={30}/><strong>Choose assignment file</strong><span>PDF, DOC, or DOCX · maximum 10 MB</span></>}</label>
        <footer><button className="btn btn-glass" onClick={closeUpload} disabled={submitting}>Cancel</button><button className="btn btn-primary" onClick={submit} disabled={!file || submitting}><Upload size={16}/>{submitting ? 'Uploading…' : 'Upload Assignment'}</button></footer>
      </section>
    </div>, document.body)}
  </div>;
}
