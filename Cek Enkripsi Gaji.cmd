@echo off
rem Menunjukkan bahwa data gaji di database port 3200 tersimpan terenkripsi. Tidak menampilkan angka gaji, nama atau NIK.
cd /d "%USERPROFILE%\Downloads\hris-backend"
set APP_ENV=hrislocal
"%USERPROFILE%\Downloads\hris-tools\php\php.exe" artisan tinker --execute="require '%~dp0scripts\cek-enkripsi-gaji.php';"
pause
