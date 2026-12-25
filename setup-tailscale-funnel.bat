@echo off
title utube-hub — Setup Tailscale Funnel (1 Fixed Permanent URL)
cd /d "%~dp0"

where tailscale >nul 2>&1
if errorlevel 1 (
  echo Tailscale is not installed. Installing via winget...
  winget install --id Tailscale.Tailscale -e --accept-source-agreements --accept-package-agreements
  echo.
  echo Please restart this script after Tailscale finishes installing and you sign in.
  pause
  exit /b
)

echo Checking Tailscale status...
tailscale status
echo.
echo Enabling permanent Tailscale Funnel on port 4000 (background)...
echo (If Funnel is not enabled yet, open the link Tailscale prints to enable it once.)
echo.
tailscale funnel --bg 4000
echo.
tailscale funnel status
echo.
echo Done! Your fixed permanent HTTPS URL stays active whenever your PC is on
echo and start-utube-server.bat is running.
pause
