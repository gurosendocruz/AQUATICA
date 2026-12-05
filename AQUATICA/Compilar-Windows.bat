@echo off
cd /d "%~dp0"
where npm >nul 2>nul || (echo Instale Node.js LTS. & pause & exit /b 1)
where cargo >nul 2>nul || (echo Instale Rust via rustup e reabra o terminal. & pause & exit /b 1)
call npm install || goto erro
call npm run desktop:build || goto erro
echo Instalador: src-tauri\target\release\bundle\nsis
pause
exit /b 0
:erro
echo Falha na compilacao. Confira os requisitos no LEIA-ME.md.
pause
exit /b 1
