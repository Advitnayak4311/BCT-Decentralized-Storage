@echo off
setlocal
title BCT Decentralized Storage Launcher
echo ==========================================
echo    BCT DECENTRALIZED STORAGE - LAUNCHER
echo ==========================================

:: Check if node_modules exists
if not exist "node_modules\" (
    echo [!] Installing root dependencies...
    call npm install
)

if not exist "client\node_modules\" (
    echo [!] Installing client dependencies...
    cd client && call npm install && cd ..
)

if not exist "server\node_modules\" (
    echo [!] Installing server dependencies...
    cd server && call npm install && cd ..
)

echo [OK] Everything is ready!
echo [OK] Starting Services (Blockchain, Backend, and Frontend)...
echo [TIP] The browser will open automatically at http://localhost:5173
echo [TIP] Press Ctrl+C once to stop everything.
echo ==========================================

:: Run concurrently and handle everything in one command
call npm run dev

pause
