@echo off
echo =============================================
echo BIDORA Database Quick Setup
echo =============================================
echo.

echo Step 1: Creating database and tables...
sqlcmd -S localhost\SQLEXPRESS -E -i "SETUP_DATABASE_COMPLETE.sql"

echo.
echo Step 2: Creating admin and test users...
sqlcmd -S localhost\SQLEXPRESS -E -d BIDORA -i "CREATE_ADMIN_USER.sql"

echo.
echo Step 3: Adding seed data...
sqlcmd -S localhost\SQLEXPRESS -E -d BIDORA -i "SeedData.sql"

echo.
echo =============================================
echo Setup Complete!
echo =============================================
echo.
echo You can now login with:
echo.
echo Admin:  admin@bidora.com / admin123
echo Buyer:  buyer@test.com / admin123
echo Seller: seller@test.com / admin123
echo.
echo WARNING: Change these passwords for production!
echo.
pause
