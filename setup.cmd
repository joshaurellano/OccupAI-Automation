
@echo off
setlocal
cd /d "%~dp0"
echo === OccupAI test setup ===
echo Working directory: %CD%
echo.

where node >nul 2>nul
if errorlevel 1 (
    echo ERROR: Node.js is not installed.
    pause
    exit /b 1
)

call npm install
if errorlevel 1 goto fail

call npx playwright install chromium
if errorlevel 1 goto fail

echo.
echo Creating .env file...

> ".env" (
    echo ADMIN_EMAIL=jpcambiado@gbox.ncf.edu.ph
    echo ADMIN_PASSWORD="ampoy12345678*"
    echo DRIVER_EMAIL=janthony.aurellano@gmail.com
    echo DRIVER_PASSWORD=asterisk01
)

if errorlevel 1 goto fail

if not exist ".env" (
    echo ERROR: Failed to create .env file.
    goto fail
)

echo .env created successfully.
echo Location: %CD%\.env
echo.
echo Setup finished. Double-click run-tests.cmd to run the tests.
pause
exit /b 0

:fail
echo.
echo Setup failed. Check the error messages above.
pause
exit /b 1
