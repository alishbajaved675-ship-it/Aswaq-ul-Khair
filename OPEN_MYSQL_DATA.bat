@echo off
setlocal
title Aswaq-ul-Khair - Complete MySQL Data
cd /d "%~dp0"

set "MYSQL_CLIENT=C:\MySQL\mysql-8.4.7-winx64\bin\mysql.exe"
set "DB_HOST=127.0.0.1"
set "DB_PORT=3306"
set "DB_USER=root"
set "DB_NAME=aswaq_ul_khair"
set "DB_PASSWORD="
for /f "usebackq tokens=1,* delims==" %%A in ("backend\.env") do (
  if /i "%%A"=="DB_HOST" set "DB_HOST=%%B"
  if /i "%%A"=="DB_PORT" set "DB_PORT=%%B"
  if /i "%%A"=="DB_USER" set "DB_USER=%%B"
  if /i "%%A"=="DB_NAME" set "DB_NAME=%%B"
  if /i "%%A"=="DB_PASSWORD" set "DB_PASSWORD=%%B"
)
set "DB_HOST=%DB_HOST:"=%"
set "DB_PORT=%DB_PORT:"=%"
set "DB_USER=%DB_USER:"=%"
set "DB_NAME=%DB_NAME:"=%"
set "DB_PASSWORD=%DB_PASSWORD:"=%"
set "MYSQL_PWD=%DB_PASSWORD%"
if not exist "%MYSQL_CLIENT%" (
  echo MySQL client was not found at %MYSQL_CLIENT%
  pause
  exit /b 1
)

echo ============================================================
echo ASWAQ-UL-KHAIR - COMPLETE DATABASE VIEW
echo Database: aswaq_ul_khair
echo Password hashes are intentionally hidden.
echo ============================================================
echo.

"%MYSQL_CLIENT%" --host="%DB_HOST%" --port="%DB_PORT%" --user="%DB_USER%" --table --default-character-set=utf8mb4 "%DB_NAME%" < "database\VIEW_ALL_DATA.sql"

if errorlevel 1 (
  echo.
  echo Unable to read the database. Start the project first and try again.
  pause
  exit /b 1
)

echo.
echo ============================================================
echo All application data is displayed above.
echo Opening the interactive MySQL prompt now.
echo Examples: SHOW TABLES;  SELECT * FROM students;
echo Type exit to close MySQL.
echo ============================================================
echo.

"%MYSQL_CLIENT%" --host="%DB_HOST%" --port="%DB_PORT%" --user="%DB_USER%" --table --default-character-set=utf8mb4 "%DB_NAME%"
set "MYSQL_PWD="
endlocal
