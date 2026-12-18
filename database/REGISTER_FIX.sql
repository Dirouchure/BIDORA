USE BIDORA;
GO

PRINT '=== FIXING USERS TABLE FOR REGISTRATION ===';

-- Drop Users table
IF OBJECT_ID('Users', 'U') IS NOT NULL
    DROP TABLE Users;

PRINT '✓ Dropped Users table';

-- Drop and recreate Roles if needed
IF OBJECT_ID('Roles', 'U') IS NOT NULL
    DROP TABLE Roles;

CREATE TABLE Roles (
    RoleID INT PRIMARY KEY IDENTITY(1,1),
    RoleName NVARCHAR(50) NOT NULL
);

INSERT INTO Roles (RoleName) VALUES ('buyer'), ('seller'), ('admin');

PRINT '✓ Roles table ready';

-- Create Users table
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

-- Insert test user (password: test123)
INSERT INTO Users (FullName, Email, PhoneNumber, PasswordHash, RoleID)
VALUES ('Test User', 'test@bidora.com', '0911111111', '$2a$10$rZ5qhY3KGXxJvL0p8X8HUeK7iXJ0RQxYjZ4P5xM2wN8vT6yL1mO7G', 1);

PRINT '✓ Test user created';
PRINT '';
PRINT '✅ DONE! Restart backend and try register.';
PRINT '';
PRINT 'Test login: test@bidora.com / test123';
GO
