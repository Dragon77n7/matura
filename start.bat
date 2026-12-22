@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul || (echo Nie znaleziono Node.js. Zainstaluj go ze strony https://nodejs.org i spróbuj ponownie. & pause & exit /b)
echo Uruchamiam MaturaPro: http://localhost:8890
echo Aby zatrzymać serwer, zamknij to okno albo naciśnij Ctrl + C.
start "" http://localhost:8890
node server.mjs
pause