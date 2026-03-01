$ErrorActionPreference = "Stop"

# Configuration
$Repo = "lakshaykumar-dev/Triply"
$Tag = "v1.0"
$ApkPath = "android\app\build\outputs\apk\release\app-release.apk"

Write-Host "Building release APK..." -ForegroundColor Cyan

cd android
.\gradlew assembleRelease
cd ..

if (!(Test-Path $ApkPath)) {
    Write-Host "APK build failed. File not found." -ForegroundColor Red
    exit 1
}

Write-Host "Uploading APK to GitHub release $Tag..." -ForegroundColor Cyan

gh release upload $Tag $ApkPath `
    --repo $Repo `
    --clobber

if ($LASTEXITCODE -eq 0) {
    Write-Host "Release asset updated successfully!" -ForegroundColor Green
}
else {
    Write-Host "Failed to update release." -ForegroundColor Red
}