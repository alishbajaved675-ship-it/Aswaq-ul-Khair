# Install and run for evaluation

## Requirements

- Node.js 22.12 or newer (the frontend uses Vite 8).
- MySQL 8.0 or newer, with a running local server.
- npm, included with Node.js.
- MySQL Workbench or the MySQL command-line client.

Use a separate local evaluation database. The seed creates sample accounts and files, changes existing demo records, and rebuilds the timetable. It must not be run against a live institution's database.

## 1. Get the source

Clone the repository or use GitHub's Code > Download ZIP and extract it. Open the folder containing `frontend`, `backend`, and `database`.

## 2. Create the database

In MySQL Workbench, connect to your local MySQL server, open `database/schema.sql`, and execute the entire script. It creates `aswaq_ul_khair` and the application tables.

For a fresh installation, use the current schema. Do not run historical migrations blindly: some target older schemas and transform existing data.

## 3. Configure the backend

In a terminal at the project root:

```powershell
cd backend
Copy-Item .env.example .env
npm ci
```

Open `backend/.env` and set `DB_USER` and `DB_PASSWORD` for your local MySQL account. Keep `DB_NAME=aswaq_ul_khair`, or change the schema and configuration together. The account needs access to the application database and schema upgrades performed at startup.

Generate a JWT secret with:

```powershell
node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
```

Copy the generated value into `JWT_SECRET` in `.env`. Keep this file local. Do not place database credentials in the frontend.

For a fresh evaluation database, load the sample records once:

```powershell
npm run db:seed
npm run dev
```

The backend normally listens at `http://localhost:5000`. Its health endpoint is `http://localhost:5000/api/health`. A successful health response alone does not prove that all database workflows work.

## 4. Start the frontend

In a second terminal at the project root:

```powershell
cd frontend
Copy-Item .env.example .env
npm ci
npm run dev
```

Open the local address printed by Vite, normally `http://localhost:5173`. `VITE_API_URL` points to `http://localhost:5000/api`. If changing ports, keep the frontend API URL and backend `FRONTEND_URL` consistent.

Use the credentials in [DEMO_ACCOUNTS.md](../DEMO_ACCOUNTS.md). Seeded accounts are for demonstration only. If login fails on an existing database, the account password may have changed; reseeding does not necessarily reset it.

## 5. Files, reports and local launchers

Uploaded receipts and documents are excluded from Git. The app creates upload folders, and the seed generates its own demonstration documents. Existing local uploads are not deleted by these exclusions.

After the first-time setup, the Windows `START_PROJECT.bat` launcher starts both development servers. It expects both `.env` files, installs missing dependencies from the lockfiles, and checks the database using the configured host and port. It does not reseed or replace your data. Start MySQL before using it. The backend applies its runtime compatibility checks at startup.

`database/start-mysql.vbs` and `OPEN_MYSQL_DATA.bat` contain paths for the original MySQL installation. They are optional helpers; use your own running MySQL service or Workbench on another computer. `database/my.ini` is intentionally local and excluded from Git.

This is a web application, not a standalone Windows executable. Source code, dependency lockfiles and startup scripts are supplied. Build the frontend with `npm run build` in `frontend`; the resulting `dist` requires the separately running backend and MySQL. Public hosting and payment-provider integration are separate deployment tasks.

## 6. Verification commands

From `backend`, run `npm test`. From `frontend`, run `npm run build` and `npm run lint`.

`npm run test:live` in `backend` exercises connected API workflows and may create or modify test records. Run it only against a disposable evaluation database with the backend running.

These are available checks, not a claim that every workflow has passed on the evaluator's machine.
