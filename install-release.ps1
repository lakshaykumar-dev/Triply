$ApkPath = "android\app\build\outputs\apk\release\app-release.apk"

if (Test-Path $ApkPath) {
    Write-Host "Installing $ApkPath to connected ADB device..." -ForegroundColor Cyan
    adb install -r $ApkPath
    if ($LASTEXITCODE -eq 0) {
        Write-Host "Installation successful!" -ForegroundColor Green
    } else {
        Write-Host "Installation failed. Please check the ADB connection or device status." -ForegroundColor Red
    }
} else {
    Write-Host "APK not found at $ApkPath. Please ensure the release build was generated successfully." -ForegroundColor Red
}
