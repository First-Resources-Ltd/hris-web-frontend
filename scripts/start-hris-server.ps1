# Starts the local HRIS server (port 3200) with the backend: every screen reads and saves through the server. The first time, you create the first Administrator yourself.
# The one-time password is only written to a file on this computer; change it after signing in, then delete the file.
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot; $down = Split-Path $root
$tools = Join-Path $down 'hris-tools'; $app = Join-Path $down 'hris-backend'; $php = Join-Path $tools 'php\php.exe'
foreach ($p in $php, "$tools\start-db.ps1", "$app\artisan", "$app\.env.hrislocal") { if (-not (Test-Path $p)) { throw "Not found: $p" } }
if (Test-Path "$app\.env") { throw 'A general .env file was found in the backend folder. Nothing was started.' }
if (Get-NetTCPConnection -State Listen -LocalPort (3200..3208) -ErrorAction SilentlyContinue) { throw 'A port from 3200 to 3208 is already in use (HRIS uses 3200 and its PHP processes 3201-3208). Close the other HRIS server window.' }
& "$tools\start-db.ps1"
$env:APP_ENV = 'hrislocal'
Push-Location $app
try {
  & $php artisan hris:migrate
  if ($LASTEXITCODE) { throw 'The database tables could not be prepared.' }
  & $php artisan hris:has-users | Out-Null
  $state = $LASTEXITCODE
  if ($state -eq 3) {
    Write-Host ''
    Write-Host 'HRIS on port 3200 has no users yet. Create the first Administrator.'
    $id = (Read-Host 'User ID').Trim(); $name = (Read-Host 'Full name').Trim()
    $file = Join-Path "$tools\secret" ('PASSWORD-AWAL-3200-' + (Get-Date -Format 'yyyyMMdd-HHmmss') + '.txt')
    & $php artisan hris:first-admin $id $name "--file=$file"
    if ($LASTEXITCODE) { throw 'The Administrator was not created. Start again and check the user ID and name.' }
    Start-Process notepad.exe $file
    Write-Host 'The one-time password is open in Notepad. After you change the password, delete this file:'
    Write-Host $file
  }
  elseif ($state) { throw 'The users could not be checked.' }
}
finally { Pop-Location }
& node (Join-Path $PSScriptRoot 'build-hris-server.mjs')
if ($LASTEXITCODE) { throw 'The HRIS screens could not be prepared.' }
Start-Process 'http://127.0.0.1:3200'
& node (Join-Path $PSScriptRoot 'serve-hris.mjs')
