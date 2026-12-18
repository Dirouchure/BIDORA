-- =============================================
-- Fix Users Table for BIDORA
-- This script checks and fixes the Users table
-- =============================================

USE BIDORA;
GO

PRINT '==========================================';
PRINT 'Checking Users Table';
PRINT '==========================================';
PRINT '';

-- Check if Users table exists
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Users')
BEGIN
    PRINT '✗ Users table does not exist!';
    PRINT '  Creating Users table...';
    PRINT '';
    
    CREATE TABLE Users (
        UserID INT PRIMARY KEY IDENTITY(1,1),
        Email NVARCHAR(255) NOT NULL UNIQUE,
        PasswordHash NVARCHAR(255) NOT NULL,
        FullName NVARCHAR(255) NOT NULL,
        PhoneNumber NVARCHAR(20),
        RoleID INT NOT NULL,
        PreferredLanguage NVARCHAR(5) DEFAULT 'en',
        ProfilePicture NVARCHAR(500),
        IsActive BIT DEFAULT 1,
        IsVerified BIT DEFAULT 0,
        EmailVerifiedAt DATETIME2,
        LastLoginAt DATETIME2,
        CreatedAt DATETIME2 DEFAULT GETDATE(),
        UpdatedAt DATETIME2 DEFAULT GETDATE()
    );
    
    PRINT '✓ Users table created successfully!';
    PRINT '';
END
ELSE
BEGIN
    PRINT '✓ Users table exists';
    PRINT '';
    
    -- Fix snake_case to PascalCase
    PRINT 'Fixing column names (snake_case to PascalCase)...';
    
    IF EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Users' AND COLUMN_NAME = 'user_id')
    BEGIN
        EXEC sp_rename 'Users.user_id', 'UserID', 'COLUMN';
        PRINT '  ✓ Renamed user_id to UserID';
    END
    
    IF EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Users' AND COLUMN_NAME = 'full_name')
    BEGIN
        EXEC sp_rename 'Users.full_name', 'FullName', 'COLUMN';
        PRINT '  ✓ Renamed full_name to FullName';
    END
    
    IF EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Users' AND COLUMN_NAME = 'email')
    BEGIN
        EXEC sp_rename 'Users.email', 'Email', 'COLUMN';
        PRINT '  ✓ Renamed email to Email';
    END
    
    IF EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Users' AND COLUMN_NAME = 'phone_number')
    BEGIN
        EXEC sp_rename 'Users.phone_number', 'PhoneNumber', 'COLUMN';
        PRINT '  ✓ Renamed phone_number to PhoneNumber';
    END
    
    IF EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Users' AND COLUMN_NAME = 'password_hash')
    BEGIN
        EXEC sp_rename 'Users.password_hash', 'PasswordHash', 'COLUMN';
        PRINT '  ✓ Renamed password_hash to PasswordHash';
    END
    
    IF EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Users' AND COLUMN_NAME = 'role_id')
    BEGIN
        EXEC sp_rename 'Users.role_id', 'RoleID', 'COLUMN';
        PRINT '  ✓ Renamed role_id to RoleID';
    END
    
    IF EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Users' AND COLUMN_NAME = 'preferred_language')
    BEGIN
        EXEC sp_rename 'Users.preferred_language', 'PreferredLanguage', 'COLUMN';
        PRINT '  ✓ Renamed preferred_language to PreferredLanguage';
    END
    
    IF EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Users' AND COLUMN_NAME = 'profile_picture')
    BEGIN
        EXEC sp_rename 'Users.profile_picture', 'ProfilePicture', 'COLUMN';
        PRINT '  ✓ Renamed profile_picture to ProfilePicture';
    END
    
    IF EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Users' AND COLUMN_NAME = 'is_active')
    BEGIN
        EXEC sp_rename 'Users.is_active', 'IsActive', 'COLUMN';
        PRINT '  ✓ Renamed is_active to IsActive';
    END
    
    IF EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Users' AND COLUMN_NAME = 'is_verified')
    BEGIN
        EXEC sp_rename 'Users.is_verified', 'IsVerified', 'COLUMN';
        PRINT '  ✓ Renamed is_verified to IsVerified';
    END
    
    IF EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Users' AND COLUMN_NAME = 'email_verified_at')
    BEGIN
        EXEC sp_rename 'Users.email_verified_at', 'EmailVerifiedAt', 'COLUMN';
        PRINT '  ✓ Renamed email_verified_at to EmailVerifiedAt';
    END
    
    IF EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Users' AND COLUMN_NAME = 'last_login_at')
    BEGIN
        EXEC sp_rename 'Users.last_login_at', 'LastLoginAt', 'COLUMN';
        PRINT '  ✓ Renamed last_login_at to LastLoginAt';
    END
    
    IF EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Users' AND COLUMN_NAME = 'created_at')
    BEGIN
        EXEC sp_rename 'Users.created_at', 'CreatedAt', 'COLUMN';
        PRINT '  ✓ Renamed created_at to CreatedAt';
    END
    
    IF EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Users' AND COLUMN_NAME = 'updated_at')
    BEGIN
        EXEC sp_rename 'Users.updated_at', 'UpdatedAt', 'COLUMN';
        PRINT '  ✓ Renamed updated_at to UpdatedAt';
    END
    
    PRINT '';
    PRINT 'Checking required columns after rename...';
    
    IF COL_LENGTH('Users', 'UserID') IS NULL
        PRINT '  ✗ Missing: UserID';
    ELSE
        PRINT '  ✓ UserID exists';
        
    IF COL_LENGTH('Users', 'Email') IS NULL
        PRINT '  ✗ Missing: Email';
    ELSE
        PRINT '  ✓ Email exists';
        
    IF COL_LENGTH('Users', 'PasswordHash') IS NULL
        PRINT '  ✗ Missing: PasswordHash';
    ELSE
        PRINT '  ✓ PasswordHash exists';
        
    IF COL_LENGTH('Users', 'FullName') IS NULL
        PRINT '  ✗ Missing: FullName';
    ELSE
        PRINT '  ✓ FullName exists';
        
    IF COL_LENGTH('Users', 'RoleID') IS NULL
        PRINT '  ✗ Missing: RoleID';
    ELSE
        PRINT '  ✓ RoleID exists';
        
    IF COL_LENGTH('Users', 'PreferredLanguage') IS NULL
        PRINT '  ✗ Missing: PreferredLanguage';
    ELSE
        PRINT '  ✓ PreferredLanguage exists';
        
    IF COL_LENGTH('Users', 'IsActive') IS NULL
        PRINT '  ✗ Missing: IsActive';
    ELSE
        PRINT '  ✓ IsActive exists';
    
    PRINT '';
END
GO

-- Check Roles table
PRINT 'Checking Roles table...';
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Roles')
BEGIN
    PRINT '✗ Roles table does not exist!';
    PRINT '  Creating Roles table...';
    PRINT '';
    
    CREATE TABLE Roles (
        RoleID INT PRIMARY KEY IDENTITY(1,1),
        RoleName NVARCHAR(50) NOT NULL UNIQUE,
        RoleNameOromoo NVARCHAR(50),
        Description NVARCHAR(MAX)
    );
    
    -- Insert roles
    SET IDENTITY_INSERT Roles ON;
    INSERT INTO Roles (RoleID, RoleName, RoleNameOromoo, Description)
    VALUES 
        (1, 'buyer', 'Bitaa', 'Standard buyer role'),
        (2, 'seller', 'Gurgurtaa', 'Seller role'),
        (3, 'admin', 'Bulchaa', 'Administrator role'),
        (4, 'moderator', 'To''ataa', 'Moderator role');
    SET IDENTITY_INSERT Roles OFF;
    
    PRINT '✓ Roles table created with default roles!';
    PRINT '';
END
ELSE
BEGIN
    PRINT '✓ Roles table exists';
    
    -- Check if roles exist
    DECLARE @roleCount INT;
    SELECT @roleCount = COUNT(*) FROM Roles;
    
    IF @roleCount = 0
    BEGIN
        PRINT '  ⚠ Roles table is empty. Adding default roles...';
        
        SET IDENTITY_INSERT Roles ON;
        IF NOT EXISTS (SELECT * FROM Roles WHERE RoleID = 1)
            INSERT INTO Roles (RoleID, RoleName, RoleNameOromoo, Description)
            VALUES (1, 'buyer', 'Bitaa', 'Standard buyer role');
            
        IF NOT EXISTS (SELECT * FROM Roles WHERE RoleID = 2)
            INSERT INTO Roles (RoleID, RoleName, RoleNameOromoo, Description)
            VALUES (2, 'seller', 'Gurgurtaa', 'Seller role');
            
        IF NOT EXISTS (SELECT * FROM Roles WHERE RoleID = 3)
            INSERT INTO Roles (RoleID, RoleName, RoleNameOromoo, Description)
            VALUES (3, 'admin', 'Bulchaa', 'Administrator role');
            
        IF NOT EXISTS (SELECT * FROM Roles WHERE RoleID = 4)
            INSERT INTO Roles (RoleID, RoleName, RoleNameOromoo, Description)
            VALUES (4, 'moderator', 'To''ataa', 'Moderator role');
        SET IDENTITY_INSERT Roles OFF;
        
        PRINT '  ✓ Default roles added!';
    END
    ELSE
    BEGIN
        PRINT '  ✓ Roles exist:', @roleCount, 'role(s) found';
    END
    PRINT '';
END
GO

-- Display current roles
PRINT 'Current Roles:';
SELECT RoleID, RoleName, RoleNameOromoo FROM Roles;
PRINT '';

-- Display user count
DECLARE @userCount INT;
SELECT @userCount = COUNT(*) FROM Users;
PRINT 'Users in database:', @userCount;
PRINT '';

PRINT '==========================================';
PRINT 'Database Check Complete!';
PRINT '==========================================';
PRINT '';
PRINT 'Next steps:';
PRINT '1. Backend should now work with this table structure';
PRINT '2. Try registering at: http://localhost:3000/register';
PRINT '3. Or create admin user with CREATE_ADMIN_USER.sql';
PRINT '';
GO
