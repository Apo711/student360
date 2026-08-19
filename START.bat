@echo off
title STUDENT360 - He thong Quan ly Ho so Hoc sinh & Ghi nhan Lop hoc
echo ================================================================
echo           STUDENT360 - KHOI DONG HE THONG GIAO VIEN
echo    "Ho so hoc sinh - Ghi nhan moi ngay - Hieu tung em"
echo ================================================================
echo.
echo [1/3] Dang kiem tra Node.js...
node -v >nul 2>&1
if %errorlevel% neq 0 (
    echo [LOI] May tinh cua ban chua cai dat Node.js. Vui long cai dat Node.js tai https://nodejs.org
    pause
    exit /b
)

echo [2/3] Dang khoi dong may chu Student360 tren cong 3000...
start cmd /k "npm run dev"

echo [3/3] Dang mo trinh duyet...
timeout /t 3 >nul
start http://localhost:3000

echo.
echo ================================================================
echo He thong da san sang! Ban co the su dung ngay tren trinh duyet.
echo ================================================================
