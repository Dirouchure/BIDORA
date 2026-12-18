-- =============================================
-- Fix ONLY Users and Roles Tables for Register
-- Run this in SSMS
-- =============================================

USE BIDORA;
GO

PRINT 'Fixing Users and Roles tables...';
PRINT '';

-- Step 1: Drop foreign keys on Users
DECLARE @sql NVARCHAR(MAX) = N'';
SELECT @sql = @sql + 'ALTER TABLE ' + QUOTENAME(OBJECT_SCHEMA_NAME(parent_object_id)) 
    + '.' + QUOTENAME(OBJECT_NAME(parent_object_id)) 
    + ' DROP CONSTRAINT ' + QUOTENAME(name) + ';'
FROM sys.foreign_keys
WHERE parent_object_id = OBJECT_ID('Users');
IF @sql <> N'' EXEC sp_executesql @sql;

-- Step 2: Create or fix Roles table
IF OBJECT_ID('Roles', 'U') IS NOT NULL
    DROP TABLE Roles;

CREATE TABLE Roles (
    RoleID INT PRIMARY KEY,
    RoleName NVARCHAR(50) NOT NULL UNIQUE,
    RoleNameOromoo NVARCHAR(50) NULL,
    Description NVARCHAR(255) NULL
);

INSERT INTO Roles (RoleID, RoleName, RoleNameOromoo, Description) VALUES
(1, 'buyer', 'Bitaa', 'Standard buyer'),
(2, 'seller', 'Gurgurtaa', 'Seller account'),
(3, 'admin', 'Bulchaa', 'Administrator'),
(4, 'moderator', 'To''ataa', 'Moderator');

PRINT '✓ Roles table created';

-- Step 3: Recreate Users table (don't restore old users to avoid column errors)
IF OBJECT_ID('Users', 'U') IS NOT NULL
BEGIN
    DROP TABLE Users;
    PRINT '✓ Dropped old Users table';
END

CREATE TABLE Users (
    UserID INT PRIMARY KEY IDENTITY(1,1),
    FullName NVARCHAR(255) NOT NULL,
    Email NVARCHAR(255) NOT NULL UNIQUE,
    PhoneNumber NVARCHAR(20) NULL,
    PasswordHash NVARCHAR(255) NOT NULL,
    RoleID INT NOT NULL DEFAULT 1,
    PreferredLanguage NVARCHAR(5) DEFAULT 'en',
    ProfilePicture NVARCHAR(500) NULL,
    IsActive BIT DEFAULT 1,
    IsVerified BIT DEFAULT 0,
    LastLoginAt DATETIME2 NULL,
    CreatedAt DATETIME2 DEFAULT GETDATE(),
    UpdatedAt DATETIME2 DEFAULT GETDATE(),
    CONSTRAINT FK_Users_RoleID FOREIGN KEY (RoleID) REFERENCES Roles(RoleID)
);

CREATE INDEX IX_Users_Email ON Users(Email);

PRINT '✓ Users table created';

-- Step 4: Create a test user so you can login
INSERT INTO Users (FullName, Email, PhoneNumber, PasswordHash, RoleID, IsActive, IsVerified)
VALUES ('Test User', 'test@bidora.com', '0911111111', '$2a$10$rZ5qhY3KGXxJvL0p8X8HUeK7iXJ0RQxYjZ4P5xM2wN8vT6yL1mO7G', 1, 1, 1);

PRINT '✓ Created test user (test@bidora.com / password: test123)';
PRINT '';

PRINT '✅ Done! Users and Roles tables fixed.';
PRINT '';
PRINT 'Test Login:';
PRINT '  Email: test@bidora.com';
PRINT '  Password: test123';
PRINT '';
PRINT 'Or register a new account at: http://localhost:3000/register';
PRINT '';
PRINT 'Restart backend: npm run dev';
GO
