@echo off
setlocal
cd /d "%~dp0"
if not exist "backend\.venv\Scripts\python.exe" (echo Run setup.bat first. & exit /b 1)
"backend\.venv\Scripts\python.exe" scripts\local.py start
exit /b %errorlevel%
