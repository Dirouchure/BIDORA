USE BIDORA;
GO

PRINT '=== FORCE FIX USERS TABLE ===';

-- Disable all constraints temporarily
EXEC sp_MSforeachtable "ALTER TABLE ? NOCHECK CONSTRAINT all";

-- Drop Users table
IF OBJECT_ID('Users', 'U') IS NOT NULL
BEGIN
    DROP TABLE Users;
    PRINT '✓ Dropped Users';
END

-- Drop Roles table
IF OBJECT_ID('Roles', 'U') IS NOT NULL
BEGIN
    DROP TABLE Roles;
    PRINT '✓ Dropped Roles';
END

-- Create Roles with dynamic SQL to avoid any caching issues
EXEC('
CREATE TABLE Roles (
    RoleID INT PRIMARY KEY IDENTITY(1,1),
    RoleName NVARCHAR(50) NOT NULL
)
');

PRINT '✓ Roles table created';

-- Insert roles with dynamic SQL
EXEC('INSERT INTO Roles (RoleName) VALUES (''buyer'')');
EXEC('INSERT INTO Roles (RoleName) VALUES (''seller'')');
EXEC('INSERT INTO Roles (RoleName) VALUES (''admin'')');

PRINT '✓ Roles inserted';

-- Create Users with dynamic SQL
EXEC('
CREATE TABLE Users (
    UserID INT PRIMARY KEY IDENTITY(1,1),
    FullName NVARCHAR(255) NOT NULL,
    Email NVARCHAR(255) NOT NULL UNIQUE,
    PhoneNumber NVARCHAR(20) NULL,
    PasswordHash NVARCHAR(255) NOT NULL,
    RoleID INT NOT NULL DEFAULT 1,
    PreferredLanguage NVARCHAR(5) DEFAULT ''en'',
    IsActive BIT DEFAULT 1,
    CreatedAt DATETIME2 DEFAULT GETDATE(),
    CONSTRAINT FK_Users_RoleID FOREIGN KEY (RoleID) REFERENCES Roles(RoleID)
)
');

PRINT '✓ Users table created';

-- Insert test user
EXEC('
INSERT INTO Users (FullName, Email, PhoneNumber, PasswordHash, RoleID)
VALUES (''Test User'', ''test@bidora.com'', ''0911111111'', ''$2a$10$rZ5qhY3KGXxJvL0p8X8HUeK7iXJ0RQxYjZ4P5xM2wN8vT6yL1mO7G'', 1)
');

PRINT '✓ Test user created';

-- Re-enable constraints
EXEC sp_MSforeachtable "ALTER TABLE ? WITH CHECK CHECK CONSTRAINT all";

PRINT '';
PRINT '✅ DONE!';
PRINT 'Restart backend: npm run dev';
PRINT 'Test: test@bidora.com / test123';
GO
