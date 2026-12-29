export const attendanceDate = (value) => String(value || '').slice(0, 10);

export const attendanceCourses = (sessions = []) =>
  [...new Set(sessions.map((session) => session.subject || session.class).filter(Boolean))].sort();

export const filterAttendanceSessions = (
  sessions = [],
  { course = 'all', date } = {},
) => sessions.filter((session) =>
  (course === 'all' || (session.subject || session.class) === course) &&
  (!date || attendanceDate(session.date) === date));

export const summarizeAttendance = (
  sessions = [],
  { course = 'all', date, studentIds } = {},
) => {
  const allowedStudents = studentIds ? new Set(studentIds) : null;
  let present = 0;
  let absent = 0;

  filterAttendanceSessions(sessions, { course, date }).forEach((session) => {
    session.records?.forEach((record) => {
      if (allowedStudents && !allowedStudents.has(record.id)) return;
      if (record.status === 'present') present += 1;
      if (record.status === 'absent') absent += 1;
    });
  });

  const total = present + absent;
  return {
    present,
    absent,
    total,
    percentage: total ? Math.round((present / total) * 100) : 0,
    hasData: total > 0,
  };
};
