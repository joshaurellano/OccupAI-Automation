@echo off
cd /d "%~dp0"
call npx playwright test
echo.
echo Results: results\results.csv   Screenshots: screenshots\
call npx playwright show-report
pause
