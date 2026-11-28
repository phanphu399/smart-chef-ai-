@echo off
title SmartChefAI - Backend Server
echo ========================================================
echo   SmartChefAI - Khoi dong FastAPI Backend (Port 8000)
echo ========================================================
cd /d "%~dp0BE"
python -m uvicorn main:app --reload --host 127.0.0.1 --port 8000
pause
