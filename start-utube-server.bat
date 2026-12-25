@echo off
title utube-hub PC Storage & Streaming Server
cd /d "%~dp0"

if not exist "dist\index.html" (
  echo Building frontend first...
  call npm run build
)

:loop
echo Starting utube-hub server on http://localhost:4000 ...
node server\index.mjs
echo.
echo Server exited. Restarting in 3 seconds... (Press Ctrl+C to stop)
timeout /t 3 /nobreak >nul
goto loop
