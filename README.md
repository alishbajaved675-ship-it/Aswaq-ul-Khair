# Aswaq-ul-Khair (Channels of Goodness)

Aswaq-ul-Khair is a final-year project for Madrassah management and donation tracking. The React frontend uses an Express REST API and MySQL database.

Start with the [installation and evaluation guide](documentation/SETUP.md), then use the [demonstration accounts](DEMO_ACCOUNTS.md). The repository contains application source, dependency lockfiles, SQL schema, migration scripts, tests and Windows startup scripts.

## Architecture

```text
React 19 + Vite (frontend)
                 |
                 | JSON/HTTPS + JWT
                 v
Node.js + Express REST API (backend)
                 |
                 | parameterized SQL + transactions
                 v
MySQL 8 (database/schema.sql)
```

Five roles share the same backend: administrator, teacher, student, parent and donor. Public registration is limited to donors; the administrator manages academic accounts.

## Project structure

```text
Aswaq-ul-Khair_Complete_Project/
|-- frontend/                        active React/Vite application
|-- backend/
|   |-- server.js
|   |-- src/config/                  environment and MySQL connection pool
|   |-- src/controllers/             request handlers and business workflows
|   |-- src/middleware/              JWT/RBAC and centralized errors
|   |-- src/models/                  user data access/serialization
|   |-- src/routes/                  REST routes
|   |-- src/services/                authentication logic
|   |-- src/scripts/seed.js          repeatable development seed
|   `-- test/                         backend tests
|-- database/schema.sql              idempotent MySQL schema
|-- documentation/                   setup and evaluation instructions
|-- START_PROJECT.bat                complete local launcher
`-- DEMO_ACCOUNTS.md                 demonstration logins
```

## Database model

- `users`: authentication identities, bcrypt password hashes, roles and account state.
- `courses`, `students`, `student_guardians`: enrollment and normalized parent-child links.
- `hostel_rooms`, `hostel_allocations`: rooms and student allocations.
- `attendance_sessions`, `attendance_records`: one class/subject/date session with one status per student.
- `results`, `fee_payments`: academic and financial records linked to students.
- `announcements`: messages with optional role targeting.
- `assignments`, `assignment_submissions`: teacher coursework and authenticated PDF/Word file submissions.
- `timetable_entries`: weekly teaching schedule and optional teacher/course relationships.
- `donation_needs`, `donations`: approved campaigns and donor pledges/contributions.
- `in_kind_donations`, `in_kind_donation_items`: structured clothing, footwear, ration and household-goods pledges with exact quantities, units, condition and collection status.
- `app_settings`: administrator-managed global settings.

Primary keys are internal numeric keys; stable public IDs/roll numbers/codes are returned to the UI. Foreign keys enforce relationships, and donation totals/status plus attendance/hostel writes use transactions.

## Setup

### 1. MySQL

Use Node.js 22.12+ and MySQL 8.0+. In MySQL Workbench, open and execute `database/schema.sql`. Alternatively, in Command Prompt or Bash:

```bash
mysql -u root -p < database/schema.sql
```

Use the current schema for a fresh installation. Historical migrations target older versions and should be reviewed before use on existing data. The SQL redirection command above is not PowerShell syntax; Workbench is the easiest Windows option.

### 2. Backend

```bash
cd backend
copy .env.example .env
npm ci
```

Set these variables in `backend/.env`:

- `PORT` (default `5000`)
- `FRONTEND_URL` (default `http://localhost:5173`)
- `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`
- `DB_CONNECTION_LIMIT`
- `JWT_SECRET` (use a random value of at least 32 characters)
- `JWT_EXPIRES_IN`

After configuring the database credentials and a generated JWT secret, run `npm run db:seed` once on a fresh evaluation database, then `npm run dev`. The seed changes demonstration records and rebuilds the timetable; do not use it against real institutional data. See the setup guide for the exact steps.

### 3. Frontend

```bash
cd frontend
copy .env.example .env
npm ci
npm run dev
```

`VITE_API_URL` defaults to `http://localhost:5000/api`. It is the only frontend environment setting; database credentials and JWT secrets stay in the backend.

## Development accounts

Created by `npm run db:seed`:

| Role | Email | Password |
|---|---|---|
| Admin | `admin@aswaq.edu` | `adminpassword` |
| Teacher | `ahmadraza@aswaq.edu` | `teacherpassword` |
| Parent | `abdulrahman@aswaq.edu` | `parentpassword` |
| Student | `muhammadahmad@aswaq.edu` | `studentpassword` |
| Donor | `donor@aswaq.edu` | `donorpassword` |

Change these passwords outside development. Public registration intentionally permits only donor accounts; all madrassah roles are created and managed by the administrator.

## REST API

All routes except login, registration, password-reset request and health require `Authorization: Bearer <token>`.

| Area | Endpoints |
|---|---|
| Auth | `POST /api/auth/login`, `POST /api/auth/register`, `POST /api/auth/forgot-password`, `GET /api/auth/me`, `PUT /api/auth/password` |
| Users | `GET/POST /api/users`, `PUT/DELETE /api/users/:id`, `PUT /api/users/me` |
| Students | `GET/POST /api/students`, `PUT/DELETE /api/students/:id` |
| Courses | `GET/POST /api/courses`, `PUT/DELETE /api/courses/:id` |
| Attendance | `GET/POST /api/attendance` |
| Results | `GET/POST /api/results`, `DELETE /api/results/:id` |
| Fees | `GET/POST /api/fees`, `DELETE /api/fees/:id` |
| Announcements | `GET/POST /api/announcements` |
| Student notes | `GET/POST /api/notes`, `PUT/DELETE /api/notes/:id` |
| Assignments | `GET/POST /api/assignments`, file download endpoints, `POST /api/assignments/:id/submissions` |
| Timetable | `GET/POST /api/timetables`, `PUT/DELETE /api/timetables/:id` |
| Hostel | `GET/POST /api/hostel-rooms`, `PUT /api/hostel-rooms/:roomNo` |
| Donations | `GET/POST /api/donations`, `DELETE /api/donations/:id`, CRUD under `/api/donations/needs`, goods workflows under `/api/donations/in-kind` |
| Settings | `GET/PUT /api/settings` |

Controllers validate request bodies with Zod, SQL uses placeholders, errors have consistent JSON messages, and route middleware enforces admin/teacher/student/parent/donor permissions.

## Portal features

- Administrator: people and parent-child links, classes and subjects, timetable, hostel, fee vouchers and receipt review, donations, reports, announcements, academic sessions and promotions.
- Teacher: assigned classes and subjects, attendance with a seven-day correction window, assessments and results, assignments, course content, lesson progress and timetable.
- Student: enrolled subjects, attendance, published results, assignments and document submission, course content, fees, date sheet, scholarship applications, hostel and sibling information.
- Parent: linked children's attendance, results, progress and timetable; fee vouchers, receipt uploads and notifications.
- Donor: donation needs, money and goods pledges, Zakat and Fitrana calculation, and contribution history.

## Public repository contents

Configuration examples are included; real `.env` files, database runtime files, uploaded documents, receipts, generated reports, caches and dependency folders are excluded. Demo credentials are intentionally documented for local evaluation. Actual uploads and database records remain on the original machine. Fresh installations use the SQL schema and sample seed data.

The Windows launcher checks the configured database and starts the application without reseeding. Optional MySQL helpers target the original computer. Follow `documentation/SETUP.md` for the first-time installation.

## Verification

```bash
cd backend
npm test
npm run test:live

cd ../frontend
npm run build
```

The backend unit tests cover health routing, RBAC rejection and safe user serialization. The live test performs real MySQL/API workflows and modifies records; use a disposable evaluation database. Seed a fresh evaluation database before the live test, which includes approving a demo fee voucher.

A fresh GitHub clone was checked on Windows with Node.js 24.16.0 and a separate MySQL 8.4.7 database. Dependency installation, all 11 backend tests, frontend lint and the production build passed. The live API check passed for all five roles, including linked attendance, matching timetable entries, assignment uploads and downloads, generated course documents, and parent receipt submission, rejection notification and approval. These checks cover the tested paths; evaluators must still configure their own database and environment files as described in [SETUP.md](documentation/SETUP.md).

An automated Chrome check also signed into each role and opened 67 portal routes without JavaScript errors or failed HTTP responses. This checks page loading, not every possible form interaction.

## Migration note

The active frontend does not import Firebase or Firestore. `AuthContext`, `DataContext` and Settings use `src/services/api.js`; application data is stored through the Express API in MySQL. Legacy milestone code exists only in the separate phases-backup folder.

## Remaining optional integrations

- Password-reset requests return a safe generic response but do not send email; SMTP/email-provider integration was deliberately not introduced.
- Donation entries are pledges/status records; there is no payment gateway, by design.
