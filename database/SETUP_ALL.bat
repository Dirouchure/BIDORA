@echo off
echo =============================================
echo BIDORA Complete Database Setup
echo =============================================
echo.
echo This will setup your entire database:
echo 1. Create database and tables
echo 2. Fix Users table structure
echo 3. Add categories and roles
echo 4. Add 15 sample products
echo 5. Create test user accounts
echo.
pause
echo.

echo Step 1: Creating database and all tables...
sqlcmd -S localhost\SQLEXPRESS -E -i "SETUP_DATABASE_COMPLETE.sql"
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: Database creation failed!
    pause
    exit /b 1
)
echo ✓ Database created
echo.

echo Step 2: Fixing Users table structure...
sqlcmd -S localhost\SQLEXPRESS -E -d BIDORA -i "FIX_USERS_TABLE.sql"
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: Users table fix failed!
    pause
    exit /b 1
)
echo ✓ Users table fixed
echo.

echo Step 3: Adding seed data (categories, roles)...
sqlcmd -S localhost\SQLEXPRESS -E -d BIDORA -i "SeedData.sql"
if %ERRORLEVEL% NEQ 0 (
    echo WARNING: Seed data might have already existed
)
echo ✓ Seed data added
echo.

echo Step 4: Adding sample products...
sqlcmd -S localhost\SQLEXPRESS -E -d BIDORA -i "ADD_SAMPLE_PRODUCTS.sql"
if %ERRORLEVEL% NEQ 0 (
    echo WARNING: Sample products might have already existed
)
echo ✓ Sample products added
echo.

echo Step 5: Creating test user accounts...
sqlcmd -S localhost\SQLEXPRESS -E -d BIDORA -i "CREATE_ADMIN_USER.sql"
if %ERRORLEVEL% NEQ 0 (
    echo WARNING: Test users might have already existed
)
echo ✓ Test users created
echo.

echo =============================================
echo Setup Complete!
echo =============================================
echo.
echo Your BIDORA database is ready!
echo.
echo Test Accounts:
echo   Admin:  admin@bidora.com / admin123
echo   Buyer:  buyer@test.com / admin123
echo   Seller: seller@test.com / admin123
echo.
echo Next Steps:
echo 1. Start backend:  cd ..\backend ; npm run dev
echo 2. Start frontend: cd ..\frontend ; npm run dev
echo 3. Open browser:  http://localhost:3000
echo.
echo =============================================
pause
