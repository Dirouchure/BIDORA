USE BIDORA;
GO

PRINT '=== FIXING USERS AND ROLES TABLES ===';
PRINT '';

-- Step 1: Drop foreign keys from Users table if they exist
IF EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_Users_RoleID')
BEGIN
    ALTER TABLE Users DROP CONSTRAINT FK_Users_RoleID;
    PRINT '✓ Dropped FK_Users_RoleID';
END

-- Step 2: Recreate Roles table
IF OBJECT_ID('Roles', 'U') IS NOT NULL
BEGIN
    DROP TABLE Roles;
    PRINT '✓ Dropped old Roles table';
END

CREATE TABLE Roles (
    RoleID INT PRIMARY KEY IDENTITY(1,1),
    RoleName NVARCHAR(50) NOT NULL UNIQUE,
    RoleNameOromoo NVARCHAR(50) NULL,
    Description NVARCHAR(255) NULL,
    CreatedAt DATETIME2 DEFAULT GETDATE()
);

INSERT INTO Roles (RoleName, RoleNameOromoo, Description) VALUES 
('buyer', 'Bitaa', 'Can buy products'),
('seller', 'Gurgurtaa', 'Can sell products'),
('admin', 'Bulchaa', 'System administrator');

PRINT '✓ Roles table created with 3 roles';
PRINT '';

-- Step 3: Drop and recreate Users table completely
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
CREATE INDEX IX_Users_RoleID ON Users(RoleID);

PRINT '✓ Users table created with correct columns:';
PRINT '  - UserID (INT, PK)';
PRINT '  - FullName (NVARCHAR)';
PRINT '  - Email (NVARCHAR)';
PRINT '  - PhoneNumber (NVARCHAR)';
PRINT '  - PasswordHash (NVARCHAR)';
PRINT '  - RoleID (INT, FK to Roles)';
PRINT '  - PreferredLanguage (NVARCHAR)';
PRINT '  - IsActive (BIT)';
PRINT '';

-- Step 4: Create test user
INSERT INTO Users (FullName, Email, PhoneNumber, PasswordHash, RoleID, IsActive, IsVerified)
VALUES ('Test User', 'test@bidora.com', '0911111111', '$2a$10$rZ5qhY3KGXxJvL0p8X8HUeK7iXJ0RQxYjZ4P5xM2wN8vT6yL1mO7G', 1, 1, 1);

PRINT '✓ Created test user:';
PRINT '  Email: test@bidora.com';
PRINT '  Password: test123';
PRINT '';

-- Verify the structure
PRINT '=== VERIFICATION ===';
PRINT 'Users table columns:';
SELECT COLUMN_NAME, DATA_TYPE 
FROM INFORMATION_SCHEMA.COLUMNS 
WHERE TABLE_NAME = 'Users' 
ORDER BY ORDINAL_POSITION;

PRINT '';
PRINT '✅ Done! Now restart backend: npm run dev';
PRINT '✅ Test register at: http://localhost:3000/register';
GO
