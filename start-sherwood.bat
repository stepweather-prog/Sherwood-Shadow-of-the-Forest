@echo off
cd /d "%~dp0"
where python >nul 2>nul
if %errorlevel%==0 (
  start "Sherwood Server" /min python server.py
) else (
  start "Sherwood Server" /min py server.py
)
ping -n 3 127.0.0.1 >nul
start "" "http://127.0.0.1:8080"
