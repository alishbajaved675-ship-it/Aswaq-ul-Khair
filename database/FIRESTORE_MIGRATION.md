# Firestore-to-MySQL mapping

| Previous Firebase data | MySQL destination | Migration decision |
|---|---|---|
| Firebase Auth + `users` | `users` | Email is unique, password is a bcrypt hash, and role is server-authorized. Firebase UIDs are replaced by non-sequential `public_id` values. |
| `students` | `students`, `courses`, `student_guardians` | Class strings resolve to course foreign keys. Embedded/single parent IDs become normalized links. |
| `hostelRooms.occupants[]` | `hostel_rooms`, `hostel_allocations` | Occupancy/status are derived from active allocations rather than duplicated counters. |
| `attendance.records[]` | `attendance_sessions`, `attendance_records` | One class/date session owns constrained per-student statuses. |
| `results` | `results` | Student names are no longer the relationship key; each row references a student. |
| `fees` | `fee_payments` | Student, billing period, recorder and payment date are relational columns. |
| `announcements` | `announcements` | Author is a foreign key and optional role targeting is supported. |
| `assignments.submissions[]` | `assignments`, `assignment_submissions` | Submissions are normalized and unique per assignment/student. |
| `timetables` | `timetable_entries` | Teachers/courses can be linked by foreign key while retaining display fields used by the UI. |
| `donationNeeds` | `donation_needs` | Target amount and constrained lifecycle status replace free-form documents. |
| `donations` | `donations` | Every pledge references both a donor and need; totals/status update transactionally. |
| Browser mock settings | `app_settings` | Academic year and maintenance mode persist centrally. |

The old Firestore documents are not automatically imported because no Firebase export is included in the submitted workspace. The development seed recreates the documented demonstration accounts and representative relational records. A production export can be transformed into these tables later without changing the API or UI.
