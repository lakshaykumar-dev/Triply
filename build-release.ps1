$ErrorActionPreference = "Stop"
$LogFile = Join-Path -Path $PSScriptRoot -ChildPath "build-error.log"

Write-Host "==============================="
Write-Host "Starting React Native Android Build"
Write-Host "==============================="

try {

    # 1️⃣ Stop any running Metro process (optional but safer)
    Get-Process node -ErrorAction SilentlyContinue | Where-Object {
        $_.Path -like "*react-native*"
    } | Stop-Process -Force -ErrorAction SilentlyContinue

    # 2️⃣ Move to android folder
    Push-Location android

    # 3️⃣ Clean previous build
    Write-Host "Cleaning Gradle build..."
    .\gradlew clean --no-daemon
    if ($LASTEXITCODE -ne 0) { throw "Gradle clean failed with exit code $LASTEXITCODE" }

    # 4️⃣ Build release with proper flags
    Write-Host "Building Release APK..."
    .\gradlew assembleRelease --no-daemon --stacktrace
    if ($LASTEXITCODE -ne 0) { throw "Gradle build failed with exit code $LASTEXITCODE" }

    Write-Host "Build completed successfully."

}
catch {
    Write-Host "Build failed! Logging to build-error.log..."
    $errorMessage = $_.Exception.Message
    Write-Host $errorMessage
    $timestamp = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
    "[$timestamp] Build failed: $errorMessage" | Out-File -FilePath $LogFile -Append
    exit 1
}
finally {
    Pop-Location
}

Write-Host "==============================="
Write-Host "Process Finished"
Write-Host "==============================="