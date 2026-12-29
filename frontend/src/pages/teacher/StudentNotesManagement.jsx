import React, { useState } from 'react';
import { Edit, NotebookPen, Plus, Trash2, Search } from 'lucide-react';
import { useData } from '../../contexts/DataContext';
import { useToast } from '../../contexts/ToastContext';

const blank = { className: '', title: '', note: '' };

export default function StudentNotesManagement() {
  const { students, notes, addNote, updateNote, deleteNote } = useData();
  const { showToast } = useToast();
  const [form, setForm] = useState(blank);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const classes = [...new Set(students.map((student) => student.class).filter(Boolean))].sort();
  const normalizedSearch = search.trim().toLowerCase();
  const filteredNotes = notes.filter(item => [item.title,item.note,item.className,item.studentName,item.date].some(value => String(value || '').toLowerCase().includes(normalizedSearch)));

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      if (editingId) await updateNote(editingId, { title: form.title, note: form.note });
      else await addNote(form);
      setForm(blank);
      setEditingId(null);
      showToast(editingId ? 'Note updated.' : `Note shared with the ${form.className} class.`, 'success');
    } catch (error) {
      showToast(error.message || 'Unable to save note.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (note) => {
    setEditingId(note.id);
    setForm({ className: note.className || '', title: note.title, note: note.note });
  };

  return (
    <div>
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '1.5rem', marginBottom: '0.25rem' }}>Student Notes</h1>
        <p style={{ color: 'var(--text-muted)' }}>Upload guidance, lesson notes, or revision work for every student in a selected class.</p>
      </div>
      <div className="glass-card" style={{ marginBottom: '1.5rem' }}>
        <form onSubmit={save} style={{ display: 'grid', gap: '1rem' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div>
              <label className="input-label">Class</label>
              <select className="input-field" required disabled={Boolean(editingId)} value={form.className} onChange={(e) => setForm({ ...form, className: e.target.value })}>
                <option value="">Select class...</option>
                {classes.map((className) => <option key={className} value={className}>{className}</option>)}
              </select>
            </div>
            <div>
              <label className="input-label">Title</label>
              <input className="input-field" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Surah revision" />
            </div>
          </div>
          <div>
            <label className="input-label">Note</label>
            <textarea className="input-field" required rows="4" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="Write the lesson note or feedback..." />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
            {editingId && <button type="button" className="btn btn-glass" onClick={() => { setEditingId(null); setForm(blank); }}>Cancel</button>}
            <button className="btn btn-primary" disabled={saving}>{editingId ? <Edit size={17} /> : <Plus size={17} />} {saving ? 'Saving...' : editingId ? 'Update Note' : 'Share with Class'}</button>
          </div>
        </form>
      </div>
      <div className="glass-card">
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:'1rem',marginBottom:'1rem',flexWrap:'wrap'}}><h3 style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}><NotebookPen size={18} /> Notes Shared</h3><div style={{position:'relative'}}><Search size={17} style={{position:'absolute',left:'.8rem',top:'50%',transform:'translateY(-50%)',color:'var(--text-muted)'}}/><input className="input-field" style={{margin:0,paddingLeft:'2.3rem'}} value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search notes"/></div></div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {filteredNotes.map((item) => (
            <div key={item.id} style={{ padding: '1rem', background: 'rgba(255,255,255,0.03)', borderRadius: 'var(--radius-sm)', display: 'flex', justifyContent: 'space-between', gap: '1rem' }}>
              <div>
                <strong>{item.title}</strong>
                <div style={{ color: 'var(--accent)', fontSize: '0.8rem', marginTop: '0.2rem' }}>{item.className || 'Class'} · {item.studentName} · {item.date}</div>
                <p style={{ color: 'var(--text-muted)', marginTop: '0.5rem' }}>{item.note}</p>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-start' }}>
                <button onClick={() => startEdit(item)} style={{ border: 0, background: 'transparent', color: 'var(--accent)', cursor: 'pointer' }} title="Edit"><Edit size={16} /></button>
                <button onClick={async () => { if (window.confirm('Delete this note?')) { await deleteNote(item.id); showToast('Note deleted.', 'success'); } }} style={{ border: 0, background: 'transparent', color: 'var(--danger)', cursor: 'pointer' }} title="Delete"><Trash2 size={16} /></button>
              </div>
            </div>
          ))}
          {filteredNotes.length === 0 && <p style={{ color: 'var(--text-muted)' }}>No notes match your search.</p>}
        </div>
      </div>
    </div>
  );
}
