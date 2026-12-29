@echo off
setlocal
title Aswaq-ul-Khair Launcher
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js was not found. Install Node.js 22.12 or later, then run this file again.
  pause
  exit /b 1
)

if not exist "backend\.env" (
  echo Missing backend\.env configuration file.
  pause
  exit /b 1
)

if not exist "frontend\.env" (
  echo Missing frontend\.env configuration file.
  pause
  exit /b 1
)

if exist "database\my.ini" if exist "database\start-mysql.vbs" (
  start "" wscript.exe "database\start-mysql.vbs"
)

if not exist "backend\node_modules" (
  echo Installing backend dependencies...
  pushd "backend"
  call npm ci
  if errorlevel 1 (
    popd
    echo Backend dependency installation failed.
    pause
    exit /b 1
  )
  popd
)

if not exist "frontend\node_modules" (
  echo Installing frontend dependencies...
  pushd "frontend"
  call npm ci
  if errorlevel 1 (
    popd
    echo Frontend dependency installation failed.
    pause
    exit /b 1
  )
  popd
)

echo Checking the configured MySQL connection...
pushd "backend"
node src/scripts/checkDatabase.js
if errorlevel 1 (
  popd
  echo See documentation\SETUP.md for the first-time database setup.
  pause
  exit /b 1
)
popd

echo Existing records are preserved. Demo data is only seeded during initial setup.

start "Aswaq-ul-Khair Backend" cmd.exe /k "cd /d ""%~dp0backend"" && npm run dev"
timeout /t 3 /nobreak >nul
start "Aswaq-ul-Khair Frontend" cmd.exe /k "cd /d ""%~dp0frontend"" && npm run dev"
timeout /t 3 /nobreak >nul
start "" "http://localhost:5173"

echo Aswaq-ul-Khair is starting.
echo Frontend: http://localhost:5173
echo Backend:  http://localhost:5000
exit /b 0
