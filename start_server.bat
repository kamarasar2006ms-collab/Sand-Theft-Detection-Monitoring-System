@echo off
setlocal EnableExtensions
title Sand Theft Detection Server - Government of Tamil Nadu
color 0A

echo.
echo ================================================================
echo   SAND THEFT DETECTION BACKEND SERVER
echo   Government of Tamil Nadu - PWD Mining Division
echo ================================================================
echo.

REM Check if Python is installed
python --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Python is not installed or not in PATH!
    echo Please install Python 3.8 or higher from https://www.python.org/
    pause
    exit /b 1
)

echo [OK] Python is installed
echo.

REM Check if virtual environment exists
if not exist "venv\" (
    echo [Setup] Creating virtual environment...
    python -m venv venv
    echo [OK] Virtual environment created
    echo.
)

REM Activate virtual environment
echo [Setup] Activating virtual environment...
if defined VIRTUAL_ENV (
    echo [Setup] Virtual environment already active: %VIRTUAL_ENV%
) else (
    call venv\Scripts\activate.bat
)

REM Load environment variables from .env if present (optional)
REM Format: KEY=VALUE (no surrounding quotes recommended)
if exist ".env" (
    for /f "usebackq tokens=1,* delims== eol=#" %%A in (".env") do (
        if not "%%A"=="" (
            echo(%%A| findstr /R /C:"^[A-Za-z_][A-Za-z0-9_]*$" >nul
            if not errorlevel 1 if not defined %%A set "%%A=%%B"
        )
    )
)

REM Check if requirements are installed (basic check)
set "NEED_DEPS="
if not exist "venv\Lib\site-packages\flask\" set "NEED_DEPS=1"
if not exist "venv\Lib\site-packages\websockets\" set "NEED_DEPS=1"
if defined NEED_DEPS (
    echo [Setup] Installing dependencies...
    pip install -r requirements.txt
    echo [OK] Dependencies installed
    echo.
)

REM Start the WebSocket server (ESP32 bridge) on port 3000
echo.
echo [Setup] Starting WebSocket server on port 3000...
start "SandTheft WebSocket" cmd /k "cd /d %~dp0 && call venv\Scripts\activate.bat && python ws_server.py"

echo.
echo ================================================================
echo   STARTING SERVER...
echo ================================================================
echo.
echo   Server will be available at:
echo   http://localhost:5000
echo.
echo   Default Login Credentials:
echo   Officer ID: tn123
echo   Password:   tn123
echo.
echo   Press Ctrl+C to stop the server
echo.
echo ================================================================
echo.

REM Start the server
python server.py

REM Keep window open if server crashes
pause

goto :EOF
