import React from 'react';
import StatsCard from '../../components/charts/StatsCard';
import { Heart, Home, Target, TrendingUp, Users } from 'lucide-react';
import { useData } from '../../contexts/DataContext';
import { useToast } from '../../contexts/ToastContext';
import { useAuth } from '../../contexts/AuthContext';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  Filler
} from 'chart.js';
import { Line, Doughnut, Bar } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale, LinearScale, PointElement, LineElement, BarElement, ArcElement, Title, Tooltip, Legend, Filler
);

export default function AdminDashboard() {
  const { user } = useAuth();
  const { students, rooms, donations, needs } = useData();
  const { showToast } = useToast();
  
  const totalStudents = students ? students.length : 0;
  const totalCapacity = rooms ? rooms.reduce((acc, r) => acc + (r.capacity || 0), 0) : 0;
  const totalOccupied = rooms ? rooms.reduce((acc, r) => acc + (r.occupied || 0), 0) : 0;
  const totalDonations = donations ? donations.reduce((acc, d) => acc + (Number(d.amount) || 0), 0) : 0;

  const needsCompleted = needs ? needs.filter(n => n.status === 'Completed').length : 0;
  const needsPending = needs ? needs.filter(n => n.status === 'Pending').length : 0;
  const needsInProgress = needs ? needs.filter(n => n.status === 'In Progress').length : 0;

  // Generate Recent Activities dynamically from donations
  const recentActivities = donations ? [...donations].reverse().slice(0, 3).map((d, index) => ({
    id: index,
    action: `Received Donation for ${d.need}`,
    user: 'Donor',
    date: d.date || 'Recently',
    status: 'Completed'
  })) : [];
  if (recentActivities.length === 0) {
    recentActivities.push({ id: 1, action: 'No recent activities', user: '-', date: '-', status: 'Pending' });
  }

  const monthKeys = Array.from({ length: 6 }, (_, index) => {
    const date = new Date();
    date.setMonth(date.getMonth() - (5 - index));
    return { key: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`, label: date.toLocaleString('en', { month: 'short' }) };
  });
  const monthlyDonations = Object.fromEntries(monthKeys.map(({ key }) => [key, 0]));
  donations?.forEach((donation) => {
    const key = String(donation.date || '').slice(0, 7);
    if (key in monthlyDonations) monthlyDonations[key] += Number(donation.amount) || 0;
  });
  const lineData = {
    labels: monthKeys.map(({ label }) => label),
    datasets: [
      {
        label: 'Donations (PKR)',
        data: monthKeys.map(({ key }) => monthlyDonations[key]),
        borderColor: '#b58a45',
        backgroundColor: 'rgba(181, 138, 69, 0.18)',
        tension: 0.4,
        fill: true,
      },
    ],
  };

  const donutData = {
    labels: ['Completed', 'Pending', 'In Progress'],
    datasets: [
      {
        data: [needsCompleted, needsPending, needsInProgress],
        backgroundColor: ['#4caf7d', '#e0a050', '#3b82f6'],
        borderWidth: 0,
      },
    ],
  };

  // Generate Student Stats Data
  const courseCounts = {};
  if (students) {
    students.forEach(s => {
      courseCounts[s.class] = (courseCounts[s.class] || 0) + 1;
    });
  }
  const barData = {
    labels: Object.keys(courseCounts),
    datasets: [
      {
        label: 'Students Enrolled',
        data: Object.values(courseCounts),
        backgroundColor: '#00796b',
      }
    ]
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { labels: { color: '#6d7773' } }
    },
    scales: {
      x: { grid: { color: 'rgba(0,91,80,0.08)' }, ticks: { color: '#6d7773' } },
      y: { grid: { color: 'rgba(0,91,80,0.08)' }, ticks: { color: '#6d7773' } }
    }
  };

  const handleGenerateReport = () => {
    try {
      // Create a CSV report of the system's current state
      const rows = [
        ['Aswaq Ul Khair - System Report', new Date().toLocaleDateString()],
        [],
        ['Metric', 'Value'],
        ['Total Students', totalStudents],
        ['Hostel Occupancy', `${totalOccupied} / ${totalCapacity}`],
        ['Total Donations (Rs)', totalDonations],
        [],
        ['--- STUDENT BREAKDOWN ---'],
        ['ID', 'Name', 'Class', 'Status', 'Guardian']
      ];

      if (students) {
        students.forEach(s => {
          rows.push([s.id, s.name, s.class, s.status, s.guardian]);
        });
      }

      const csvContent = "data:text/csv;charset=utf-8," + rows.map(e => e.join(",")).join("\n");
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement("a");
      link.setAttribute("href", encodedUri);
      link.setAttribute("download", `madrasa_report_${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      showToast('Report generated and downloaded successfully.', 'success');
    } catch {
      showToast('Failed to generate report.', 'error');
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'end', gap: '1rem', flexWrap: 'wrap', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', marginBottom: '0.25rem' }}>Welcome, {user?.name || 'Administrator'}</h1>
        </div>
        <button className="btn btn-primary" onClick={handleGenerateReport}><TrendingUp size={16} /> Generate Report</button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
        <StatsCard title="Total Students" value={totalStudents} icon={<Users size={20} />} color="var(--primary)" />
        <StatsCard title="Hostel Occupancy" value={`${totalOccupied}/${totalCapacity}`} icon={<Home size={20} />} color="var(--danger)" />
        <StatsCard title="Total Donations" value={`Rs. ${totalDonations.toLocaleString()}`} icon={<Heart size={20} />} color="var(--accent)" />
        <StatsCard title="Active Needs" value={needsPending + needsInProgress} icon={<Target size={20} />} color="var(--info)" />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem' }}>
        <div className="glass-card" style={{ height: '400px' }}>
          <h3 style={{ marginBottom: '1rem', color: 'var(--text)' }}>Donation Trend</h3>
          <div style={{ height: '320px' }}>
            <Line data={lineData} options={chartOptions} />
          </div>
        </div>

        <div className="glass-card" style={{ height: '400px' }}>
          <h3 style={{ marginBottom: '1rem', color: 'var(--text)' }}>Student Statistics</h3>
          <div style={{ height: '320px' }}>
            <Bar data={barData} options={chartOptions} />
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(280px, 420px)', gap: '1.5rem', marginTop: '1.5rem' }}>
        <div className="glass-card" style={{ height: '400px' }}>
          <h3 style={{ marginBottom: '1rem', color: 'var(--text)' }}>Needs Status</h3>
          <div style={{ height: '300px', display: 'flex', justifyContent: 'center' }}>
            <Doughnut data={donutData} options={{...chartOptions, scales: {}}} />
          </div>
        </div>
      </div>
      
      <div className="glass-card" style={{ marginTop: '2rem' }}>
        <h3 style={{ marginBottom: '1rem' }}>Recent Activities</h3>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border-glass)' }}>
              <th style={{ padding: '1rem', color: 'var(--text-muted)', fontWeight: '500' }}>Activity</th>
              <th style={{ padding: '1rem', color: 'var(--text-muted)', fontWeight: '500' }}>User</th>
              <th style={{ padding: '1rem', color: 'var(--text-muted)', fontWeight: '500' }}>Date</th>
              <th style={{ padding: '1rem', color: 'var(--text-muted)', fontWeight: '500' }}>Status</th>
            </tr>
          </thead>
          <tbody>
            {recentActivities.map((row) => (
              <tr key={row.id} style={{ borderBottom: '1px solid var(--border-glass)' }}>
                <td style={{ padding: '1rem' }}>{row.action}</td>
                <td style={{ padding: '1rem', color: 'var(--text-muted)' }}>{row.user}</td>
                <td style={{ padding: '1rem', color: 'var(--text-muted)' }}>{row.date}</td>
                <td style={{ padding: '1rem' }}>
                  <span className={`badge ${row.status === 'Completed' ? 'badge-success' : 'badge-warning'}`}>
                    {row.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
