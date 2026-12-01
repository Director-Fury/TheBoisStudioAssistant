@echo off
setlocal
cd /d "%~dp0"

set "POWERSHELL=%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe"
if not exist "%POWERSHELL%" (
    echo Windows PowerShell was not found.
    pause
    exit /b 1
)

"%POWERSHELL%" -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\install-titanbot-startup.ps1"
set "RESULT=%ERRORLEVEL%"
if not "%RESULT%"=="0" goto failed

echo.
echo Setup complete. Jarvis is starting, and the desktop shortcut is ready.
pause
exit /b 0

:failed
echo.
echo Setup did not complete. Follow the message above, then run this file again.
pause
exit /b %RESULT%
