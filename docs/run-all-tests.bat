@echo off
echo ========================================
echo Grocery Platform - Complete Test Suite
echo ========================================
echo.

echo [1/4] Running Backend Unit Tests (Jest)...
cd grocery-api
call npm test
if %ERRORLEVEL% NEQ 0 (
    echo Backend tests FAILED!
    exit /b 1
)
echo Backend tests PASSED!
echo.

echo [2/4] Setting up test database...
call npm run migrate:test
call npm run seed:test
echo Test database ready!
echo.

echo [3/4] Starting servers...
start "Backend Server" cmd /c "npm start"
timeout /t 5 /nobreak >nul
cd ..\grocery-web
start "Frontend Server" cmd /c "npm start"
timeout /t 10 /nobreak >nul
cd ..
echo.

echo [4/4] Running E2E Tests (Playwright)...
cd e2e-tests
call npm test
if %ERRORLEVEL% NEQ 0 (
    echo E2E tests FAILED!
    taskkill /FI "WINDOWTITLE eq Backend Server*" /F >nul 2>&1
    taskkill /FI "WINDOWTITLE eq Frontend Server*" /F >nul 2>&1
    exit /b 1
)
echo E2E tests PASSED!
echo.

echo ========================================
echo All tests PASSED! ✓
echo ========================================

REM Clean up - stop servers
taskkill /FI "WINDOWTITLE eq Backend Server*" /F >nul 2>&1
taskkill /FI "WINDOWTITLE eq Frontend Server*" /F >nul 2>&1

pause
