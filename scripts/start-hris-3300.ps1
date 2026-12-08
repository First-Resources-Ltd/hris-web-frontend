# Starts the second local HRIS on port 3300 (database hris_full, the full data of the old HRIS). Port 3200 keeps running.
# Set it up once with scripts\setup-hris-3300.ps1. Only this computer can open it. Stop with Ctrl+C.
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot; $down = Split-Path $root
$tools = Join-Path $down 'hris-tools'; $app = Join-Path $down 'hris-backend'; $php = Join-Path $tools 'php\php.exe'
foreach ($p in $php, "$tools\start-db.ps1", "$app\artisan", "$app\.env.hrisfull") { if (-not (Test-Path $p)) { throw "Not found: $p (run scripts\setup-hris-3300.ps1 first)" } }
if (Test-Path "$app\.env") { throw 'A general .env file was found in the backend folder. Nothing was started.' }
# the PHP processes of 3300 use 3311-3318: 3307 is the database
if (Get-NetTCPConnection -State Listen -LocalPort (@(3300) + (3311..3318)) -ErrorAction SilentlyContinue) { throw 'Port 3300 or a port from 3311 to 3318 is already in use. Close the other HRIS 3300 window.' }
& "$tools\start-db.ps1"
$env:APP_ENV = 'hrisfull'
Push-Location $app
try { & $php artisan hris:migrate; if ($LASTEXITCODE) { throw 'The database tables could not be prepared.' } }
finally { Pop-Location }
& node (Join-Path $PSScriptRoot 'build-hris-server.mjs')
if ($LASTEXITCODE) { throw 'The HRIS screens could not be prepared.' }
$env:HRIS_ENV = 'hrisfull'; $env:HRIS_PORT = '3300'; $env:HRIS_API_PORT = '3311'
# own opcache file cache: without it PHP stops when other PHP servers run ("Opcode handlers are unusable due to ASLR")
if (Test-Path "$tools\php-alt\php.ini") { $env:PHPRC = "$tools\php-alt" }
Start-Process 'http://127.0.0.1:3300'
& node (Join-Path $PSScriptRoot 'serve-hris.mjs')
