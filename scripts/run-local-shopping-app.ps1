<#
.SYNOPSIS
    Safely initializes and launches CartSphere locally against MySQL database `shopping_app`.
.DESCRIPTION
    - Reads DB_PASSWORD strictly from your local environment variable (Process or User scope).
    - Never writes secrets or passwords to disk or prints them to output.
    - Non-destructive: uses CREATE TABLE IF NOT EXISTS and never drops/deletes existing data.
.EXAMPLE
    .\scripts\run-local-shopping-app.ps1 -InitOnly
    .\scripts\run-local-shopping-app.ps1
#>
param(
    [switch]$InitOnly,
    [string]$DbHost = "localhost",
    [int]$DbPort = 3306,
    [string]$DbName = "shopping_app",
    [string]$DbUser = "root"
)

$ErrorActionPreference = "Stop"

# Resolve DB_PASSWORD from Process or User environment without echoing it
$dbPass = $env:DB_PASSWORD
if ([string]::IsNullOrEmpty($dbPass)) {
    $dbPass = [Environment]::GetEnvironmentVariable("DB_PASSWORD", "User")
    if (-not [string]::IsNullOrEmpty($dbPass)) {
        $env:DB_PASSWORD = $dbPass
    }
}
if ([string]::IsNullOrEmpty($dbPass)) {
    Write-Error "DB_PASSWORD environment variable is not set. Set it with: [Environment]::SetEnvironmentVariable('DB_PASSWORD', '<your-password>', 'User') and open a new terminal."
    exit 1
}

$env:DB_HOST = $DbHost
$env:DB_PORT = "$DbPort"
$env:DB_NAME = $DbName
$env:DB_USERNAME = $DbUser
$env:EUREKA_PREFER_IP = "false"
$env:EUREKA_INSTANCE_HOSTNAME = "localhost"

# Force JDK 21 for Maven / Spring Boot
$jdk21 = "C:\Program Files\Eclipse Adoptium\jdk-21.0.13.10002-hotspot"
if (Test-Path $jdk21) {
    $env:JAVA_HOME = $jdk21
    $env:Path = "$jdk21\bin;$env:Path"
}

$projectRoot = Split-Path -Parent $PSScriptRoot
$schemaFile = Join-Path $projectRoot "database\shopping_app-schema.sql"
$mysqlExe = "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe"
$mvnCmd = "C:\Users\godik\tools\apache-maven-3.9.16\bin\mvn.cmd"

if (-not (Test-Path $mysqlExe)) {
    $found = Get-Command mysql -ErrorAction SilentlyContinue
    if ($found) { $mysqlExe = $found.Source } else { throw "mysql.exe not found." }
}

Write-Host "1) Verifying MySQL connection to $DbHost`:$DbPort/$DbName as $DbUser..." -ForegroundColor Cyan
$env:MYSQL_PWD = $dbPass
try {
    Get-Content $schemaFile -Raw | & $mysqlExe -h $DbHost -P $DbPort -u $DbUser --default-character-set=utf8mb4
    if ($LASTEXITCODE -ne 0) { throw "Schema initialization failed (exit $LASTEXITCODE)." }

    Write-Host "   Connected! Tables in '$DbName':" -ForegroundColor Green
    & $mysqlExe -h $DbHost -P $DbPort -u $DbUser -D $DbName -e "SHOW TABLES; SELECT COUNT(*) AS product_count FROM products;"
    if ($LASTEXITCODE -ne 0) { throw "Verification query failed." }
} finally {
    Remove-Item Env:MYSQL_PWD -ErrorAction SilentlyContinue
}

if ($InitOnly) {
    Write-Host "Database verification complete (-InitOnly)." -ForegroundColor Green
    exit 0
}

# Generate ephemeral strong secrets for local session if not already set
if ([string]::IsNullOrEmpty($env:JWT_SECRET)) {
    $bytes = New-Object byte[] 48
    [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
    $env:JWT_SECRET = [Convert]::ToBase64String($bytes)
    Write-Host "Generated ephemeral session JWT_SECRET (not saved to disk)." -ForegroundColor Yellow
}
if ([string]::IsNullOrEmpty($env:INTERNAL_SERVICE_KEY)) {
    $bytes = New-Object byte[] 32
    [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
    $env:INTERNAL_SERVICE_KEY = [Convert]::ToBase64String($bytes)
    Write-Host "Generated ephemeral session INTERNAL_SERVICE_KEY (not saved to disk)." -ForegroundColor Yellow
}

$services = @(
    @{ Name = "discovery-server"; Port = 8761 },
    @{ Name = "user-service";     Port = 8081 },
    @{ Name = "product-service";  Port = 8082 },
    @{ Name = "order-service";    Port = 8083 },
    @{ Name = "payment-service";  Port = 8084 },
    @{ Name = "api-gateway";      Port = 8080 }
)

Write-Host "2) Starting 6 Spring Boot microservices (JDK 21) in separate windows..." -ForegroundColor Cyan
foreach ($svc in $services) {
    $svcDir = Join-Path $projectRoot "backend\$($svc.Name)"
    $title = "CartSphere - $($svc.Name) ($($svc.Port))"
    $cmd = "cd '$svcDir'; `$Host.UI.RawUI.WindowTitle = '$title'; & '$mvnCmd' spring-boot:run"
    Start-Process powershell -ArgumentList "-NoExit", "-Command", $cmd | Out-Null
    Write-Host "   Launched $($svc.Name) on port $($svc.Port)" -ForegroundColor Gray
    if ($svc.Name -eq "discovery-server") {
        Write-Host "   Waiting 12s for Eureka registry to boot..." -ForegroundColor DarkGray
        Start-Sleep -Seconds 12
    } else {
        Start-Sleep -Seconds 3
    }
}

Write-Host "3) Services launched! Check health at:" -ForegroundColor Green
Write-Host "   Eureka:    http://localhost:8761"
Write-Host "   Gateway:   http://localhost:8080/actuator/health"
Write-Host "   Products:  http://localhost:8080/api/products"
Write-Host "   Frontend:  cd frontend; npm run dev (http://localhost:5173)"
