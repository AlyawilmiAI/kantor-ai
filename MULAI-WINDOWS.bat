@echo off
title Kantor AI Alya
cd /d "%~dp0"
set "NODE=node"
where node >nul 2>nul
if errorlevel 1 (
  if exist "%ProgramFiles%\nodejs\node.exe" (
    set "NODE=%ProgramFiles%\nodejs\node.exe"
  ) else (
    echo.
    echo  Node.js tidak ditemukan di laptop ini.
    echo  1. Jalankan lagi installer node-v26...msi dari folder Downloads sampai muncul tombol Finish.
    echo  2. Restart laptop.
    echo  3. Klik dua kali file ini lagi.
    echo.
    pause
    exit /b
  )
)
echo Menyalakan Kantor AI...
start "" http://localhost:3000
"%NODE%" server.js
echo.
echo Program berhenti. Kalau ada tulisan error di atas, foto layar ini dan kirim ke Claude.
pause
