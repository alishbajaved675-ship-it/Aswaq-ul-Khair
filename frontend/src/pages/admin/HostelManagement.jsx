import React, { useState } from 'react';
import { Home, Users, CheckCircle, XCircle, UserMinus, Edit, Search } from 'lucide-react';
import StatsCard from '../../components/charts/StatsCard';
import { useData } from '../../contexts/DataContext';
import { useToast } from '../../contexts/ToastContext';

export default function HostelManagement() {
  const { rooms, students, addRoom, updateRoom } = useData();
  const { showToast } = useToast();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [assignModalRoom, setAssignModalRoom] = useState(null);
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [capacityRoom, setCapacityRoom] = useState(null);
  const [capacityValue, setCapacityValue] = useState('');
  const [search, setSearch] = useState('');
  const [newRoom, setNewRoom] = useState({ no: '', floor: 'Ground Floor', capacity: 4, occupied: 0, status: 'Available', occupants: [] });

  const handleAddRoom = async (e) => {
    e.preventDefault();
    await addRoom({
      no: newRoom.no,
      floor: newRoom.floor,
      capacity: Number(newRoom.capacity),
      occupied: 0,
      status: 'Available'
    });
    setIsModalOpen(false);
    setNewRoom({ no: '', floor: 'Ground Floor', capacity: 4, occupied: 0, status: 'Available' });
    showToast("Room added successfully!", "success");
  };

  const handleRemoveStudent = async (room, studentId) => {
    if(window.confirm("Remove this student from the room?")) {
      const updatedOccupants = room.occupants.filter(o => o.id !== studentId);
      const newOccupied = room.occupied - 1;
      const newStatus = newOccupied >= room.capacity ? 'Full' : 'Available';
      
      await updateRoom(room.no, { occupied: newOccupied, status: newStatus, occupants: updatedOccupants });
      showToast("Student removed from room.", "success");
    }
  };

  const handleAssignStudent = async (e) => {
    e.preventDefault();
    if (!assignModalRoom || !selectedStudentId) return;
    
    if (assignModalRoom.occupied < assignModalRoom.capacity) {
      const student = students.find(s => s.id === selectedStudentId);
      const newOccupied = assignModalRoom.occupied + 1;
      const newStatus = newOccupied >= assignModalRoom.capacity ? 'Full' : 'Available';
      const updatedOccupants = assignModalRoom.occupants ? [...assignModalRoom.occupants, { id: student.id, name: student.name }] : [{ id: student.id, name: student.name }];
      
      await updateRoom(assignModalRoom.no, { occupied: newOccupied, status: newStatus, occupants: updatedOccupants });
      
      setAssignModalRoom(null);
      setSelectedStudentId('');
      showToast("Student assigned to room successfully!", "success");
    }
  };

  const totalCapacity = rooms.reduce((sum, room) => sum + Number(room.capacity || 0), 0);
  const totalOccupied = rooms.reduce((sum, room) => sum + Number(room.occupied || 0), 0);
  const availableBeds = Math.max(totalCapacity - totalOccupied, 0);
  const normalizedSearch = search.trim().toLowerCase();
  const filteredRooms = rooms.filter(room => [room.no,room.floor,room.status,...(room.occupants || []).flatMap(item => [item.id,item.name])].some(value => String(value || '').toLowerCase().includes(normalizedSearch)));

  const handleCapacityUpdate = async (event) => {
    event.preventDefault();
    const capacity = Number(capacityValue);
    if (capacity < capacityRoom.occupied) {
      showToast(`Capacity cannot be lower than ${capacityRoom.occupied} current occupants.`, 'error');
      return;
    }
    try {
      await updateRoom(capacityRoom.no, { capacity, floor: capacityRoom.floor });
      setCapacityRoom(null);
      setCapacityValue('');
      showToast('Room bed capacity updated.', 'success');
    } catch (error) {
      showToast(error.message || 'Unable to update capacity.', 'error');
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', marginBottom: '0.25rem' }}>Hostel Management</h1>
          <p style={{ color: 'var(--text-muted)' }}>Manage room allocations and view occupancy status.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setIsModalOpen(true)}>
          <Home size={18} /> Add New Room
        </button>
      </div>

      {isModalOpen && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.7)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="glass-card" style={{ width: '100%', maxWidth: '500px', padding: '2rem' }}>
            <h2 style={{ marginBottom: '1.5rem' }}>Add New Hostel Room</h2>
            <form onSubmit={handleAddRoom} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label className="input-label">Room Number</label>
                <input type="text" className="input-field" required value={newRoom.no} onChange={e => setNewRoom({...newRoom, no: e.target.value})} placeholder="e.g. 101" />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label className="input-label">Floor</label>
                  <select className="input-field" value={newRoom.floor} onChange={e => setNewRoom({...newRoom, floor: e.target.value})}>
                    <option value="Ground Floor">Ground Floor</option>
                    <option value="First Floor">First Floor</option>
                    <option value="Second Floor">Second Floor</option>
                  </select>
                </div>
                <div>
                  <label className="input-label">Capacity (Beds)</label>
                  <input type="number" className="input-field" required min="1" max="1000" step="1" value={newRoom.capacity} onChange={e => setNewRoom({...newRoom, capacity: e.target.value})} />
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '1rem' }}>
                <button type="button" className="btn btn-glass" onClick={() => setIsModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Add Room</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {assignModalRoom && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.7)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="glass-card" style={{ width: '100%', maxWidth: '500px', padding: '2rem' }}>
            <h2 style={{ marginBottom: '1.5rem' }}>Assign Student to Room {assignModalRoom.no}</h2>
            <form onSubmit={handleAssignStudent} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label className="input-label">Select Student</label>
                <select className="input-field" required value={selectedStudentId} onChange={e => setSelectedStudentId(e.target.value)}>
                  <option value="" disabled>Select an unassigned student</option>
                  {students && students.map(s => {
                    const isAlreadyAssigned = rooms.some(r => r.occupants && r.occupants.some(o => o.id === s.id));
                    if (!isAlreadyAssigned) {
                      return <option key={s.id} value={s.id}>{s.name} ({s.id})</option>;
                    }
                    return null;
                  })}
                </select>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '1rem' }}>
                <button type="button" className="btn btn-glass" onClick={() => setAssignModalRoom(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Confirm Assignment</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {capacityRoom && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="glass-card" style={{ width: '100%', maxWidth: '420px', padding: '2rem' }}>
            <h2 style={{ marginBottom: '0.5rem' }}>Edit Room {capacityRoom.no}</h2>
            <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>Current occupancy: {capacityRoom.occupied}. Capacity cannot be set below this value.</p>
            <form onSubmit={handleCapacityUpdate} style={{ display: 'grid', gap: '1rem' }}>
              <div><label className="input-label">Total Beds / Capacity</label><input type="number" className="input-field" required min={Math.max(1, capacityRoom.occupied)} max="1000" step="1" value={capacityValue} onChange={(e) => setCapacityValue(e.target.value)} /></div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}><button type="button" className="btn btn-glass" onClick={() => setCapacityRoom(null)}>Cancel</button><button className="btn btn-primary">Update Capacity</button></div>
            </form>
          </div>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
        <StatsCard title="Total Capacity" value={totalCapacity} icon={<Users size={20} />} color="var(--primary)" />
        <StatsCard title="Current Occupancy" value={totalOccupied} icon={<CheckCircle size={20} />} color="var(--success)" />
        <StatsCard title="Available Beds" value={availableBeds} icon={<XCircle size={20} />} color="var(--warning)" />
      </div>

      <div className="glass-card" style={{marginBottom:'1rem'}}><div style={{position:'relative'}}><Search size={18} style={{position:'absolute',left:'1rem',top:'50%',transform:'translateY(-50%)',color:'var(--text-muted)'}}/><input className="input-field" style={{margin:0,width:'100%',paddingLeft:'2.6rem'}} value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search room number, floor, status, or occupant"/></div></div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1.5rem' }}>
        {filteredRooms.map((room) => (
          <div key={room.no} className="glass-card" style={{ borderTop: `3px solid ${room.status === 'Full' ? 'var(--danger)' : room.status === 'Available' ? 'var(--success)' : 'var(--warning)'}` }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ fontSize: '1.25rem' }}>Room {room.no}</h3>
              <span className={`badge ${room.status === 'Full' ? 'badge-danger' : room.status === 'Available' ? 'badge-success' : 'badge-warning'}`}>
                {room.status}
              </span>
            </div>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                <span>Floor:</span> <span>{room.floor}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                <span>Occupants:</span> <span><strong style={{color:'white'}}>{room.occupied}</strong> / {room.capacity}</span>
              </div>
            </div>

            <div style={{ width: '100%', height: '6px', background: 'rgba(255,255,255,0.1)', borderRadius: '3px', overflow: 'hidden', marginBottom: '1rem' }}>
              <div style={{ 
                height: '100%', 
                width: `${(room.occupied/room.capacity)*100}%`, 
                background: room.status === 'Full' ? 'var(--danger)' : 'var(--success)'
              }}></div>
            </div>

            {room.occupants && room.occupants.length > 0 && (
              <div style={{ marginBottom: '1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <h4 style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>Occupants:</h4>
                {room.occupants.map(occ => (
                  <div key={occ.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255,255,255,0.02)', padding: '0.5rem', borderRadius: '4px' }}>
                    <span style={{ fontSize: '0.875rem' }}>{occ.name}</span>
                    <button onClick={() => handleRemoveStudent(room, occ.id)} style={{ background: 'transparent', border: 'none', color: 'var(--danger)', cursor: 'pointer' }} title="Remove">
                      <UserMinus size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
              <button className="btn btn-glass" style={{ display: 'flex', justifyContent: 'center', gap: '0.4rem' }} onClick={() => { setCapacityRoom(room); setCapacityValue(String(room.capacity)); }}><Edit size={15} /> Beds</button>
              <button className="btn btn-glass" style={{ display: 'flex', justifyContent: 'center', gap: '0.4rem', opacity: room.status === 'Full' ? 0.5 : 1 }} disabled={room.status === 'Full'} onClick={() => setAssignModalRoom(room)}><Users size={15} /> Assign</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
