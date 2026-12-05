@echo off
cd /d "%~dp0"
where npm >nul 2>nul || (echo Instale Node.js LTS. & pause & exit /b 1)
where cargo >nul 2>nul || (echo Instale Rust via rustup. & pause & exit /b 1)
if not defined ANDROID_HOME (echo Configure ANDROID_HOME conforme LEIA-ME.md. & pause & exit /b 1)
if not defined NDK_HOME (echo Configure NDK_HOME conforme LEIA-ME.md. & pause & exit /b 1)
if not defined JAVA_HOME (echo Configure JAVA_HOME conforme LEIA-ME.md. & pause & exit /b 1)
call npm install || goto erro
rustup target add aarch64-linux-android armv7-linux-androideabi i686-linux-android x86_64-linux-android || goto erro
if not exist src-tauri\gen\android\gradlew.bat (call npm run android:init || goto erro)
call npm run android:apk || goto erro
echo APK de teste: src-tauri\gen\android\app\build\outputs\apk
pause
exit /b 0
:erro
echo Falha na compilacao. Confira os requisitos no LEIA-ME.md.
pause
exit /b 1
