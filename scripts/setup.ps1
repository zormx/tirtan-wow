# Titan Shop one-command setup for Windows PowerShell.
#
# Usage (from the project folder):
#   powershell -ExecutionPolicy Bypass -File scripts\setup.ps1
#   powershell -ExecutionPolicy Bypass -File scripts\setup.ps1 -NoStart
#
# What it does:
#   1. Checks Node.js (22.12 or newer)
#   2. Installs packages (npm ci)
#   3. Creates .env and a random SESSION_SECRET (only if missing or too short)
#   4. Creates the database and applies migrations
#   5. Creates the owner account (asks for email and a hidden password, only if no owner exists)
#   6. Builds the site and starts it on http://localhost:3000
#
# Non-interactive: set $env:OWNER_EMAIL, $env:OWNER_PASSWORD (and optionally $env:OWNER_NAME) first.
# The password is never written to a file.
param([switch]$NoStart)

$ErrorActionPreference = "Continue"
Set-Location (Join-Path $PSScriptRoot "..")

function Step($title) { Write-Host ""; Write-Host "== $title" }
function Fail($message) { Write-Host ""; Write-Host "خطا: $message" -ForegroundColor Red; exit 1 }
function Check($message) { if ($LASTEXITCODE -ne 0) { Fail $message } }

Step "بررسی Node.js"
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  Fail "Node.js نصب نیست. نسخه ۲۲.۱۲ یا بالاتر را از nodejs.org نصب کنید و PowerShell را دوباره باز کنید."
}
$version = (node -p "process.versions.node").Trim()
$parts = $version.Split(".")
if ([int]$parts[0] -lt 22 -or ([int]$parts[0] -eq 22 -and [int]$parts[1] -lt 12)) {
  Fail "نسخه Node.js باید ۲۲.۱۲ یا بالاتر باشد. نسخه فعلی: $version"
}
Write-Host "Node.js $version آماده است."

Step "نصب وابستگی‌ها (npm ci)"
npm ci
Check "npm ci ناموفق بود. اتصال اینترنت را بررسی کنید."

Step "فایل تنظیمات .env"
if (-not (Test-Path ".env")) {
  Copy-Item ".env.example" ".env"
  Write-Host ".env ساخته شد."
}
$envText = Get-Content ".env" -Raw
if ($envText -notmatch '(?m)^SESSION_SECRET=.{32,}\r?$') {
  $bytes = New-Object byte[] 48
  [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
  $secret = [Convert]::ToBase64String($bytes).TrimEnd("=").Replace("+", "-").Replace("/", "_")
  if ($envText -match '(?m)^SESSION_SECRET=') {
    $envText = [regex]::Replace($envText, '(?m)^SESSION_SECRET=.*\r?$', "SESSION_SECRET=$secret")
  } else {
    $envText = $envText + "`r`nSESSION_SECRET=$secret`r`n"
  }
  [System.IO.File]::WriteAllText((Join-Path (Get-Location) ".env"), $envText)
  Write-Host "SESSION_SECRET به‌صورت تصادفی ساخته شد."
}

Step "ساخت دیتابیس و اعمال مهاجرت‌ها"
npm run -s db:apply
Check "ساخت دیتابیس ناموفق بود."

Step "حساب مالک"
$status = (npm run -s owner:create -- --status | Select-Object -Last 1)
if ($status -eq "owner-exists") {
  Write-Host "حساب مالک از قبل وجود دارد؛ این مرحله رد شد."
} else {
  $email = $env:OWNER_EMAIL
  $name = $env:OWNER_NAME
  $pw = $env:OWNER_PASSWORD
  if (-not ($email -and $pw)) {
    $email = ""
    while ([string]::IsNullOrWhiteSpace($email)) { $email = Read-Host "ایمیل مالک" }
    $name = Read-Host "نام نمایشی (اختیاری)"
    while ($true) {
      $secure1 = Read-Host "رمز عبور (حداقل ۱۲ کاراکتر، نمایش داده نمی‌شود)" -AsSecureString
      $secure2 = Read-Host "تکرار رمز عبور" -AsSecureString
      $p1 = [Runtime.InteropServices.Marshal]::PtrToStringBSTR([Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure1))
      $p2 = [Runtime.InteropServices.Marshal]::PtrToStringBSTR([Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure2))
      if ($p1 -ne $p2) { Write-Host "رمزها یکی نیستند. دوباره وارد کنید."; continue }
      if ($p1.Length -lt 12) { Write-Host "رمز باید حداقل ۱۲ کاراکتر باشد."; continue }
      $pw = $p1
      break
    }
  }
  $env:OWNER_PASSWORD = $pw
  npm run -s owner:create -- --email $email --name "$name"
  $created = $LASTEXITCODE
  Remove-Item Env:OWNER_PASSWORD -ErrorAction SilentlyContinue
  $pw = $null
  if ($created -ne 0) { Fail "ساخت حساب مالک ناموفق بود. پیام بالا را بخوانید." }
  Write-Host "حساب مالک ساخته شد. با همان ایمیل و رمز در /login وارد شوید."
}

if ($NoStart) {
  Step "آماده است"
  Write-Host "برای اجرا: npm run build  و سپس  npm run start"
  exit 0
}

Step "ساخت نسخه نهایی"
npm run build
Check "ساخت سایت ناموفق بود."

Step "اجرای سایت"
Write-Host "سایت روی http://localhost:3000 اجرا می‌شود. برای توقف Ctrl+C را بزنید."
npm run start
