@echo off
setlocal
title Aswaq-ul-Khair Launcher
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js was not found. Install Node.js 20 or later, then run this file again.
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

if exist "database\start-mysql.vbs" (
  start "" wscript.exe "database\start-mysql.vbs"
)

echo Waiting for MySQL...
set "MYSQL_READY="
for /l %%A in (1,1,20) do (
  netstat -ano | findstr /R /C:"127.0.0.1:3306 .*LISTENING" >nul
  if not errorlevel 1 (
    set "MYSQL_READY=1"
    goto mysql_ready
  )
  timeout /t 1 /nobreak >nul
)

:mysql_ready
if not defined MYSQL_READY (
  echo MySQL did not start on port 3306. Check database\my.ini and try again.
  pause
  exit /b 1
)

if not exist "backend\node_modules" (
  echo Installing backend dependencies...
  pushd "backend"
  call npm install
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
  call npm install
  if errorlevel 1 (
    popd
    echo Frontend dependency installation failed.
    pause
    exit /b 1
  )
  popd
)

echo Applying safe database upgrades...
pushd "backend"
call npm run db:migrate:assignments >nul
call npm run db:migrate:in-kind >nul
call npm run db:migrate:zakat
call npm run db:migrate:fees
call npm run db:migrate:course-progress
call npm run db:migrate:course-content
if errorlevel 1 (
  popd
  echo Database upgrade failed. Check that MySQL is running, then try again.
  pause
  exit /b 1
)
echo Loading complete demonstration data...
call npm run db:seed
if errorlevel 1 (
  popd
  echo Demo data setup failed. Check the database connection, then try again.
  pause
  exit /b 1
)
popd

start "Aswaq-ul-Khair Backend" cmd.exe /k "cd /d ""%~dp0backend"" && npm run dev"
timeout /t 3 /nobreak >nul
start "Aswaq-ul-Khair Frontend" cmd.exe /k "cd /d ""%~dp0frontend"" && npm run dev"
timeout /t 3 /nobreak >nul
start "" "http://localhost:5173"

echo Aswaq-ul-Khair is starting.
echo Frontend: http://localhost:5173
echo Backend:  http://localhost:5000
exit /b 0
