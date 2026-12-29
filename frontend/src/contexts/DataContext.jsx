import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../services/api';
import { useAuth } from './AuthContext';

const DataContext = createContext(null);
export const useData = () => useContext(DataContext);
const empty = { students: [], siblings: [], dateSheet: [], scholarships: [], scholarshipPrograms: [], needs: [], rooms: [], results: [], donations: [], inKindDonations: [], zakatProfile: null, announcements: [], notes: [], courseContents: [], fees: [], feeVouchers: [], assignments: [], timetables: [], courses: [], courseProgress: [], attendance: [], allUsers: [], academicSessions: [], progressions: [], promotionHistory: [], graduates: [] };

export function DataProvider({ children }) {
  const [data, setData] = useState(empty);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { user, role } = useAuth();

  const endpoints = useMemo(() => {
    const common = { students: '/students', needs: '/donations/needs', rooms: '/hostel-rooms', results: '/results', announcements: '/announcements', notes: '/notes', assignments: '/assignments', timetables: '/timetables', courses: '/courses', attendance: '/attendance' };
    if (['admin', 'teacher', 'parent', 'student'].includes(role)) common.courseProgress = '/course-progress';
    if (['admin', 'teacher', 'parent', 'student'].includes(role)) common.courseContents = '/course-content';
    if (['admin', 'parent', 'student'].includes(role)) { common.fees = '/fees'; common.feeVouchers = '/fees/vouchers'; }
    if (role === 'student') { common.siblings = '/students/me/siblings'; common.dateSheet = '/student-services/date-sheet'; common.scholarships = '/student-services/scholarships'; common.scholarshipPrograms = '/student-services/scholarship-programs'; }
    if (['admin', 'donor'].includes(role)) { common.donations = '/donations'; common.inKindDonations = '/donations/in-kind'; }
    if (role === 'donor') common.zakatProfile = `/donations/zakat-profile?year=${new Date().getFullYear()}`;
    if (role === 'admin') { common.allUsers = '/users'; common.academicSessions = '/academic-sessions'; common.progressions = '/academic-sessions/progressions'; common.promotionHistory = '/academic-sessions/promotions'; common.graduates = '/academic-sessions/graduates'; }
    return common;
  }, [role]);

  const refresh = useCallback(async (keys) => {
    if (!user) { setData(empty); setLoading(false); return; }
    const selected = keys ? Object.entries(endpoints).filter(([key]) => keys.includes(key)) : Object.entries(endpoints);
    const results = await Promise.allSettled(selected.map(async ([key, path]) => [key, await api(path)]));
    const loaded = results.filter((result) => result.status === 'fulfilled').map((result) => result.value);
    if (loaded.length) setData((previous) => ({ ...previous, ...Object.fromEntries(loaded) }));
    const failed = results.filter((result) => result.status === 'rejected');
    if (failed.length === results.length && failed[0]) throw failed[0].reason;
    setError(failed.length ? `Some information could not be loaded (${failed.length} service${failed.length === 1 ? '' : 's'}).` : null);
  }, [user, endpoints]);

  useEffect(() => { refresh().catch((err) => setError(err.message)).finally(() => setLoading(false)); }, [refresh]);

  const mutate = (method, path, body, refreshKeys) => api(path, { method, body }).then(async (result) => { await refresh(refreshKeys); return result; });
  const create = (path, body, keys) => mutate('POST', path, body, keys);
  const update = (path, body, keys) => mutate('PUT', path, body, keys);
  const remove = (path, keys) => mutate('DELETE', path, undefined, keys);

  const value = {
    ...data, loading, error, refresh,
    addStudent: (body) => create('/students', body, ['students']), updateStudent: (id, body) => update(`/students/${encodeURIComponent(id)}`, body, ['students']), deleteStudent: (id) => remove(`/students/${encodeURIComponent(id)}`, ['students']),
    addNeed: (body) => create('/donations/needs', body, ['needs']), updateNeed: (id, body) => update(`/donations/needs/${encodeURIComponent(id)}`, body, ['needs']), deleteNeed: (id) => remove(`/donations/needs/${encodeURIComponent(id)}`, ['needs']),
    donateToNeed: (id, amount, donationKind = 'General Donation') => create('/donations', { needId: id, amount, donationKind, status: 'Pledged' }, ['needs', 'donations']),
    updateRooms: async (rooms) => { for (const room of rooms) await update(`/hostel-rooms/${encodeURIComponent(room.no)}`, room, []); await refresh(['rooms']); }, updateRoom: (no, body) => update(`/hostel-rooms/${encodeURIComponent(no)}`, body, ['rooms']), addRoom: (body) => create('/hostel-rooms', body, ['rooms']),
    addResult: (body) => create('/results', body, ['results']), addResultsBulk: (body) => create('/results/bulk', body, ['results']), updateResult: (id, body) => update(`/results/${id}`, body, ['results']), deleteResult: (id) => remove(`/results/${id}`, ['results']),
    logDonation: (body) => create('/donations', body, ['needs', 'donations']), deleteDonation: (id) => remove(`/donations/${id}`, ['needs', 'donations']),
    addInKindDonation: (body) => create('/donations/in-kind', body, ['inKindDonations']),
    updateInKindStatus: (id, status) => update(`/donations/in-kind/${id}/status`, { status }, ['inKindDonations']),
    saveZakatProfile: (body) => update('/donations/zakat-profile', body, ['zakatProfile']),
    updateDonationStatus: (id, status) => update(`/donations/${id}/status`, { status }, ['donations', 'needs']),
    recordFeePayment: (body) => create('/fees', { ...body, paymentDate: body.paymentDate || body.date }, ['fees']),
    createFeeVoucher: (body) => create('/fees/vouchers', body, ['feeVouchers']),
    createBulkFeeVouchers: (body) => create('/fees/vouchers/bulk', body, ['feeVouchers']),
    submitFeePayment: (id, body) => {
      const form = new FormData();
      form.append('paymentMethod', body.paymentMethod);
      form.append('transactionReference', body.transactionReference);
      form.append('proof', body.proof);
      return create(`/fees/vouchers/${id}/submit-payment`, form, ['feeVouchers']);
    },
    reviewFeePayment: (id, body) => update(`/fees/vouchers/${id}/review`, body, ['feeVouchers', 'fees']),
    deleteFee: (id) => remove(`/fees/${id}`, ['fees']), postAnnouncement: (body) => create('/announcements', body, ['announcements']), saveAttendance: (body) => create('/attendance', body, ['attendance']),
    addNote: (body) => create('/notes', body, ['notes']), updateNote: (id, body) => update(`/notes/${id}`, body, ['notes']), deleteNote: (id) => remove(`/notes/${id}`, ['notes']),
    addAssignment: (body) => {
      const form = new FormData();
      form.append('title', body.title);
      form.append('subject', body.subject);
      form.append('courseId', body.courseId);
      form.append('description', body.description || '');
      form.append('dueDate', body.dueDate);
      if (body.file) form.append('file', body.file);
      return create('/assignments', form, ['assignments']);
    },
    submitAssignment: (id, file) => {
      const form = new FormData();
      form.append('file', file);
      return create(`/assignments/${id}/submissions`, form, ['assignments']);
    },
    deleteAssignment: (id) => remove(`/assignments/${id}`, ['assignments']),
    addTimetable: (body) => create('/timetables', body, ['timetables']), updateTimetable: (id, body) => update(`/timetables/${id}`, body, ['timetables']), deleteTimetable: (id) => remove(`/timetables/${id}`, ['timetables']),
    updateUser: (id, body) => update(`/users/${id}`, body, ['allUsers']), deleteUser: (id) => remove(`/users/${id}`, ['allUsers']),
    addCourse: (body) => create('/courses', body, ['courses']), updateCourse: (id, body) => update(`/courses/${id}`, body, ['courses']), deleteCourse: (id) => remove(`/courses/${id}`, ['courses']),
    addCourseLesson: (body) => create('/course-progress/lessons', body, ['courseProgress']),
    deleteCourseLesson: (id) => remove(`/course-progress/lessons/${id}`, ['courseProgress']),
    addCourseContent: (body) => { const form=new FormData(); form.append('courseId',body.courseId); form.append('subject',body.subject); form.append('title',body.title); form.append('description',body.description||''); if(body.file) form.append('file',body.file); return create('/course-content',form,['courseContents']); },
    deleteCourseContent: (id) => remove(`/course-content/${id}`, ['courseContents']),
    applyScholarship: (body) => create('/student-services/scholarships', body, ['scholarships']),
    createAcademicSession: (body) => create('/academic-sessions', body, ['academicSessions']),
    updateAcademicSessionStatus: (id, status) => update(`/academic-sessions/${id}/status`, { status }, ['academicSessions']),
    saveCourseProgressions: (rules) => update('/academic-sessions/progressions', { rules }, ['progressions']),
    getPromotionCandidates: (sessionId, courseId) => api(`/academic-sessions/promotion-candidates?sessionId=${encodeURIComponent(sessionId)}&courseId=${encodeURIComponent(courseId)}`),
    processStudentPromotions: (body) => create('/academic-sessions/promotions/bulk', body, ['students', 'academicSessions', 'promotionHistory', 'graduates'])
  };
  return <DataContext.Provider value={value}>{error && <div role="alert" style={{ position: 'fixed', top: '1rem', right: '1rem', zIndex: 3000, maxWidth: '420px', padding: '0.8rem 1rem', borderRadius: '8px', background: 'var(--danger)', color: 'white' }}>Unable to load application data: {error}</div>}{!loading && children}</DataContext.Provider>;
}
