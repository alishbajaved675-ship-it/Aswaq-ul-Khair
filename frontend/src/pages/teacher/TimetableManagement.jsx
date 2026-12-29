import React, { useState } from 'react';
import { useData } from '../../contexts/DataContext';
import { useAuth } from '../../contexts/AuthContext';
import { Plus, Trash2, Edit, Search } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';

export default function TimetableManagement() {
  const { timetables, addTimetable, updateTimetable, deleteTimetable, allUsers, courses } = useData();
  const { showToast } = useToast();
  const { role, user } = useAuth();
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState('');
  
  // Default state depends on role
  const getInitialState = () => ({ 
    courseId: '',
    subject: '', 
    teacher: role === 'teacher' ? (user?.displayName || user?.name || '') : '', 
    teacherId: '',
    room: '', 
    day: 'Monday', 
    time: '' 
  });
  
  const [newClass, setNewClass] = useState(getInitialState());

  const teachers = allUsers ? allUsers.filter(u => u.role === 'teacher') : [];
  const normalizedSearch = search.trim().toLowerCase();
  const filteredTimetables = (timetables || []).filter(item => [item.subject,item.teacher,item.day,item.time,item.room].some(value => String(value || '').toLowerCase().includes(normalizedSearch)));

  const handleOpenModal = (t = null) => {
    if (t) {
      setEditingId(t.id);
      setNewClass(t);
    } else {
      setEditingId(null);
      setNewClass(getInitialState());
    }
    setIsModalOpen(true);
  };

  const handleSaveClass = async (e) => {
    e.preventDefault();
    try {
      if (editingId) {
        await updateTimetable(editingId, newClass);
        showToast("Class updated successfully!", "success");
      } else {
        await addTimetable(newClass);
        showToast("Class added to timetable successfully!", "success");
      }
      setIsModalOpen(false);
      setNewClass(getInitialState());
      setEditingId(null);
    } catch (err) {
      showToast("Error saving class: " + err.message, "error");
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm("Are you sure you want to delete this class from the timetable?")) {
      try {
        await deleteTimetable(id);
        showToast("Class deleted.", "success");
      } catch (err) {
        showToast("Error deleting class: " + err.message, "error");
      }
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', marginBottom: '0.25rem' }}>Timetable</h1>
          <p style={{ color: 'var(--text-muted)' }}>Manage class schedules.</p>
        </div>
        {role === 'admin' && <button className="btn btn-primary" onClick={() => handleOpenModal()}>
          <Plus size={18} /> Add Class
        </button>}
      </div>

      <div className="glass-card" style={{marginBottom:'1rem'}}><div style={{position:'relative'}}><Search size={18} style={{position:'absolute',left:'1rem',top:'50%',transform:'translateY(-50%)',color:'var(--text-muted)'}}/><input className="input-field" style={{margin:0,width:'100%',paddingLeft:'2.6rem'}} value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search subject, teacher, day, time, or room"/></div></div>
      <div className="glass-card">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {filteredTimetables.map((t) => (
            <div key={t.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem', background: 'rgba(255,255,255,0.02)', borderRadius: 'var(--radius-sm)' }}>
              <div>
                <h3 style={{ fontSize: '1.1rem', marginBottom: '0.25rem' }}>{t.subject}</h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                  {t.courseName || 'Course not linked'} | {t.day} | {t.time} | Room {t.room} | <span style={{ color: 'var(--primary)' }}>Teacher: {t.teacher}</span>
                </p>
              </div>
              {role === 'admin' && <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button className="btn btn-glass" style={{ padding: '0.4rem', color: 'var(--accent)' }} onClick={() => handleOpenModal(t)}>
                  <Edit size={16} />
                </button>
                <button className="btn btn-glass" style={{ padding: '0.4rem', color: 'var(--danger)' }} onClick={() => handleDelete(t.id)}>
                  <Trash2 size={16} />
                </button>
              </div>}
            </div>
          ))}
          {filteredTimetables.length === 0 && (
            <p style={{ color: 'var(--text-muted)' }}>No timetable entries match your search.</p>
          )}
        </div>
      </div>

      {role === 'admin' && isModalOpen && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.7)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="glass-card animate-fade-in" style={{ width: '100%', maxWidth: '500px', padding: '2rem' }}>
            <h2 style={{ marginBottom: '1.5rem' }}>{editingId ? 'Edit Class' : 'Add Class to Timetable'}</h2>
            <form onSubmit={handleSaveClass} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div><label className="input-label">Class / Program</label><select className="input-field" required value={newClass.courseId || ''} onChange={e=>{const course=courses.find((item)=>item.id===e.target.value);setNewClass({...newClass,courseId:e.target.value,subject:course?.subjects?.[0] || ''});}}><option value="">Select a class...</option>{courses.map(course=><option key={course.id} value={course.id}>{course.name}</option>)}</select></div>
              <div>
                <label className="input-label">Subject</label>
                <select className="input-field" required value={newClass.subject} onChange={e => setNewClass({...newClass, subject: e.target.value})}><option value="" disabled>Select subject</option>{(courses.find((course)=>course.id===newClass.courseId)?.subjects || []).map((subject)=><option key={subject}>{subject}</option>)}</select>
              </div>
              
              <div>
                <label className="input-label">Teacher</label>
                {role === 'admin' ? (
                  <select className="input-field" required value={newClass.teacherId || ''} onChange={e => { const selectedTeacher=teachers.find(t=>t.id===e.target.value); setNewClass({...newClass, teacherId:e.target.value, teacher:selectedTeacher?.name || ''}); }}>
                    <option value="" disabled>Select a Teacher...</option>
                    {teachers.map(t => (
                      <option key={t.id} value={t.id}>{t.name}</option>
                    ))}
                  </select>
                ) : (
                  <input type="text" className="input-field" disabled value={newClass.teacher} />
                )}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label className="input-label">Day</label>
                  <select className="input-field" value={newClass.day} onChange={e => setNewClass({...newClass, day: e.target.value})}>
                    {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map(d => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="input-label">Time (e.g. 09:00 AM)</label>
                  <input type="time" className="input-field" required step="60" value={newClass.time} onChange={e => setNewClass({...newClass, time: e.target.value})} />
                </div>
              </div>
              <div>
                <label className="input-label">Room</label>
                <input type="text" className="input-field" required value={newClass.room} onChange={e => setNewClass({...newClass, room: e.target.value})} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '1rem' }}>
                <button type="button" className="btn btn-glass" onClick={() => setIsModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editingId ? 'Update Class' : 'Save Class'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
