@echo off
rem HRIS 3300: data production (database hris_full). Biarkan jendela ini terbuka selama memakai HRIS 3300.
rem 3200 (Sugarcane) tetap dinyalakan dengan "Mulai HRIS Server Lokal.cmd".
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy RemoteSigned -File "scripts\start-hris-3300.ps1"
pause
