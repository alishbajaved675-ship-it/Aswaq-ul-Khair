import React, { useState } from 'react';
import { BookOpen, PlusCircle, Edit, Trash2, Search } from 'lucide-react';
import { useData } from '../../contexts/DataContext';
import { useToast } from '../../contexts/ToastContext';

export default function CourseManagement() {
  const { courses, addCourse, updateCourse, deleteCourse } = useData();
  const { showToast } = useToast();
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [newCourse, setNewCourse] = useState({ name: '', description: '', subjects: '' });

  const filteredCourses = courses ? courses.filter(c => 
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.description?.toLowerCase().includes(searchTerm.toLowerCase())
  ) : [];

  const handleOpenModal = (course = null) => {
    if (course) {
      setEditingId(course.id);
      setNewCourse({ name: course.name, description: course.description || '', subjects: (course.subjects || []).join(', ') });
    } else {
      setEditingId(null);
      setNewCourse({ name: '', description: '', subjects: '' });
    }
    setIsModalOpen(true);
  };

  const handleSaveCourse = async (e) => {
    e.preventDefault();
    try {
      const payload = { ...newCourse, subjects: newCourse.subjects.split(',').map((subject)=>subject.trim()).filter(Boolean) };
      if (editingId) {
        await updateCourse(editingId, payload);
        showToast('Course updated successfully!', 'success');
      } else {
        await addCourse(payload);
        showToast('Course created successfully!', 'success');
      }
      setIsModalOpen(false);
      setEditingId(null);
    } catch (err) {
      showToast('Error: ' + err.message, 'error');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this course? Note: Existing students or teachers mapped to this course will retain the string value, but it won't appear in dropdowns anymore.")) return;
    try {
      await deleteCourse(id);
      showToast('Course deleted.', 'success');
    } catch (err) {
      showToast('Error: ' + err.message, 'error');
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', marginBottom: '0.25rem' }}>Course Configuration</h1>
          <p style={{ color: 'var(--text-muted)' }}>Manage the dynamic list of classes and subjects offered.</p>
        </div>
        <button className="btn btn-primary" onClick={() => handleOpenModal()}>
          <PlusCircle size={18} /> Add Course
        </button>
      </div>

      <div className="glass-card" style={{ marginBottom: '1.5rem' }}>
        <div style={{ position: 'relative' }}>
          <Search size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input 
            type="text" 
            className="input-field" 
            placeholder="Search courses..."
            style={{ paddingLeft: '2.5rem', margin: 0, width: '100%' }}
            value={searchTerm} 
            onChange={e => setSearchTerm(e.target.value)} 
          />
        </div>
      </div>

      <div className="glass-card">
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border-glass)' }}>
              <th style={{ padding: '1rem', color: 'var(--text-muted)', fontWeight: '500' }}>Course Name</th>
              <th style={{ padding: '1rem', color: 'var(--text-muted)', fontWeight: '500' }}>Subjects</th><th style={{ padding: '1rem', color: 'var(--text-muted)', fontWeight: '500' }}>Description</th>
              <th style={{ padding: '1rem', color: 'var(--text-muted)', fontWeight: '500', textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredCourses.map(course => (
              <tr key={course.id} style={{ borderBottom: '1px solid var(--border-glass)' }}>
                <td style={{ padding: '1rem', fontWeight: '500' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <BookOpen size={16} color="var(--primary)" />
                    {course.name}
                  </div>
                </td>
                <td style={{ padding: '1rem', color: 'var(--text-muted)' }}>{course.subjects?.join(', ') || '—'}</td><td style={{ padding: '1rem', color: 'var(--text-muted)' }}>{course.description || '—'}</td>
                <td style={{ padding: '1rem', textAlign: 'right' }}>
                  <button onClick={() => handleOpenModal(course)} style={{ background: 'transparent', border: 'none', color: 'var(--accent)', cursor: 'pointer', padding: '0.25rem' }} title="Edit">
                    <Edit size={16} />
                  </button>
                  <button onClick={() => handleDelete(course.id)} style={{ background: 'transparent', border: 'none', color: 'var(--danger)', cursor: 'pointer', padding: '0.25rem', marginLeft: '0.5rem' }} title="Delete">
                    <Trash2 size={16} />
                  </button>
                </td>
              </tr>
            ))}
            {filteredCourses.length === 0 && (
              <tr><td colSpan="4" style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>No classes configured yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {isModalOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="glass-card animate-fade-in" style={{ width: '100%', maxWidth: '400px', padding: '2rem' }}>
            <h2 style={{ marginBottom: '1.5rem' }}>{editingId ? 'Edit Course' : 'Add New Course'}</h2>
            <form onSubmit={handleSaveCourse} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label className="input-label">Course / Class Name</label>
                <input 
                  type="text" 
                  className="input-field" 
                  required 
                  value={newCourse.name} 
                  onChange={e => setNewCourse({...newCourse, name: e.target.value})} 
                  placeholder="e.g. Year 3 Hifz" 
                />
              </div>
              <div>
                <label className="input-label">Subjects (comma separated)</label><textarea className="input-field" required rows="3" value={newCourse.subjects} onChange={e => setNewCourse({...newCourse, subjects:e.target.value})} placeholder="e.g. Hifz Memorization, Tajweed, Islamic Studies" />
              </div>
              <div>
                <label className="input-label">Description (Optional)</label>
                <textarea 
                  className="input-field" 
                  rows="3" 
                  value={newCourse.description} 
                  onChange={e => setNewCourse({...newCourse, description: e.target.value})} 
                  placeholder="Details about the syllabus..."
                ></textarea>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '1rem' }}>
                <button type="button" className="btn btn-glass" onClick={() => setIsModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editingId ? 'Save Changes' : 'Create Course'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
