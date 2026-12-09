@echo off
setlocal
cd /d "%~dp0"
where uv >nul 2>&1 || (echo Install uv and reopen Command Prompt. & exit /b 1)
uv run --no-project --python 3.12 scripts\local.py setup
exit /b %errorlevel%
