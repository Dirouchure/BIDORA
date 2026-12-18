USE BIDORA;
GO

PRINT '=== COMPLETE DATABASE FIX ===';
PRINT '';

-- Step 1: Find and drop ALL foreign keys that reference Users
DECLARE @sql NVARCHAR(MAX) = '';

SELECT @sql = @sql + 'ALTER TABLE [' + OBJECT_SCHEMA_NAME(parent_object_id) + '].[' + OBJECT_NAME(parent_object_id) + 
              '] DROP CONSTRAINT [' + name + '];' + CHAR(13)
FROM sys.foreign_keys
WHERE referenced_object_id = OBJECT_ID('Users');

IF @sql != ''
BEGIN
    EXEC sp_executesql @sql;
    PRINT '✓ Dropped all foreign keys referencing Users';
END

-- Step 2: Drop foreign keys from Users
SET @sql = '';

SELECT @sql = @sql + 'ALTER TABLE Users DROP CONSTRAINT [' + name + '];' + CHAR(13)
FROM sys.foreign_keys
WHERE parent_object_id = OBJECT_ID('Users');

IF @sql != ''
BEGIN
    EXEC sp_executesql @sql;
    PRINT '✓ Dropped foreign keys from Users';
END

-- Step 3: Drop Users table
IF OBJECT_ID('Users', 'U') IS NOT NULL
BEGIN
    DROP TABLE Users;
    PRINT '✓ Dropped Users table';
END

-- Step 4: Drop and recreate Roles
IF OBJECT_ID('Roles', 'U') IS NOT NULL
BEGIN
    DROP TABLE Roles;
    PRINT '✓ Dropped Roles table';
END

CREATE TABLE Roles (
    RoleID INT PRIMARY KEY IDENTITY(1,1),
    RoleName NVARCHAR(50) NOT NULL
);

INSERT INTO Roles (RoleName) VALUES ('buyer'), ('seller'), ('admin');

PRINT '✓ Roles table created with 3 roles';

-- Step 5: Create Users table
CREATE TABLE Users (
    UserID INT PRIMARY KEY IDENTITY(1,1),
    FullName NVARCHAR(255) NOT NULL,
    Email NVARCHAR(255) NOT NULL UNIQUE,
    PhoneNumber NVARCHAR(20) NULL,
    PasswordHash NVARCHAR(255) NOT NULL,
    RoleID INT NOT NULL DEFAULT 1,
    PreferredLanguage NVARCHAR(5) DEFAULT 'en',
    IsActive BIT DEFAULT 1,
    CreatedAt DATETIME2 DEFAULT GETDATE(),
    CONSTRAINT FK_Users_RoleID FOREIGN KEY (RoleID) REFERENCES Roles(RoleID)
);

PRINT '✓ Users table created';

-- Step 6: Create test user (password: test123)
INSERT INTO Users (FullName, Email, PhoneNumber, PasswordHash, RoleID)
VALUES ('Test User', 'test@bidora.com', '0911111111', '$2a$10$rZ5qhY3KGXxJvL0p8X8HUeK7iXJ0RQxYjZ4P5xM2wN8vT6yL1mO7G', 1);

PRINT '✓ Test user created (test@bidora.com / test123)';
PRINT '';
PRINT '✅ DONE!';
PRINT '';
PRINT 'Now:';
PRINT '1. Restart backend: cd C:\Users\hp\Desktop\BIDORA\backend; npm run dev';
PRINT '2. Try register: http://localhost:3000/register';
GO
