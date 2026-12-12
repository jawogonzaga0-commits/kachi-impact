@echo off
setlocal
title Kachi Impact - 3D Horizontal Shmup
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
    echo [ERROR] Node.js is not installed or not in PATH.
    pause
    exit /b 1
)

if not exist "node_modules" (
    echo Installing dependencies...
    call npm install
    if errorlevel 1 (
        pause
        exit /b 1
    )
)

echo Starting Kachi Impact...
call npm run dev
endlocal
