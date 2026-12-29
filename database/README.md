# MySQL database

For a fresh evaluation installation, run `schema.sql` with MySQL 8.0 or later, configure `backend/.env`, and then run `npm run db:seed` from `backend`. See [the setup guide](../documentation/SETUP.md). The seed modifies demonstration records and rebuilds the timetable; use a separate evaluation database.

For an existing installation created before the Phase 2/3 enhancement pass, also run `migrations/002_phase2_phase3_enhancements.sql`. The migration preserves existing data, converts legacy `late` attendance to `absent`, and adds notification titles, categorized donations, and relational student notes.

The original Windows PC uses MySQL Community Server 8.4.7 from `C:\MySQL\mysql-8.4.7-winx64`. Its local `my.ini` is excluded from Git. The optional `start-mysql.vbs` helper targets that installation; on another computer, start your own MySQL service and use Workbench or your installed MySQL client.

The schema is normalized around users, students/courses, parent links, hostel allocations, attendance sessions/records, academic results, teacher notes, fees, announcements, assignments/submissions, timetables and categorized donation campaigns/pledges. Foreign keys prevent orphaned records and unique/check constraints prevent common duplicate or invalid data.
