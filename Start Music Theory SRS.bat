@echo off
setlocal
title Music Theory SRS - Local Server (Close to Stop)
cd /d "%~dp0"

echo ========================================================
echo   Music Theory SRS - Local Production Launcher (PWA)
echo ========================================================
echo.

:: Build only if dist/ does not exist yet
if not exist "dist\index.html" (
  echo dist/ not found: installing and building...
  call npm.cmd install
  call npm.cmd run build
  if errorlevel 1 (
    echo.
    echo [ERROR] Build failed. Press any key to close.
    pause >nul
    exit /b 1
  )
)

:: Zero-dependency Node static server (no node_modules or native bindings needed!)
node serve.mjs

echo.
pause
