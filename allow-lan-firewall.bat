@echo off
setlocal

:: Kiem tra quyen Administrator; neu chua co thi tu dong yeu cau UAC
net session >nul 2>&1
if %errorlevel% neq 0 (
    echo Dang yeu cau quyen Administrator de mo cong Firewall 5173-5175...
    powershell.exe -NoLogo -NoProfile -Command "Start-Process -FilePath '%~f0' -Verb RunAs"
    exit /b
)

set "RULE_NAME=Smart-Waste-Classification-AI LAN"

echo Dang cau hinh Windows Defender Firewall...
netsh advfirewall firewall delete rule name="%RULE_NAME%" >nul 2>&1
netsh advfirewall firewall add rule name="%RULE_NAME%" dir=in action=allow protocol=TCP localport=5173-5175 profile=private enable=yes

if %errorlevel% equ 0 (
    echo.
    echo Da mo Inbound Rule cho cong TCP 5173-5175 (mang Private).
    echo Bay gio ban co the chay run-lan.bat va truy cap tu dien thoai.
) else (
    echo.
    echo Khong the tao Inbound Rule. Hay thu chay file nay bang "Run as administrator".
)

echo.
pause
exit /b %errorlevel%
