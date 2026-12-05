@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Instale o Node.js LTS primeiro. & pause & exit /b 1)
start "AQUATICA - servidor local" cmd /k "node scripts\serve.mjs"
timeout /t 2 /nobreak >nul
start "" http://localhost:8765
