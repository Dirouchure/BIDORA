# BIDORA Database Verification Script

Write-Host "=====================================" -ForegroundColor Cyan
Write-Host "BIDORA Database Verification" -ForegroundColor Cyan
Write-Host "=====================================" -ForegroundColor Cyan
Write-Host ""

Write-Host "This script will help you verify your database setup." -ForegroundColor Yellow
Write-Host ""

Write-Host "Please open SQL Server Management Studio (SSMS) and run:" -ForegroundColor White
Write-Host ""

$sqlScript = @"
USE BIDORA;
GO

PRINT '========================================';
PRINT 'BIDORA Database Verification Report';
PRINT '========================================';
PRINT '';

-- Check if database exists
IF DB_ID('BIDORA') IS NULL
BEGIN
    PRINT '❌ ERROR: BIDORA database does NOT exist!';
    PRINT '   Solution: Run database/BIDORA_Database.sql';
    PRINT '';
END
ELSE
BEGIN
    PRINT '✓ BIDORA database exists';
    PRINT '';
    
    -- Count tables
    DECLARE @TableCount INT;
    SELECT @TableCount = COUNT(*) 
    FROM INFORMATION_SCHEMA.TABLES 
    WHERE TABLE_TYPE = 'BASE TABLE';
    
    PRINT 'Tables Found: ' + CAST(@TableCount AS NVARCHAR(10));
    
    IF @TableCount < 20
    BEGIN
        PRINT '❌ WARNING: Expected 25+ tables, found ' + CAST(@TableCount AS NVARCHAR(10));
        PRINT '   Solution: Ensure BIDORA_Database.sql completed successfully';
    END
    ELSE
    BEGIN
        PRINT '✓ Expected number of tables found';
    END
    PRINT '';
    
    -- Check critical tables
    PRINT 'Checking Critical Tables:';
    
    IF OBJECT_ID('Users', 'U') IS NOT NULL
        PRINT '  ✓ Users';
    ELSE
        PRINT '  ❌ Users (MISSING)';
    
    IF OBJECT_ID('Products', 'U') IS NOT NULL
        PRINT '  ✓ Products';
    ELSE
        PRINT '  ❌ Products (MISSING)';
    
    IF OBJECT_ID('Auctions', 'U') IS NOT NULL
        PRINT '  ✓ Auctions';
    ELSE
        PRINT '  ❌ Auctions (MISSING - causing backend error!)';
    
    IF OBJECT_ID('Live_Sessions', 'U') IS NOT NULL
        PRINT '  ✓ Live_Sessions';
    ELSE
        PRINT '  ❌ Live_Sessions (MISSING)';
    
    IF OBJECT_ID('Seller_Profiles', 'U') IS NOT NULL
        PRINT '  ✓ Seller_Profiles';
    ELSE
        PRINT '  ❌ Seller_Profiles (MISSING)';
    
    PRINT '';
    
    -- Count foreign keys
    DECLARE @FKCount INT;
    SELECT @FKCount = COUNT(*) FROM sys.foreign_keys;
    
    PRINT 'Foreign Keys: ' + CAST(@FKCount AS NVARCHAR(10));
    
    IF @FKCount < 30
    BEGIN
        PRINT '❌ WARNING: Expected 40+ foreign keys, found ' + CAST(@FKCount AS NVARCHAR(10));
        PRINT '   Solution: Run database/FIX_Foreign_Keys.sql';
    END
    ELSE
    BEGIN
        PRINT '✓ Foreign keys properly configured';
    END
    PRINT '';
    
    -- Check seed data
    PRINT 'Checking Seed Data:';
    
    DECLARE @UserCount INT, @RoleCount INT, @CategoryCount INT;
    
    SELECT @UserCount = COUNT(*) FROM Users;
    SELECT @RoleCount = COUNT(*) FROM Roles;
    SELECT @CategoryCount = COUNT(*) FROM Categories;
    
    PRINT '  Users: ' + CAST(@UserCount AS NVARCHAR(10));
    PRINT '  Roles: ' + CAST(@RoleCount AS NVARCHAR(10));
    PRINT '  Categories: ' + CAST(@CategoryCount AS NVARCHAR(10));
    
    IF @RoleCount = 0
    BEGIN
        PRINT '';
        PRINT '❌ WARNING: No seed data found';
        PRINT '   Solution: Run database/SeedData.sql';
    END
    ELSE
    BEGIN
        PRINT '';
        PRINT '✓ Seed data loaded';
    END
END

PRINT '';
PRINT '========================================';
PRINT 'Verification Complete';
PRINT '========================================';
"@

Write-Host $sqlScript -ForegroundColor Gray
Write-Host ""
Write-Host "=====================================" -ForegroundColor Cyan
Write-Host ""

Write-Host "QUICK FIX:" -ForegroundColor Yellow
Write-Host ""
Write-Host "If tables are missing, run these in SSMS:" -ForegroundColor White
Write-Host "  1. database/BIDORA_Database.sql" -ForegroundColor Cyan
Write-Host "  2. database/FIX_Foreign_Keys.sql" -ForegroundColor Cyan
Write-Host "  3. database/SeedData.sql" -ForegroundColor Cyan
Write-Host ""

$copy = Read-Host "Copy verification SQL to clipboard? (Y/N)"
if ($copy -eq 'Y' -or $copy -eq 'y') {
    Set-Clipboard -Value $sqlScript
    Write-Host "✓ SQL copied to clipboard! Paste in SSMS." -ForegroundColor Green
}

Write-Host ""
