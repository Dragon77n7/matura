@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo === Publikacja zmian MaturaPro ===
echo.
echo 1/3 Sprawdzam zadania i kod...
call npm test >nul 2>nul || (echo Testy wykryły błąd. Uruchom "npm test", żeby zobaczyć szczegóły, i popraw go przed publikacją. & pause & exit /b)
echo     OK
echo.
set "OPIS="
set /p "OPIS=2/3 Krótki opis zmian (Enter = Aktualizacja): "
if "%OPIS%"=="" set "OPIS=Aktualizacja"
git add -A
git commit -m "%OPIS%"
echo.
echo 3/3 Wysyłam na GitHub...
git push || (echo Wysyłanie nie powiodło się. Sprawdź internet i logowanie do GitHuba. & pause & exit /b)
echo.
echo Gotowe! Strona w internecie odświeży się w ciągu 1-2 minut.
pause