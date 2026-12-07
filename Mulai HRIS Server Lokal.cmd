@echo off
rem HRIS dengan server dan database lokal (port 3200). UAT tetap memakai "Mulai HRIS Lokal.cmd" (port 3100).
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy RemoteSigned -File "scripts\start-hris-server.ps1"
pause
