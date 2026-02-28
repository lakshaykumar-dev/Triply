$ErrorActionPreference = "Stop"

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

    # 4️⃣ Build release with proper flags
    Write-Host "Building Release APK..."
    .\gradlew assembleRelease --no-daemon --stacktrace

    Write-Host "Build completed successfully."

}
catch {
    Write-Host "Build failed!"
    Write-Host $_.Exception.Message
    exit 1
}
finally {
    Pop-Location
}

Write-Host "==============================="
Write-Host "Process Finished"
Write-Host "==============================="