USE BIDORA;
GO

PRINT '=== SIMPLE FIX: USERS TABLE ONLY ===';
PRINT '';

-- Step 1: Drop Users table (it will drop FK automatically)
IF OBJECT_ID('Users', 'U') IS NOT NULL
BEGIN
    DROP TABLE Users;
    PRINT '✓ Dropped old Users table';
END

-- Step 2: Check if Roles table exists and what columns it has
IF OBJECT_ID('Roles', 'U') IS NOT NULL
BEGIN
    PRINT '✓ Roles table exists';
    
    -- Check if it has role_id or RoleID
    DECLARE @hasRoleID BIT = 0;
    DECLARE @hasRoleIDSnake BIT = 0;
    
    IF EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('Roles') AND name = 'RoleID')
        SET @hasRoleID = 1;
    
    IF EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('Roles') AND name = 'role_id')
        SET @hasRoleIDSnake = 1;
    
    IF @hasRoleID = 0 AND @hasRoleIDSnake = 0
    BEGIN
        PRINT '! Roles table has wrong structure, dropping it...';
        DROP TABLE Roles;
        
        CREATE TABLE Roles (
            RoleID INT PRIMARY KEY IDENTITY(1,1),
            RoleName NVARCHAR(50) NOT NULL
        );
        
        INSERT INTO Roles (RoleName) VALUES ('buyer'), ('seller'), ('admin');
        PRINT '✓ Recreated Roles table';
    END
    ELSE
    BEGIN
        PRINT '✓ Roles table structure is OK';
    END
END
ELSE
BEGIN
    -- Create Roles table if it doesn't exist
    CREATE TABLE Roles (
        RoleID INT PRIMARY KEY IDENTITY(1,1),
        RoleName NVARCHAR(50) NOT NULL
    );
    
    INSERT INTO Roles (RoleName) VALUES ('buyer'), ('seller'), ('admin');
    PRINT '✓ Created Roles table';
END

PRINT '';

-- Step 3: Create Users table with correct columns
CREATE TABLE Users (
    UserID INT PRIMARY KEY IDENTITY(1,1),
    FullName NVARCHAR(255) NOT NULL,
    Email NVARCHAR(255) NOT NULL,
    PhoneNumber NVARCHAR(20) NULL,
    PasswordHash NVARCHAR(255) NOT NULL,
    RoleID INT NOT NULL DEFAULT 1,
    PreferredLanguage NVARCHAR(5) DEFAULT 'en',
    IsActive BIT DEFAULT 1,
    CreatedAt DATETIME2 DEFAULT GETDATE()
);

-- Add unique constraint on Email
ALTER TABLE Users ADD CONSTRAINT UQ_Users_Email UNIQUE (Email);

-- Add foreign key to Roles
ALTER TABLE Users ADD CONSTRAINT FK_Users_RoleID FOREIGN KEY (RoleID) REFERENCES Roles(RoleID);

PRINT '✓ Users table created';
PRINT '';

-- Step 4: Insert test user (password is "test123")
INSERT INTO Users (FullName, Email, PhoneNumber, PasswordHash, RoleID, IsActive)
VALUES ('Test User', 'test@bidora.com', '0911111111', '$2a$10$rZ5qhY3KGXxJvL0p8X8HUeK7iXJ0RQxYjZ4P5xM2wN8vT6yL1mO7G', 1, 1);

PRINT '✓ Test user created';
PRINT '';

-- Verify
PRINT '=== USERS TABLE STRUCTURE ===';
SELECT COLUMN_NAME, DATA_TYPE, IS_NULLABLE
FROM INFORMATION_SCHEMA.COLUMNS 
WHERE TABLE_NAME = 'Users' 
ORDER BY ORDINAL_POSITION;

PRINT '';
PRINT '✅ DONE!';
PRINT '';
PRINT 'Test Login:';
PRINT '  Email: test@bidora.com';
PRINT '  Password: test123';
PRINT '';
PRINT 'Now restart backend: npm run dev';
GO
