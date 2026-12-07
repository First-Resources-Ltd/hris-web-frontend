# Saves a copy of the salary keys of the local HRIS server in a file the owner chooses. A key is never shown.
# -Path and -EnvFile are only for tests.
param([string]$Path, [string]$EnvFile)
$ErrorActionPreference = 'Stop'
try {
  $root = Split-Path $PSScriptRoot; $down = Split-Path $root
  if (-not $EnvFile) { $EnvFile = Join-Path $down 'hris-backend\.env.hrislocal' }
  $keys = @(Get-Content -LiteralPath $EnvFile | Where-Object { $_ -match '^HRIS_SALARY_(KEY|OLD_KEYS)=\S' })
  if (@($keys | Where-Object { $_ -match '^HRIS_SALARY_KEY=' }).Count -ne 1) { throw 'Kunci gaji tidak ditemukan.' }
  if (-not $Path) {
    Add-Type -AssemblyName System.Windows.Forms
    $d = New-Object System.Windows.Forms.SaveFileDialog
    $d.Title = 'Simpan kunci gaji (misalnya di USB)'
    $d.Filter = 'File teks (*.txt)|*.txt'
    $d.FileName = 'KUNCI-GAJI-HRIS-' + (Get-Date -Format 'yyyyMMdd-HHmm') + '.txt'
    $d.OverwritePrompt = $false
    if ($d.ShowDialog() -ne 'OK') { Write-Host 'Dibatalkan. Tidak ada file yang disimpan.'; exit 0 }
    $Path = $d.FileName
  }
  $Path = [IO.Path]::GetFullPath($Path)
  foreach ($no in 'new-hris-ai', 'hris-backend', 'hris-tools', 'New HRIS', 'api-new-hris-ai') {
    if ($Path.StartsWith((Join-Path $down $no) + '\', 'OrdinalIgnoreCase')) { throw "Jangan simpan kunci di folder '$no'. Pilih tempat lain, misalnya USB." }
  }
  if (Test-Path -LiteralPath $Path) { throw 'File itu sudah ada. Pilih nama lain.' }
  $text = @('KUNCI DEKRIPSI NOMINAL GAJI HRIS', ('Disimpan: ' + (Get-Date -Format 'dd-MM-yyyy HH:mm')), '',
    'RAHASIA. Simpan minimal dua salinan di tempat berbeda, terpisah dari backup database.',
    'Jangan kirim lewat email atau chat. Kalau semua kunci hilang, nominal gaji tidak bisa dibuka lagi.', '',
    'Cara kerja: AES-256-GCM. Cara membuka data ada di docs/BACKEND-ENKRIPSI-GAJI.md.', 'Jangan ubah baris di bawah ini.', '') + $keys
  # CreateNew never replaces a file
  $s = New-Object IO.FileStream($Path, [IO.FileMode]::CreateNew)
  try { $b = (New-Object Text.UTF8Encoding($false)).GetBytes(($text -join "`r`n") + "`r`n"); $s.Write($b, 0, $b.Length) } finally { $s.Dispose() }
  $back = @(Get-Content -LiteralPath $Path | Where-Object { $_ -match '^HRIS_SALARY_' })
  if (($back -join "`n") -cne ($keys -join "`n")) { throw 'File tersimpan, tetapi isinya tidak sama. Hapus file itu dan coba lagi.' }
  Write-Host 'Kunci gaji sudah disimpan dan isinya sudah dicek:'
  Write-Host $Path
}
catch { Write-Host ('GAGAL: ' + $_.Exception.Message) -ForegroundColor Red; exit 1 }
