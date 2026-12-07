@echo off
rem Menyimpan salinan kunci dekripsi gaji ke tempat yang Anda pilih. Kunci tidak ditampilkan di layar.
cd /d "%~dp0"
powershell -NoProfile -STA -ExecutionPolicy RemoteSigned -File "scripts\save-salary-key.ps1"
pause
