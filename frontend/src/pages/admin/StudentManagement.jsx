import React, { useState } from 'react';
import { Search, UserPlus, Edit, Trash2 } from 'lucide-react';
import { useData } from '../../contexts/DataContext';
import { useToast } from '../../contexts/ToastContext';
import { passwordPattern } from '../../utils/validation';

export default function StudentManagement() {
  const { students, deleteStudent, addStudent, updateStudent, allUsers, courses } = useData();
  const parents = allUsers ? allUsers.filter(u => u.role === 'parent') : [];
  const { showToast } = useToast();

  const [searchTerm, setSearchTerm] = useState('');
  const [classFilter, setClassFilter] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [newStudent, setNewStudent] = useState({ name: '', class: '', age: '', guardian: '', status: 'Active', email: '', password: '', parentId: '' });
  const [editingStudent, setEditingStudent] = useState(null);
  const normalizedSearch = searchTerm.trim().toLowerCase();
  const filteredStudents = students.filter((student) => {
    const matchesSearch = [student.name, student.id, student.guardian, student.email]
      .some((value) => String(value || '').toLowerCase().includes(normalizedSearch));
    const matchesClass = !classFilter || student.class === classFilter;
    return matchesSearch && matchesClass;
  });

  const handleAddStudent = async (e) => {
    e.preventDefault();
    try {
      await addStudent(newStudent);
      
      setIsModalOpen(false);
      setNewStudent({ name: '', class: '', age: '', guardian: '', status: 'Active', email: '', password: '', parentId: '' });
      showToast("Student created successfully!", "success");
    } catch (err) {
      showToast("Error creating student auth: " + err.message, "error");
    }
  };

  const handleUpdateStudent = async (e) => {
    e.preventDefault();
    if (!editingStudent) return;
    try {
      await updateStudent(editingStudent.id, editingStudent);
      setIsEditModalOpen(false);
      setEditingStudent(null);
      showToast("Student updated successfully!", "success");
    } catch (err) {
      showToast("Error updating student: " + err.message, "error");
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm("Are you sure you want to delete this student?")) {
      try {
        await deleteStudent(id);
        showToast("Student deleted successfully!", "success");
      } catch (err) {
        showToast("Error deleting student: " + err.message, "error");
      }
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', marginBottom: '0.25rem' }}>Student Management</h1>
          <p style={{ color: 'var(--text-muted)' }}>Manage enrollments, updates, and student profiles.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setIsModalOpen(true)}>
          <UserPlus size={18} /> Add New Student
        </button>
      </div>

      {isModalOpen && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.7)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="glass-card" style={{ width: '100%', maxWidth: '500px', padding: '2rem' }}>
            <h2 style={{ marginBottom: '1.5rem' }}>Add New Student</h2>
            <form onSubmit={handleAddStudent} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label className="input-label">Student Name</label>
                <input type="text" className="input-field" required value={newStudent.name} onChange={e => setNewStudent({...newStudent, name: e.target.value})} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label className="input-label">Class / Dept</label>
                  <select className="input-field" required value={newStudent.class} onChange={e => setNewStudent({...newStudent, class: e.target.value})}>
                    <option value="" disabled>Select a class...</option>
                    {courses && courses.map(c => (
                      <option key={c.id} value={c.name}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="input-label">Age</label>
                  <input type="number" className="input-field" required min="3" max="100" step="1" value={newStudent.age} onChange={e => setNewStudent({...newStudent, age: e.target.value})} />
                </div>
              </div>
                <div>
                  <label className="input-label">Email (For Login)</label>
                  <input type="email" className="input-field" required value={newStudent.email} onChange={e => setNewStudent({...newStudent, email: e.target.value})} />
                </div>
                <div>
                  <label className="input-label">Password (Temp)</label>
                  <input type="password" className="input-field" required minLength={8} pattern={passwordPattern} title="Use uppercase, lowercase, number and special character" value={newStudent.password} onChange={e => setNewStudent({...newStudent, password: e.target.value})} />
                  <small style={{ color: 'var(--text-muted)' }}>8+ characters with uppercase, lowercase, number and special character.</small>
                </div>
              <div>
                <label className="input-label">Guardian Name</label>
                <input type="text" className="input-field" required value={newStudent.guardian} onChange={e => setNewStudent({...newStudent, guardian: e.target.value})} />
              </div>
              <div>
                <label className="input-label">Link to Parent Account</label>
                <select className="input-field" value={newStudent.parentId} onChange={e => setNewStudent({...newStudent, parentId: e.target.value})}>
                  <option value="">-- No Parent Linked --</option>
                  {parents.map(p => (
                    <option key={p.id} value={p.id}>{p.name} ({p.email})</option>
                  ))}
                </select>
                {parents.length === 0 && <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>No parents registered yet. Parents sign up via the Register page.</p>}
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '1rem' }}>
                <button type="button" className="btn btn-glass" onClick={() => setIsModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save Student & Create Login</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isEditModalOpen && editingStudent && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.7)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="glass-card" style={{ width: '100%', maxWidth: '500px', padding: '2rem' }}>
            <h2 style={{ marginBottom: '1.5rem' }}>Edit Student</h2>
            <form onSubmit={handleUpdateStudent} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label className="input-label">Student Name</label>
                <input type="text" className="input-field" required value={editingStudent.name} onChange={e => setEditingStudent({...editingStudent, name: e.target.value})} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label className="input-label">Class / Dept</label>
                  <select className="input-field" value={editingStudent.class} onChange={e => setEditingStudent({...editingStudent, class: e.target.value})}>
                    {courses && courses.map(c => (
                      <option key={c.id} value={c.name}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="input-label">Age</label>
                  <input type="number" className="input-field" required min="3" max="100" step="1" value={editingStudent.age} onChange={e => setEditingStudent({...editingStudent, age: e.target.value})} />
                </div>
              </div>
              <div>
                <label className="input-label">Status</label>
                <select className="input-field" value={editingStudent.status} onChange={e => setEditingStudent({...editingStudent, status: e.target.value})}>
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                  <option value="On Leave">On Leave</option>
                </select>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '1rem' }}>
                <button type="button" className="btn btn-glass" onClick={() => { setIsEditModalOpen(false); setEditingStudent(null); }}>Cancel</button>
                <button type="submit" className="btn btn-primary">Update Student</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="glass-card" style={{ marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <Search size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input 
              type="text" 
              placeholder="Search by name, ID, or guardian..." 
              className="input-field"
              style={{ width: '100%', paddingLeft: '2.5rem', margin: 0 }}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <select className="input-field" style={{ margin: 0, width: '200px' }} value={classFilter} onChange={(e) => setClassFilter(e.target.value)}>
            <option value="">All Classes</option>
            {courses.map((course) => <option key={course.id} value={course.name}>{course.name}</option>)}
          </select>
        </div>
      </div>

      <div className="glass-card">
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border-glass)' }}>
              <th style={{ padding: '1rem', color: 'var(--text-muted)', fontWeight: '500' }}>Roll No</th>
              <th style={{ padding: '1rem', color: 'var(--text-muted)', fontWeight: '500' }}>Name</th>
              <th style={{ padding: '1rem', color: 'var(--text-muted)', fontWeight: '500' }}>Class / Dept</th>
              <th style={{ padding: '1rem', color: 'var(--text-muted)', fontWeight: '500' }}>Guardian</th>
              <th style={{ padding: '1rem', color: 'var(--text-muted)', fontWeight: '500' }}>Status</th>
              <th style={{ padding: '1rem', color: 'var(--text-muted)', fontWeight: '500', textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredStudents.map((student) => (
              <tr key={student.id} style={{ borderBottom: '1px solid var(--border-glass)', transition: 'var(--transition)' }}>
                <td style={{ padding: '1rem', fontWeight: '500' }}>{student.id}</td>
                <td style={{ padding: '1rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'var(--primary-dark)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem' }}>
                      {student.name.charAt(0)}
                    </div>
                    {student.name}
                  </div>
                </td>
                <td style={{ padding: '1rem', color: 'var(--text-muted)' }}>{student.class}</td>
                <td style={{ padding: '1rem', color: 'var(--text-muted)' }}>{student.guardian}</td>
                <td style={{ padding: '1rem' }}>
                  <span className={`badge ${student.status === 'Active' ? 'badge-success' : 'badge-warning'}`}>
                    {student.status}
                  </span>
                </td>
                <td style={{ padding: '1rem', textAlign: 'right' }}>
                  <button onClick={() => { setEditingStudent(student); setIsEditModalOpen(true); }} style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '0.25rem', marginRight: '0.5rem' }} title="Edit">
                    <Edit size={16} />
                  </button>
                  <button onClick={() => handleDelete(student.id)} style={{ background: 'transparent', border: 'none', color: 'var(--danger)', cursor: 'pointer', padding: '0.25rem' }} title="Delete">
                    <Trash2 size={16} />
                  </button>
                </td>
              </tr>
            ))}
            {filteredStudents.length === 0 && <tr><td colSpan="6" style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>No students match your search.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
