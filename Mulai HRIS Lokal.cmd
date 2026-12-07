@echo off
rem Menyalakan HRIS lokal (UAT) di http://localhost:3100 - biarkan jendela ini terbuka selama memakai HRIS.
cd /d "%~dp0"
start "" http://localhost:3100
call npm run uat
pause
