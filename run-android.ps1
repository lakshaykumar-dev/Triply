$port = 8081
$connection = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue

if ($connection) {
    $pidOnPort = $connection.OwningProcess
    Write-Host "Port $port is currently in use by PID $pidOnPort. Killing process to prevent duplicates..." -ForegroundColor Yellow
    Stop-Process -Id $pidOnPort -Force -ErrorAction SilentlyContinue
    Write-Host "Process successfully killed." -ForegroundColor Green
} else {
    Write-Host "Port $port is free." -ForegroundColor Green
}

Write-Host "Starting React Native Android Build..." -ForegroundColor Cyan
npx react-native run-android
