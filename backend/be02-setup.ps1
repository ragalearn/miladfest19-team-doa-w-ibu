# Jalankan dari folder backend/ :
#   powershell -ExecutionPolicy Bypass -File .\be02-setup.ps1
# Aman dijalankan berulang (idempotent).
$ErrorActionPreference = 'Stop'
$utf8 = New-Object System.Text.UTF8Encoding $false

# 1) routes/api.php harus ada (Laravel 11+ tidak membuatnya otomatis)
if (-not (Test-Path 'routes/api.php')) {
    Write-Host '[..] routes/api.php belum ada, menjalankan install:api'
    php artisan install:api --without-migration-prompt
}

# 2) daftarkan rute BE-02
$apiPath = (Resolve-Path 'routes/api.php').Path
$api = [System.IO.File]::ReadAllText($apiPath)
if ($api -notmatch 'be02_api\.php') {
    $api = $api.TrimEnd() + "`r`n`r`nrequire __DIR__.'/be02_api.php';`r`n"
    [System.IO.File]::WriteAllText($apiPath, $api, $utf8)
    Write-Host '[OK] require be02_api.php ditambahkan ke routes/api.php'
} else { Write-Host '[SKIP] routes/api.php sudah memuat be02_api.php' }

# 3) User model butuh trait HasApiTokens (Sanctum)
$userPath = (Resolve-Path 'app/Models/User.php').Path
$user = [System.IO.File]::ReadAllText($userPath)
if ($user -notmatch 'HasApiTokens') {
    $user = $user -replace '(use Illuminate\\Notifications\\Notifiable;)', ('$1' + "`r`nuse Laravel\Sanctum\HasApiTokens;")
    $user = $user -replace 'use HasFactory, Notifiable;', 'use HasApiTokens, HasFactory, Notifiable;'
    [System.IO.File]::WriteAllText($userPath, $user, $utf8)
    if ($user -match 'use HasApiTokens') { Write-Host '[OK] HasApiTokens ditambahkan ke User.php' }
    else { Write-Host '[!!] Gagal otomatis. Tambahkan manual di User.php: use Laravel\Sanctum\HasApiTokens; dan  use HasApiTokens, HasFactory, Notifiable;' }
} else { Write-Host '[SKIP] User.php sudah memakai HasApiTokens' }

php artisan optimize:clear | Out-Null
Write-Host ''
Write-Host 'Selesai. Lanjut: php artisan migrate:fresh  lalu  php artisan test --filter=Be02'
