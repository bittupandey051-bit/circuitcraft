@echo off
title CircuitCraft Desktop App
cd /d "%~dp0"

set "PATH=C:\Program Files\nodejs;%PATH%"

where node >nul 2>nul
if errorlevel 1 (
    echo [ERROR] Node.js is not installed. Please install Node.js v18+ from https://nodejs.org/
    pause
    exit /b 1
)

if not exist "node_modules" (
    echo Installing dependencies...
    call npm.cmd install
    if errorlevel 1 (
        pause
        exit /b 1
    )
)

if not exist "dist" (
    echo Building CircuitCraft...
    call npm.cmd run build
    if errorlevel 1 (
        pause
        exit /b 1
    )
)

echo Starting CircuitCraft local server...
start /b "" cmd /c "npx.cmd vite preview --port 4173 --strictPort --host 127.0.0.1"
timeout /t 2 /nobreak >nul

REM Launch in standalone desktop app window (Edge or Chrome, no browser tabs/address bar)
where msedge >nul 2>nul
if %errorlevel%==0 (
    start "" msedge --app=http://127.0.0.1:4173 --window-size=1440,900
    exit /b 0
)

if exist "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" (
    start "" "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" --app=http://127.0.0.1:4173 --window-size=1440,900
    exit /b 0
)

if exist "C:\Program Files\Google\Chrome\Application\chrome.exe" (
    start "" "C:\Program Files\Google\Chrome\Application\chrome.exe" --app=http://127.0.0.1:4173 --window-size=1440,900
    exit /b 0
)

start "" http://127.0.0.1:4173
