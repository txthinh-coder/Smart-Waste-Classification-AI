@echo off
setlocal
if "%~1"=="" goto default
set "ACTION=%~1"
goto execute

:default
set "ACTION=start"

:execute
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\manage-app.ps1" -Action "%ACTION%"
if "%~1"=="" pause
exit /b %ERRORLEVEL%
