import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import './index.css';
import './pages/teacher/teacherRefinements.css';
import './pages/teacher/teacherStructuredModules.css';

// Layout
import Layout from './components/layout/Layout';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';

import AdminDashboard from './pages/admin/AdminDashboard';
import StudentManagement from './pages/admin/StudentManagement';
import TeacherManagement from './pages/admin/TeacherManagement';
import ParentManagement from './pages/admin/ParentManagement';
import HostelManagement from './pages/admin/HostelManagement';
import DonationManagement from './pages/admin/DonationManagement';
import DonorManagement from './pages/admin/DonorManagement';
import FeeManagement from './pages/admin/FeeManagement';
import AdminReports from './pages/admin/AdminReports';
import CourseManagement from './pages/admin/CourseManagement';
import AcademicSessionManagement from './pages/admin/AcademicSessionManagement';
import Settings from './pages/shared/Settings';
import TimetableManagement from './pages/teacher/TimetableManagement'; // Shared with Admin

import TeacherDashboard from './pages/teacher/TeacherDashboard';
import AttendanceManagement from './pages/teacher/AttendanceManagement';
import ResultManagement from './pages/teacher/ResultManagement';
import AssignmentManagement from './pages/teacher/AssignmentManagement';
import CourseContent from './pages/shared/CourseContent';
import CourseProgressManagement from './pages/teacher/CourseProgressManagement';

import ParentDashboard from './pages/parent/ParentDashboard';
import ParentResults from './pages/parent/ParentResults';
import ParentAttendance from './pages/parent/ParentAttendance';
import ParentTimetable from './pages/parent/ParentTimetable';
import ParentProgress from './pages/parent/ParentProgress';

import StudentDashboard from './pages/student/StudentDashboard';
import StudentAssignments from './pages/student/StudentAssignments';
import StudentTimetable from './pages/student/StudentTimetable';
import StudentCourses from './pages/student/StudentCourses';
import StudentAttendance from './pages/student/StudentAttendance';
import StudentResults from './pages/student/StudentResults';
import StudentFees from './pages/student/StudentFees';
import StudentHostel from './pages/student/StudentHostel';
import StudentDateSheet from './pages/student/StudentDateSheet';
import StudentScholarship from './pages/student/StudentScholarship';
import StudentSiblings from './pages/student/StudentSiblings';
import ParentFees from './pages/parent/ParentFees';

import DonorDashboard from './pages/donor/DonorDashboard';
import DonationNeeds from './pages/donor/DonationNeeds';
import GivingPrograms from './pages/donor/GivingPrograms';
import InKindDonations from './pages/donor/InKindDonations';
import ZakatCalculator from './pages/donor/ZakatCalculator';
import FitranaCalculator from './pages/donor/FitranaCalculator';
import NotificationManagement from './pages/shared/NotificationManagement';

import { DataProvider } from './contexts/DataContext';
import { ToastProvider } from './contexts/ToastContext';

const Unauthorized = () => <div className="p-8 text-center text-danger">Unauthorized Access</div>;

// Role-based Route Guard
const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, role, loading } = useAuth();
  
  if (loading) return <div className="p-8 text-center">Loading...</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (allowedRoles && !allowedRoles.includes(role)) return <Navigate to="/unauthorized" replace />;
  
  return <Layout>{children}</Layout>;
};

// Guard for Login/Register (redirects to dashboard if already logged in)
const PublicRoute = ({ children }) => {
  const { user, role, loading } = useAuth();
  if (loading) return <div className="p-8 text-center">Loading...</div>;
  if (user && role) return <Navigate to={`/${role}`} replace />;
  return children;
};

function App() {
  return (
    <AuthProvider>
      <ToastProvider>
          <DataProvider>
            <Router>
            <Routes>
              <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
              <Route path="/register" element={<PublicRoute><Register /></PublicRoute>} />
              <Route path="/unauthorized" element={<Unauthorized />} />
              
              {/* Admin Routes */}
              <Route path="/admin/*" element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <Routes>
                    <Route path="/" element={<AdminDashboard />} />
                    <Route path="/students" element={<StudentManagement />} />
                    <Route path="/teachers" element={<TeacherManagement />} />
                    <Route path="/parents" element={<ParentManagement />} />
                    <Route path="/hostel" element={<HostelManagement />} />
                    <Route path="/donations" element={<DonationManagement />} />
                    <Route path="/donors" element={<DonorManagement />} />
                    <Route path="/notifications" element={<NotificationManagement />} />
                    <Route path="/fees" element={<FeeManagement />} />
                    <Route path="/reports" element={<AdminReports />} />
                    <Route path="/courses" element={<CourseManagement />} />
                    <Route path="/timetable" element={<TimetableManagement />} />
                    <Route path="/academic-sessions" element={<AcademicSessionManagement mode="sessions" />} />
                    <Route path="/class-progression" element={<AcademicSessionManagement mode="progression" />} />
                    <Route path="/student-promotion" element={<AcademicSessionManagement mode="promotion" />} />
                    <Route path="/promotion-history" element={<AcademicSessionManagement mode="history" />} />
                    <Route path="/graduates" element={<AcademicSessionManagement mode="graduates" />} />
                    <Route path="/settings" element={<Settings />} />
                  </Routes>
                </ProtectedRoute>
              } />
              
              {/* Teacher Routes */}
              <Route path="/teacher/*" element={
                <ProtectedRoute allowedRoles={['teacher']}>
                  <Routes>
                    <Route path="/" element={<TeacherDashboard />} />
                    <Route path="/attendance" element={<Navigate to="/teacher/attendance/mark" replace />} />
                    <Route path="/attendance/mark" element={<AttendanceManagement mode="mark" />} />
                    <Route path="/attendance/modify" element={<AttendanceManagement mode="modify" />} />
                    <Route path="/attendance/summary" element={<AttendanceManagement mode="summary" />} />
                    <Route path="/results" element={<Navigate to="/teacher/results/add" replace />} />
                    <Route path="/results/add" element={<ResultManagement mode="add" />} />
                    <Route path="/results/view" element={<ResultManagement mode="view" />} />
                    <Route path="/assignments" element={<Navigate to="/teacher/assignments/upload" replace />} />
                    <Route path="/assignments/upload" element={<AssignmentManagement mode="upload" />} />
                    <Route path="/assignments/view" element={<AssignmentManagement mode="view" />} />
                    <Route path="/timetable" element={<StudentTimetable />} />
                    <Route path="/notifications" element={<NotificationManagement />} />
                    <Route path="/content" element={<CourseContent />} />
                    <Route path="/notes" element={<CourseContent />} />
                    <Route path="/progress" element={<CourseProgressManagement />} />
                    <Route path="/settings" element={<Settings />} />
                  </Routes>
                </ProtectedRoute>
              } />
              
              {/* Parent/Student Routes */}
              <Route path="/parent/*" element={
                <ProtectedRoute allowedRoles={['parent']}>
                  <Routes>
                    <Route path="/" element={<ParentDashboard />} />
                    <Route path="/attendance" element={<ParentAttendance />} />
                    <Route path="/notifications" element={<NotificationManagement />} />
                    <Route path="/results" element={<ParentResults />} />
                    <Route path="/fees" element={<ParentFees />} />
                    <Route path="/progress" element={<ParentProgress />} />
                    <Route path="/timetable" element={<ParentTimetable />} />
                    <Route path="/settings" element={<Settings />} />
                  </Routes>
                </ProtectedRoute>
              } />
              
              {/* Donor Routes */}
              <Route path="/donor/*" element={
                <ProtectedRoute allowedRoles={['donor']}>
                  <Routes>
                    <Route path="/" element={<DonorDashboard />} />
                    <Route path="/needs" element={<DonationNeeds />} />
                    <Route path="/in-kind" element={<InKindDonations />} />
                    <Route path="/zakat-calculator" element={<Navigate to="/donor/calculations/zakat" replace />} />
                    <Route path="/calculations/zakat" element={<ZakatCalculator />} />
                    <Route path="/calculations/fitrana" element={<FitranaCalculator />} />
                    <Route path="/give" element={<GivingPrograms />} />
                    <Route path="/give/:kind" element={<GivingPrograms />} />
                    <Route path="/settings" element={<Settings />} />
                  </Routes>
                </ProtectedRoute>
              } />

              {/* Student Routes */}
              <Route path="/student/*" element={
                <ProtectedRoute allowedRoles={['student']}>
                  <Routes>
                    <Route path="/" element={<StudentDashboard />} />
                    <Route path="/assignments" element={<Navigate to="/student/assignments/summary" replace />} />
                    <Route path="/assignments/summary" element={<StudentAssignments mode="summary" />} />
                    <Route path="/assignments/pending" element={<StudentAssignments mode="pending" />} />
                    <Route path="/timetable" element={<StudentTimetable />} />
                    <Route path="/courses" element={<StudentCourses />} />
                    <Route path="/content" element={<CourseContent />} />
                    <Route path="/notes" element={<CourseContent />} />
                    <Route path="/attendance" element={<StudentAttendance />} />
                    <Route path="/results" element={<StudentResults />} />
                    <Route path="/fees" element={<StudentFees />} />
                    <Route path="/hostel" element={<StudentHostel />} />
                    <Route path="/date-sheet" element={<StudentDateSheet />} />
                    <Route path="/scholarship" element={<StudentScholarship />} />
                    <Route path="/siblings" element={<StudentSiblings />} />
                    <Route path="/settings" element={<Settings />} />
                  </Routes>
                </ProtectedRoute>
              } />
              
              {/* Default Route */}
              <Route path="/" element={<Navigate to="/login" replace />} />
            </Routes>
          </Router>
        </DataProvider>
      </ToastProvider>
    </AuthProvider>
  );
}

export default App;
