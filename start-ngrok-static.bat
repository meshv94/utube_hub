@echo off
title utube-hub — Start ngrok Free Static Domain
cd /d "%~dp0"

where ngrok >nul 2>&1
if errorlevel 1 (
  echo ngrok is not installed. Installing via winget...
  winget install --id Ngrok.Ngrok -e --accept-source-agreements --accept-package-agreements
  echo.
  echo After installing, run once: ngrok config add-authtoken YOUR_TOKEN
  echo Get your free token + 1 free static domain at: https://dashboard.ngrok.com
  pause
  exit /b
)

set /p NGROK_DOMAIN="Enter your free ngrok static domain (e.g. my-utube.ngrok-free.app): "
if "%NGROK_DOMAIN%"=="" (
  echo No domain entered.
  pause
  exit /b
)

echo Starting permanent tunnel https://%NGROK_DOMAIN% -> http://localhost:4000 ...
ngrok http --domain=%NGROK_DOMAIN% 4000
pause
