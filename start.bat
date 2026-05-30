@echo off
title SmartSteelOps Launcher
color 0A
echo.
echo  ================================================
echo    SmartSteelOps -- Industrial AI Platform
echo  ================================================
echo.

cd /d "%~dp0backend"

IF NOT EXIST "node_modules" (
  echo [1/3] Installing dependencies...
  call npm install
)

echo [2/3] Initializing database...
node src/database/initDb.js

echo [3/3] Starting backend server on port 5000...
start "SmartSteelOps Backend" cmd /k "node src/server.js"

timeout /t 2 /nobreak >nul

echo.
echo Opening frontend dashboard...
start "" "%~dp0frontend\index.html"

echo.
echo  Backend: http://localhost:5000
echo  Frontend: file:///%~dp0frontend/index.html
echo.
pause
