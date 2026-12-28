@echo off
cd /d "%~dp0"
if not exist .venv\Scripts\python.exe python -m venv .venv
.venv\Scripts\python.exe -m pip install -q --disable-pip-version-check -r requirements.txt || goto end
.venv\Scripts\python.exe shortlist.py %*
:end
pause
