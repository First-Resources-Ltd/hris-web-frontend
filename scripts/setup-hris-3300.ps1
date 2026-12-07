# One-time setup of the second local HRIS on port 3300 (UAT with the full data of the old HRIS).
# It starts from a copy of port 3200 (the latest code, settings and masters): the database hris_local is copied to
# hris_full, and .env.hrislocal is copied to .env.hrisfull with only the database, the address and the cookie changed,
# so the keys stay the same and the copied data can be opened. Nothing of port 3200 is changed. No password or key is shown.
# Only this computer can reach it (127.0.0.1). Run it while port 3200 may stay open.
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot; $down = Split-Path $root
$tools = Join-Path $down 'hris-tools'; $app = Join-Path $down 'hris-backend'; $php = Join-Path $tools 'php\php.exe'
$db = Join-Path $tools 'mariadb\bin'; $cnf = Join-Path $tools 'secret\root.cnf'
foreach ($p in $php, "$app\.env.hrislocal", $cnf, "$db\mariadb.exe", "$db\mariadb-dump.exe") { if (-not (Test-Path $p)) { throw "Not found: $p" } }
if (Test-Path "$app\.env.hrisfull") { throw '.env.hrisfull already exists: port 3300 was set up before. Nothing was changed.' }
& "$tools\start-db.ps1"
$sql = { param($q) $q | & "$db\mariadb.exe" "--defaults-extra-file=$cnf" -N; if ($LASTEXITCODE) { throw 'The database command failed. Nothing more was done.' } }
if ((& $sql "SHOW DATABASES LIKE 'hris_full';")) { throw 'The database hris_full already exists. Nothing was changed.' }
$old = @(& $sql "SHOW DATABASES LIKE 'u7165805%';")
if ($old.Count -lt 8) { throw 'The 8 databases of the old HRIS backup (u7165805_...) were not found. Nothing was changed.' }

Write-Host 'Copying the database of port 3200 (hris_local -> hris_full) ...'
& $sql 'CREATE DATABASE hris_full CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;'
$dump = Join-Path $env:TEMP ('hris3300-' + [guid]::NewGuid() + '.sql')
try {
  & "$db\mariadb-dump.exe" "--defaults-extra-file=$cnf" --single-transaction --routines --triggers --hex-blob "--result-file=$dump" hris_local
  if ($LASTEXITCODE) { throw 'hris_local could not be copied.' }
  & "$db\mariadb.exe" "--defaults-extra-file=$cnf" hris_full -e "source $($dump -replace '\\','/')"
  if ($LASTEXITCODE) { throw 'The copy could not be loaded into hris_full.' }
}
finally { if (Test-Path $dump) { Remove-Item -LiteralPath $dump -Force } }

# the owner account of HRIS gets hris_full, and may only read the old HRIS backup (for the import)
$grants = "GRANT ALL ON hris_full.* TO 'hris_owner'@'127.0.0.1' WITH GRANT OPTION;`n"
foreach ($d in $old) { $grants += "GRANT SELECT ON ``$d``.* TO 'hris_owner'@'127.0.0.1';`n" }
& $sql ($grants + 'FLUSH PRIVILEGES;')

# settings of port 3300: a copy of port 3200 with its own database, address and cookie; the old databases of ESS are never written
$lines = Get-Content -LiteralPath "$app\.env.hrislocal" | Where-Object { $_ -notmatch '^(APP_ENV|APP_URL|HRIS_ORIGIN|HRIS_DB_DATABASE|HRIS_COOKIE_NAME|HRIS_LEGACY|HRIS_BACKUP_DIR)=' }
$lines = @('APP_ENV=hrisfull') + $lines + @('APP_URL=http://127.0.0.1:3300', 'HRIS_ORIGIN=http://127.0.0.1:3300', 'HRIS_DB_DATABASE=hris_full', 'HRIS_COOKIE_NAME=hris_session_3300', 'HRIS_LEGACY=off', "HRIS_BACKUP_DIR=$tools\backup-3300")
New-Item -ItemType Directory -Force "$tools\backup-3300" | Out-Null
$lines | Set-Content -LiteralPath "$app\.env.hrisfull" -Encoding ascii
icacls "$app\.env.hrisfull" /inheritance:r /grant:r "$($env:USERNAME):F" | Out-Null

$env:APP_ENV = 'hrisfull'
Push-Location $app
try { & $php artisan hris:migrate; if ($LASTEXITCODE) { throw 'The tables of hris_full could not be prepared.' } }
finally { Pop-Location }
'Port 3300 is ready: a copy of port 3200. Start it with scripts\start-hris-3300.ps1. No password or key was shown.'
