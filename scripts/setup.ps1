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
function Fail($message) { Write-Host ""; Write-Host "ERROR: $message" -ForegroundColor Red; exit 1 }
function Check($message) { if ($LASTEXITCODE -ne 0) { Fail $message } }

Step "Checking Node.js"
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  Fail "Node.js is not installed. Install version 22.12 or newer from nodejs.org, then reopen PowerShell."
}
$version = (node -p "process.versions.node").Trim()
$parts = $version.Split(".")
if ([int]$parts[0] -lt 22 -or ([int]$parts[0] -eq 22 -and [int]$parts[1] -lt 12)) {
  Fail "Node.js must be version 22.12 or newer. Current version: $version"
}
Write-Host "Node.js $version is ready."

Step "Installing packages (npm ci)"
npm ci
Check "npm ci failed. Check your internet connection."

Step "Environment file (.env)"
if (-not (Test-Path ".env")) {
  Copy-Item ".env.example" ".env"
  Write-Host ".env created."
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
  Write-Host "A random SESSION_SECRET was created."
}

Step "Creating the database and applying migrations"
npm run -s db:apply
Check "Database setup failed."

Step "Owner account"
$status = (npm run -s owner:create -- --status | Select-Object -Last 1)
if ($status -eq "owner-exists") {
  Write-Host "An owner account already exists. Skipping this step."
} else {
  $email = $env:OWNER_EMAIL
  $name = $env:OWNER_NAME
  $pw = $env:OWNER_PASSWORD
  if (-not ($email -and $pw)) {
    $email = ""
    while ([string]::IsNullOrWhiteSpace($email)) { $email = Read-Host "Owner email" }
    $name = Read-Host "Display name (optional)"
    while ($true) {
      $secure1 = Read-Host "Password (at least 12 characters, hidden)" -AsSecureString
      $secure2 = Read-Host "Repeat password" -AsSecureString
      $p1 = [Runtime.InteropServices.Marshal]::PtrToStringBSTR([Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure1))
      $p2 = [Runtime.InteropServices.Marshal]::PtrToStringBSTR([Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure2))
      if ($p1 -ne $p2) { Write-Host "The passwords do not match. Try again."; continue }
      if ($p1.Length -lt 12) { Write-Host "The password must be at least 12 characters."; continue }
      $pw = $p1
      break
    }
  }
  $env:OWNER_PASSWORD = $pw
  npm run -s owner:create -- --email $email --name "$name"
  $created = $LASTEXITCODE
  Remove-Item Env:OWNER_PASSWORD -ErrorAction SilentlyContinue
  $pw = $null
  if ($created -ne 0) { Fail "Creating the owner account failed. Read the message above." }
  Write-Host "Owner account created. Sign in at /login with that email and password."
}

if ($NoStart) {
  Step "Ready"
  Write-Host "To run the site: npm run build, then npm run start"
  exit 0
}

Step "Building the production version"
npm run build
Check "Building the site failed."

Step "Starting the site"
Write-Host "The site is running at http://localhost:3000. Press Ctrl+C to stop."
npm run start
