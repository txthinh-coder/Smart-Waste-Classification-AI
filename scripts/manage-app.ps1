param(
    [ValidateSet("start", "lan", "stop", "status", "test")]
    [string]$Action = "start"
)

$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
$Frontend = Join-Path $Root "frontend"
$Runtime = Join-Path $Root ".run"
$BackendPidFile = Join-Path $Runtime "backend.pid"
$FrontendPidFile = Join-Path $Runtime "frontend.pid"
$Python = Join-Path $Root ".venv\Scripts\python.exe"
$Vite = Join-Path $Frontend "node_modules\vite\bin\vite.js"
$BackendMarker = "backend.app.main:app"
$FrontendMarker = "node_modules\vite\bin\vite.js"

function Get-OwnedProcess {
    param(
        [string]$PidFile,
        [string]$Executable,
        [string]$CommandMarker
    )

    if (-not (Test-Path $PidFile)) {
        return $null
    }

    $savedPid = 0
    $pidText = (Get-Content -Path $PidFile -Raw).Trim()
    if (-not [int]::TryParse($pidText, [ref]$savedPid)) {
        Remove-Item -Path $PidFile -Force
        return $null
    }

    $process = Get-CimInstance Win32_Process -Filter "ProcessId = $savedPid" -ErrorAction SilentlyContinue
    if ($null -eq $process) {
        Remove-Item -Path $PidFile -Force
        return $null
    }

    $expectedExecutable = [IO.Path]::GetFullPath($Executable)
    $actualExecutable = [IO.Path]::GetFullPath($process.ExecutablePath)
    if ($actualExecutable -ine $expectedExecutable -or $process.CommandLine -notlike "*$CommandMarker*") {
        Write-Warning "PID $savedPid khong khop voi ung dung nay; bo qua de tranh dung nham tien trinh."
        Remove-Item -Path $PidFile -Force
        return $null
    }

    return $process
}

function Start-ManagedProcess {
    param(
        [string]$Name,
        [string]$Executable,
        [string[]]$Arguments,
        [string]$WorkingDirectory,
        [string]$PidFile
    )

    $stdout = Join-Path $Runtime "$Name.log"
    $stderr = Join-Path $Runtime "$Name-error.log"
    $process = Start-Process `
        -FilePath $Executable `
        -ArgumentList $Arguments `
        -WorkingDirectory $WorkingDirectory `
        -RedirectStandardOutput $stdout `
        -RedirectStandardError $stderr `
        -WindowStyle Hidden `
        -PassThru
    Set-Content -Path $PidFile -Value $process.Id -Encoding ASCII
    Write-Host "$Name da khoi dong (PID $($process.Id))."
}

function Stop-ManagedProcess {
    param(
        [string]$Name,
        [string]$PidFile,
        [string]$Executable,
        [string]$CommandMarker
    )

    $process = Get-OwnedProcess -PidFile $PidFile -Executable $Executable -CommandMarker $CommandMarker
    if ($null -eq $process) {
        Write-Host "$Name khong chay."
        return
    }

    $children = @(Get-CimInstance Win32_Process | Where-Object {
        $_.ParentProcessId -eq $process.ProcessId -and $_.CommandLine -like "*$CommandMarker*"
    })
    foreach ($child in $children) {
        Stop-Process -Id $child.ProcessId -Force
        Write-Host "Da dung tien trinh con PID $($child.ProcessId)."
    }

    Stop-Process -Id $process.ProcessId -Force
    Remove-Item -Path $PidFile -Force
    Write-Host "$Name da dung (PID $($process.ProcessId))."
}

function Show-Status {
    param(
        [string]$Name,
        [string]$PidFile,
        [string]$Executable,
        [string]$CommandMarker,
        [string]$Url
    )

    $process = Get-OwnedProcess -PidFile $PidFile -Executable $Executable -CommandMarker $CommandMarker
    if ($null -eq $process) {
        Write-Host "$Name : khong chay"
        return
    }
    Write-Host "$Name : dang chay (PID $($process.ProcessId)) - $Url"
}

if ($Action -eq "stop") {
    Stop-ManagedProcess -Name "Frontend" -PidFile $FrontendPidFile -Executable (Get-Command node.exe -ErrorAction SilentlyContinue).Source -CommandMarker $FrontendMarker
    Stop-ManagedProcess -Name "Backend" -PidFile $BackendPidFile -Executable $Python -CommandMarker $BackendMarker
    exit 0
}

if ($Action -eq "status") {
    $node = Get-Command node.exe -ErrorAction SilentlyContinue
    if ($null -eq $node) {
        Write-Host "Node.js chua duoc tim thay."
    } else {
        $frontendUrl = "http://localhost:5173"
        $savedUrlFile = Join-Path $Runtime "frontend.url"
        if (Test-Path $savedUrlFile) {
            $frontendUrl = (Get-Content -Path $savedUrlFile -Raw).Trim()
        }
        Show-Status -Name "Frontend" -PidFile $FrontendPidFile -Executable $node.Source -CommandMarker $FrontendMarker -Url $frontendUrl
    }
    Show-Status -Name "Backend" -PidFile $BackendPidFile -Executable $Python -CommandMarker $BackendMarker -Url "http://127.0.0.1:8000"
    exit 0
}

if ($Action -eq "test") {
    if (-not (Test-Path $Python)) {
        throw "Khong tim thay .venv. Tao moi truong Python 3.13 theo README.md truoc."
    }
    Push-Location $Root
    try {
        & $Python -m pytest
        if ($LASTEXITCODE -ne 0) {
            exit $LASTEXITCODE
        }
    } finally {
        Pop-Location
    }

    $npm = Get-Command npm.cmd -ErrorAction Stop
    Push-Location $Frontend
    try {
        & $npm.Source run build
        if ($LASTEXITCODE -ne 0) {
            exit $LASTEXITCODE
        }
        & $npm.Source audit
        if ($LASTEXITCODE -ne 0) {
            exit $LASTEXITCODE
        }
    } finally {
        Pop-Location
    }
    exit 0
}

if (-not (Test-Path $Python)) {
    throw "Khong tim thay .venv. Tao moi truong Python 3.13 theo README.md truoc."
}
if (-not (Test-Path $Vite)) {
    throw "Chua co frontend dependencies. Chay 'npm.cmd install' trong thu muc frontend."
}
$node = Get-Command node.exe -ErrorAction Stop
New-Item -ItemType Directory -Path $Runtime -Force | Out-Null

$backendProcess = Get-OwnedProcess -PidFile $BackendPidFile -Executable $Python -CommandMarker $BackendMarker
if ($null -eq $backendProcess) {
    $port8000 = Get-NetTCPConnection -State Listen -LocalPort 8000 -ErrorAction SilentlyContinue
    if ($null -ne $port8000) {
        Write-Warning "Cong 8000 dang duoc su dung (co the backend cu van dang chay). Neu muon chay lai, hay tat tien trinh dang chiem cong 8000."
    } else {
        Start-ManagedProcess `
            -Name "backend" `
            -Executable $Python `
            -Arguments @("-m", "uvicorn", "backend.app.main:app", "--host", "127.0.0.1", "--port", "8000") `
            -WorkingDirectory $Root `
            -PidFile $BackendPidFile
    }
} else {
    Write-Host "Backend da chay (PID $($backendProcess.ProcessId))."
}

$frontendHost = if ($Action -eq "lan") { "0.0.0.0" } else { "127.0.0.1" }
$frontendProcess = Get-OwnedProcess -PidFile $FrontendPidFile -Executable $node.Source -CommandMarker $FrontendMarker
if ($null -eq $frontendProcess) {
    $frontendPort = 5173
    foreach ($candidatePort in @(5173, 5174, 5175)) {
        $listener = Get-NetTCPConnection -State Listen -LocalPort $candidatePort -ErrorAction SilentlyContinue
        if ($null -eq $listener) {
            $frontendPort = $candidatePort
            break
        }
    }

    Start-ManagedProcess `
        -Name "frontend" `
        -Executable $node.Source `
        -Arguments @($Vite, "--host", $frontendHost, "--port", "$frontendPort", "--strictPort", "--bypass-lock") `
        -WorkingDirectory $Frontend `
        -PidFile $FrontendPidFile
    Set-Content -Path (Join-Path $Runtime "frontend.url") -Value "http://localhost:$frontendPort" -Encoding ASCII
} else {
    Write-Host "Frontend da chay (PID $($frontendProcess.ProcessId))."
}

Start-Sleep -Seconds 2
$backendProcess = Get-OwnedProcess -PidFile $BackendPidFile -Executable $Python -CommandMarker $BackendMarker
$frontendProcess = Get-OwnedProcess -PidFile $FrontendPidFile -Executable $node.Source -CommandMarker $FrontendMarker
if ($null -eq $frontendProcess) {
    Write-Host "Frontend khong khoi dong duoc. Kiem tra log trong thu muc .run."
    exit 1
}

Write-Host ""
Write-Host "Ung dung dang chay:"
$frontendUrl = "http://localhost:5173"
$savedUrlFile = Join-Path $Runtime "frontend.url"
if (Test-Path $savedUrlFile) {
    $frontendUrl = (Get-Content -Path $savedUrlFile -Raw).Trim()
}
Write-Host "Giao dien: $frontendUrl"
if ($Action -eq "lan") {
    $frontendPort = ([Uri]$frontendUrl).Port
    $lanIp = Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue |
        Where-Object { $_.IPAddress -notlike "127.*" -and $_.IPAddress -notlike "169.254.*" -and $_.PrefixOrigin -ne "WellKnown" } |
        Select-Object -First 1 -ExpandProperty IPAddress
    if ($lanIp) {
        Write-Host "Mang LAN (dien thoai): http://${lanIp}:$frontendPort"
    } else {
        Write-Host "Mang LAN (dien thoai): mo http://<IP-may-tinh>:$frontendPort (kiem tra bang lenh ipconfig)"
    }
}
Write-Host "API docs:  http://127.0.0.1:8000/docs"
Write-Host "Health:    http://127.0.0.1:8000/api/health"
Write-Host "Dung bang lenh: run.bat stop"
