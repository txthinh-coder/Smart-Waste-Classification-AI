@echo off
setlocal
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\manage-app.ps1" -Action "lan"
pause
exit /b %ERRORLEVEL%
