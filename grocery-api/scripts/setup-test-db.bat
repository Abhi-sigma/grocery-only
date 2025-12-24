@echo off
echo ========================================
echo Grocery API - Test Database Setup
echo ========================================
echo.

echo Step 1: Creating test database...
psql -U postgres -c "DROP DATABASE IF EXISTS grocery_test;"
psql -U postgres -c "CREATE DATABASE grocery_test;"
echo ✓ Test database created
echo.

echo Step 2: Running migrations...
set NODE_ENV=test
call npm run migrate
echo ✓ Migrations complete
echo.

echo ========================================
echo Test database ready!
echo ========================================
echo.
echo You can now run tests with:
echo   npm test
echo.
pause
