#!/usr/bin/env bash
# Titan Shop one-command setup (Linux, macOS, Git Bash or WSL).
#
# Usage:   bash scripts/setup.sh [--no-start]
#
# What it does:
#   1. Checks Node.js (22.12 or newer)
#   2. Installs packages (npm ci)
#   3. Creates .env and a random SESSION_SECRET (only if missing or too short)
#   4. Creates the database and applies migrations
#   5. Creates the owner account (asks for email and a hidden password, only if no owner exists)
#   6. Builds the site and starts it on http://localhost:3000
#
# Non-interactive: set OWNER_EMAIL, OWNER_PASSWORD (and optionally OWNER_NAME) first.
# The password is never written to a file.
set -euo pipefail

cd "$(dirname "$0")/.."

START=1
for arg in "$@"; do
  case "$arg" in
    --no-start) START=0 ;;
    *) echo "گزینه ناشناخته: $arg"; exit 1 ;;
  esac
done

step() { printf '\n== %s\n' "$1"; }
fail() { printf '\nخطا: %s\n' "$1" >&2; exit 1; }

step "بررسی Node.js"
command -v node >/dev/null 2>&1 || fail "Node.js نصب نیست. نسخه ۲۲.۱۲ یا بالاتر را از nodejs.org نصب کنید."
node -e 'const [a,b]=process.versions.node.split(".").map(Number);process.exit(a>22||(a===22&&b>=12)?0:1)' \
  || fail "نسخه Node.js باید ۲۲.۱۲ یا بالاتر باشد. نسخه فعلی: $(node -v)"
echo "Node.js $(node -v) آماده است."

step "نصب وابستگی‌ها (npm ci)"
npm ci

step "فایل تنظیمات .env"
if [ ! -f .env ]; then
  cp .env.example .env
  echo ".env ساخته شد."
fi
node -e '
const fs = require("fs");
const crypto = require("crypto");
const path = ".env";
let text = fs.readFileSync(path, "utf8");
if (/^SESSION_SECRET=.{32,}\r?$/m.test(text)) process.exit(0);
const secret = crypto.randomBytes(48).toString("base64url");
const line = "SESSION_SECRET=" + secret;
text = /^SESSION_SECRET=/m.test(text)
  ? text.replace(/^SESSION_SECRET=.*\r?$/m, line)
  : text + "\n" + line + "\n";
fs.writeFileSync(path, text);
console.log("SESSION_SECRET به‌صورت تصادفی ساخته شد.");
'

step "ساخت دیتابیس و اعمال مهاجرت‌ها"
npm run -s db:apply

step "حساب مالک"
STATUS=$(npm run -s owner:create -- --status | tail -n 1)
if [ "$STATUS" = "owner-exists" ]; then
  echo "حساب مالک از قبل وجود دارد؛ این مرحله رد شد."
else
  if [ -n "${OWNER_EMAIL:-}" ] && [ -n "${OWNER_PASSWORD:-}" ]; then
    email="$OWNER_EMAIL"
    pw="$OWNER_PASSWORD"
    name="${OWNER_NAME:-}"
  elif [ -t 0 ]; then
    email=""
    while [ -z "$email" ]; do
      read -r -p "ایمیل مالک: " email
    done
    read -r -p "نام نمایشی (اختیاری): " name
    while true; do
      read -r -s -p "رمز عبور (حداقل ۱۲ کاراکتر، نمایش داده نمی‌شود): " pw; echo
      read -r -s -p "تکرار رمز عبور: " pw2; echo
      if [ "$pw" != "$pw2" ]; then echo "رمزها یکی نیستند. دوباره وارد کنید."; continue; fi
      if [ "${#pw}" -lt 12 ]; then echo "رمز باید حداقل ۱۲ کاراکتر باشد."; continue; fi
      break
    done
    unset pw2
  else
    fail "برای ساخت حساب مالک به ترمینال تعاملی نیاز است. یا متغیرهای OWNER_EMAIL و OWNER_PASSWORD را تنظیم کنید."
  fi
  OWNER_PASSWORD="$pw" npm run -s owner:create -- --email "$email" --name "${name:-}"
  unset pw OWNER_PASSWORD
  echo "حساب مالک ساخته شد. با همان ایمیل و رمز در /login وارد شوید."
fi

if [ "$START" -eq 0 ]; then
  step "آماده است"
  echo "برای اجرا: npm run build  و سپس  npm run start"
  exit 0
fi

step "ساخت نسخه نهایی"
npm run build

step "اجرای سایت"
echo "سایت روی http://localhost:3000 اجرا می‌شود. برای توقف Ctrl+C را بزنید."
exec npm run start
