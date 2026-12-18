USE BIDORA;
GO

-- Drop ALL foreign keys to Users
DECLARE @sql NVARCHAR(MAX) = '';
SELECT @sql = @sql + 'ALTER TABLE [' + OBJECT_SCHEMA_NAME(parent_object_id) + '].[' + OBJECT_NAME(parent_object_id) + '] DROP CONSTRAINT [' + name + '];'
FROM sys.foreign_keys WHERE referenced_object_id = OBJECT_ID('Users');
IF @sql != '' EXEC sp_executesql @sql;

-- Drop FKs from Users
SET @sql = '';
SELECT @sql = @sql + 'ALTER TABLE Users DROP CONSTRAINT [' + name + '];'
FROM sys.foreign_keys WHERE parent_object_id = OBJECT_ID('Users');
IF @sql != '' EXEC sp_executesql @sql;

-- Drop tables
DROP TABLE IF EXISTS Users;
DROP TABLE IF EXISTS Roles;
GO

-- Create Roles
CREATE TABLE Roles (RoleID INT PRIMARY KEY IDENTITY(1,1), RoleName NVARCHAR(50));
INSERT INTO Roles (RoleName) VALUES ('buyer'), ('seller'), ('admin');
GO

-- Create Users
CREATE TABLE Users (
    UserID INT PRIMARY KEY IDENTITY(1,1),
    FullName NVARCHAR(255) NOT NULL,
    Email NVARCHAR(255) NOT NULL UNIQUE,
    PhoneNumber NVARCHAR(20),
    PasswordHash NVARCHAR(255) NOT NULL,
    RoleID INT DEFAULT 1,
    PreferredLanguage NVARCHAR(5) DEFAULT 'en',
    IsActive BIT DEFAULT 1,
    CreatedAt DATETIME2 DEFAULT GETDATE()
);
GO

-- Add FK
ALTER TABLE Users ADD CONSTRAINT FK_Users_RoleID FOREIGN KEY (RoleID) REFERENCES Roles(RoleID);
GO

-- Test user
INSERT INTO Users (FullName, Email, PhoneNumber, PasswordHash, RoleID)
VALUES ('Test User', 'test@bidora.com', '0911111111', '$2a$10$rZ5qhY3KGXxJvL0p8X8HUeK7iXJ0RQxYjZ4P5xM2wN8vT6yL1mO7G', 1);
GO

PRINT '✅ DONE! test@bidora.com / test123';
GO
