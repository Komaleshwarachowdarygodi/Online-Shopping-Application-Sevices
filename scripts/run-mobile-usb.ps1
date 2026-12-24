$ErrorActionPreference = 'Stop'
$adb = 'C:\Users\godik\tools\platform-tools\adb.exe'
$mobileDir = Join-Path (Split-Path -Parent $PSScriptRoot) 'mobile'

if (-not (Test-Path $adb)) {
    throw "adb.exe not found at $adb"
}

Write-Host '1) Checking connected Android device over USB...' -ForegroundColor Cyan
$devices = & $adb devices
Write-Host ($devices -join "`n")

if (-not ($devices | Select-String '\tdevice$')) {
    Write-Host ''
    Write-Host 'No authorized Android device detected yet.' -ForegroundColor Yellow
    Write-Host '  - Turn ON Developer Options -> USB Debugging on your phone'
    Write-Host '  - Plug in via USB (set mode to File Transfer / MTP if needed)'
    Write-Host '  - Tap Allow on the "Allow USB debugging?" popup'
    exit 1
}

Write-Host '2) Forwarding API Gateway (8080) & Expo Metro (8085) over USB...' -ForegroundColor Cyan
& $adb reverse tcp:8080 tcp:8080
& $adb reverse tcp:8085 tcp:8085
Write-Host '   Forwarded! Open Expo Go on your phone and enter: exp://127.0.0.1:8085' -ForegroundColor Green

Write-Host '3) Starting Expo Metro on port 8085 (avoids clash with user-service:8081)...' -ForegroundColor Cyan
Set-Location $mobileDir
npx expo start --localhost --port 8085
