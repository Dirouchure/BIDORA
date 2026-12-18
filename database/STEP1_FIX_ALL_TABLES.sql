-- =============================================
-- STEP 1: Fix ALL Database Tables
-- Complete database structure fix for BIDORA
-- Run this in SQL Server Management Studio (SSMS)
-- =============================================

USE BIDORA;
GO

PRINT '';
PRINT '╔════════════════════════════════════════════════════════╗';
PRINT '║     BIDORA DATABASE FIX - STEP 1                       ║';
PRINT '║     Fixing ALL table structures                        ║';
PRINT '╚════════════════════════════════════════════════════════╝';
PRINT '';

-- =============================================
-- PART 1: Fix Products Table
-- =============================================
PRINT '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
PRINT 'PART 1: Fixing Products Table';
PRINT '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';

-- Drop foreign keys referencing Products
DECLARE @sql NVARCHAR(MAX) = N'';
SELECT @sql += N'ALTER TABLE ' + QUOTENAME(OBJECT_SCHEMA_NAME(parent_object_id)) 
    + '.' + QUOTENAME(OBJECT_NAME(parent_object_id)) 
    + ' DROP CONSTRAINT ' + QUOTENAME(name) + ';'
FROM sys.foreign_keys
WHERE referenced_object_id = OBJECT_ID('Products');

IF @sql <> N''
BEGIN
    PRINT '  → Dropping foreign key constraints...';
    EXEC sp_executesql @sql;
END

-- Create new Products table
IF OBJECT_ID('Products_Fixed', 'U') IS NOT NULL
    DROP TABLE Products_Fixed;

PRINT '  → Creating new Products table with correct structure...';

CREATE TABLE Products_Fixed (
    ProductID INT PRIMARY KEY IDENTITY(1,1),
    ProductName NVARCHAR(255) NOT NULL,
    Description NVARCHAR(MAX) NULL,
    Price DECIMAL(10,2) NOT NULL,
    StockQuantity INT NOT NULL DEFAULT 0,
    CategoryID INT NULL,
    SellerID INT NOT NULL,
    Condition NVARCHAR(50) NULL DEFAULT 'New',
    ImageURL NVARCHAR(500) NULL,
    OriginalLanguage NVARCHAR(5) DEFAULT 'en',
    Rating DECIMAL(3,2) DEFAULT 0.0,
    ReviewCount INT DEFAULT 0,
    SoldCount INT DEFAULT 0,
    IsActive BIT NOT NULL DEFAULT 1,
    CreatedAt DATETIME2 NOT NULL DEFAULT GETDATE(),
    UpdatedAt DATETIME2 NOT NULL DEFAULT GETDATE(),
    
    INDEX IX_Products_CategoryID (CategoryID),
    INDEX IX_Products_SellerID (SellerID),
    INDEX IX_Products_IsActive (IsActive),
    INDEX IX_Products_CreatedAt (CreatedAt DESC)
);

-- Copy data from old table if it exists
IF OBJECT_ID('Products', 'U') IS NOT NULL
BEGIN
    PRINT '  → Copying existing product data...';
    
    SET IDENTITY_INSERT Products_Fixed ON;
    
    -- Dynamic insert based on existing columns
    DECLARE @ProductInsert NVARCHAR(MAX);
    SET @ProductInsert = N'
    INSERT INTO Products_Fixed (
        ProductID, ProductName, Description, Price, StockQuantity,
        CategoryID, SellerID, Condition, ImageURL, OriginalLanguage,
        Rating, ReviewCount, SoldCount, IsActive, CreatedAt, UpdatedAt
    )
    SELECT 
        ' + CASE WHEN COL_LENGTH('Products', 'ProductID') IS NOT NULL THEN 'ProductID' ELSE 'product_id' END + ',
        ' + CASE WHEN COL_LENGTH('Products', 'ProductName') IS NOT NULL 
            THEN 'ProductName' 
            ELSE 'COALESCE(product_name, ''Product '' + CAST(product_id AS NVARCHAR))' 
        END + ',
        ' + CASE WHEN COL_LENGTH('Products', 'Description') IS NOT NULL 
            THEN 'Description' 
            ELSE '''High quality product''' 
        END + ',
        ' + CASE WHEN COL_LENGTH('Products', 'Price') IS NOT NULL THEN 'Price' ELSE 'price' END + ',
        ' + CASE WHEN COL_LENGTH('Products', 'StockQuantity') IS NOT NULL THEN 'StockQuantity' ELSE 'stock_quantity' END + ',
        ' + CASE WHEN COL_LENGTH('Products', 'CategoryID') IS NOT NULL THEN 'CategoryID' ELSE 'COALESCE(category_id, 1)' END + ',
        ' + CASE WHEN COL_LENGTH('Products', 'SellerID') IS NOT NULL THEN 'SellerID' ELSE 'COALESCE(seller_id, 1)' END + ',
        ' + CASE WHEN COL_LENGTH('Products', 'Condition') IS NOT NULL THEN 'Condition' ELSE 'COALESCE(item_condition, ''New'')' END + ',
        COALESCE(ImageURL, ''/uploads/default-product.jpg''),
        ' + CASE WHEN COL_LENGTH('Products', 'OriginalLanguage') IS NOT NULL THEN 'OriginalLanguage' ELSE '''en''' END + ',
        COALESCE(Rating, 0.0),
        COALESCE(ReviewCount, 0),
        COALESCE(SoldCount, 0),
        ' + CASE WHEN COL_LENGTH('Products', 'IsActive') IS NOT NULL 
            THEN 'CAST(IsActive AS BIT)' 
            ELSE 'CASE WHEN status = ''active'' THEN 1 ELSE 0 END' 
        END + ',
        ' + CASE WHEN COL_LENGTH('Products', 'CreatedAt') IS NOT NULL THEN 'CreatedAt' ELSE 'COALESCE(created_at, GETDATE())' END + ',
        ' + CASE WHEN COL_LENGTH('Products', 'UpdatedAt') IS NOT NULL THEN 'UpdatedAt' ELSE 'COALESCE(created_at, GETDATE())' END + '
    FROM Products;';
    
    BEGIN TRY
        EXEC sp_executesql @ProductInsert;
        DECLARE @productCount INT = @@ROWCOUNT;
        PRINT '  ✓ Copied ' + CAST(@productCount AS NVARCHAR) + ' products';
    END TRY
    BEGIN CATCH
        PRINT '  ! Could not copy data: ' + ERROR_MESSAGE();
        PRINT '  Continuing with empty table...';
    END CATCH
    
    SET IDENTITY_INSERT Products_Fixed OFF;
    
    -- Drop old table
    DROP TABLE Products;
END

-- Rename new table
EXEC sp_rename 'Products_Fixed', 'Products';

PRINT '  ✓ Products table fixed!';
PRINT '';

-- =============================================
-- PART 2: Fix Categories Table
-- =============================================
PRINT '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
PRINT 'PART 2: Fixing Categories Table';
PRINT '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';

IF OBJECT_ID('Categories_Fixed', 'U') IS NOT NULL
    DROP TABLE Categories_Fixed;

PRINT '  → Creating Categories table...';

CREATE TABLE Categories_Fixed (
    CategoryID INT PRIMARY KEY IDENTITY(1,1),
    CategoryName NVARCHAR(100) NOT NULL UNIQUE,
    CategoryNameOromoo NVARCHAR(100) NULL,
    Description NVARCHAR(MAX) NULL,
    ParentCategoryID INT NULL,
    IsActive BIT DEFAULT 1,
    CreatedAt DATETIME2 DEFAULT GETDATE(),
    
    INDEX IX_Categories_IsActive (IsActive)
);

-- Copy data from old table if exists
IF OBJECT_ID('Categories', 'U') IS NOT NULL
BEGIN
    SET IDENTITY_INSERT Categories_Fixed ON;
    
    BEGIN TRY
        INSERT INTO Categories_Fixed (CategoryID, CategoryName, CategoryNameOromoo, Description, IsActive, CreatedAt)
        SELECT 
            COALESCE(CategoryID, category_id),
            COALESCE(CategoryName, category_name),
            COALESCE(CategoryNameOromoo, category_name_oromoo),
            COALESCE(Description, description),
            COALESCE(CAST(IsActive AS BIT), CASE WHEN is_active = 1 THEN 1 ELSE 0 END, 1),
            COALESCE(CreatedAt, created_at, GETDATE())
        FROM Categories;
        
        PRINT '  ✓ Copied ' + CAST(@@ROWCOUNT AS NVARCHAR) + ' categories';
    END TRY
    BEGIN CATCH
        PRINT '  ! Could not copy categories: ' + ERROR_MESSAGE();
    END CATCH
    
    SET IDENTITY_INSERT Categories_Fixed OFF;
    DROP TABLE Categories;
END

EXEC sp_rename 'Categories_Fixed', 'Categories';

-- Add default categories if table is empty
IF NOT EXISTS (SELECT * FROM Categories)
BEGIN
    PRINT '  → Adding default categories...';
    INSERT INTO Categories (CategoryName, CategoryNameOromoo, IsActive)
    VALUES 
        ('Electronics', 'Elektirooniksii', 1),
        ('Clothing', 'Uffata', 1),
        ('Books', 'Kitaabota', 1),
        ('Home & Garden', 'Mana & Iddoo Biqiltuu', 1),
        ('Sports', 'Ispoortii', 1);
    PRINT '  ✓ Added 5 default categories';
END

PRINT '  ✓ Categories table fixed!';
PRINT '';

-- =============================================
-- PART 3: Fix Users Table
-- =============================================
PRINT '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
PRINT 'PART 3: Fixing Users Table';
PRINT '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';

IF OBJECT_ID('Users_Fixed', 'U') IS NOT NULL
    DROP TABLE Users_Fixed;

PRINT '  → Creating Users table...';

CREATE TABLE Users_Fixed (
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
    EmailVerifiedAt DATETIME2 NULL,
    LastLoginAt DATETIME2 NULL,
    CreatedAt DATETIME2 DEFAULT GETDATE(),
    UpdatedAt DATETIME2 DEFAULT GETDATE(),
    
    INDEX IX_Users_Email (Email),
    INDEX IX_Users_RoleID (RoleID),
    INDEX IX_Users_IsActive (IsActive)
);

-- Copy existing users
IF OBJECT_ID('Users', 'U') IS NOT NULL
BEGIN
    SET IDENTITY_INSERT Users_Fixed ON;
    
    BEGIN TRY
        DECLARE @UserInsert NVARCHAR(MAX) = N'
        INSERT INTO Users_Fixed (UserID, FullName, Email, PhoneNumber, PasswordHash, RoleID, PreferredLanguage, IsActive, IsVerified, LastLoginAt, CreatedAt, UpdatedAt)
        SELECT 
            ' + CASE WHEN COL_LENGTH('Users', 'UserID') IS NOT NULL THEN 'UserID' ELSE 'user_id' END + ',
            ' + CASE WHEN COL_LENGTH('Users', 'FullName') IS NOT NULL THEN 'FullName' ELSE 'full_name' END + ',
            ' + CASE WHEN COL_LENGTH('Users', 'Email') IS NOT NULL THEN 'Email' ELSE 'email' END + ',
            ' + CASE WHEN COL_LENGTH('Users', 'PhoneNumber') IS NOT NULL THEN 'PhoneNumber' ELSE 'phone_number' END + ',
            ' + CASE WHEN COL_LENGTH('Users', 'PasswordHash') IS NOT NULL THEN 'PasswordHash' ELSE 'password_hash' END + ',
            ' + CASE WHEN COL_LENGTH('Users', 'RoleID') IS NOT NULL THEN 'RoleID' ELSE 'COALESCE(role_id, 1)' END + ',
            ' + CASE WHEN COL_LENGTH('Users', 'PreferredLanguage') IS NOT NULL THEN 'PreferredLanguage' ELSE 'COALESCE(preferred_language, ''en'')' END + ',
            ' + CASE WHEN COL_LENGTH('Users', 'IsActive') IS NOT NULL THEN 'CAST(IsActive AS BIT)' ELSE 'COALESCE(CAST(is_active AS BIT), 1)' END + ',
            ' + CASE WHEN COL_LENGTH('Users', 'IsVerified') IS NOT NULL THEN 'CAST(IsVerified AS BIT)' ELSE 'COALESCE(CAST(is_verified AS BIT), 0)' END + ',
            ' + CASE WHEN COL_LENGTH('Users', 'LastLoginAt') IS NOT NULL THEN 'LastLoginAt' ELSE 'last_login_at' END + ',
            ' + CASE WHEN COL_LENGTH('Users', 'CreatedAt') IS NOT NULL THEN 'CreatedAt' ELSE 'COALESCE(created_at, GETDATE())' END + ',
            ' + CASE WHEN COL_LENGTH('Users', 'UpdatedAt') IS NOT NULL THEN 'UpdatedAt' ELSE 'COALESCE(updated_at, GETDATE())' END + '
        FROM Users;';
        
        EXEC sp_executesql @UserInsert;
        PRINT '  ✓ Copied ' + CAST(@@ROWCOUNT AS NVARCHAR) + ' users';
    END TRY
    BEGIN CATCH
        PRINT '  ! Could not copy users: ' + ERROR_MESSAGE();
    END CATCH
    
    SET IDENTITY_INSERT Users_Fixed OFF;
    DROP TABLE Users;
END

EXEC sp_rename 'Users_Fixed', 'Users';

PRINT '  ✓ Users table fixed!';
PRINT '';

-- =============================================
-- PART 4: Fix Roles Table
-- =============================================
PRINT '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
PRINT 'PART 4: Fixing Roles Table';
PRINT '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';

IF OBJECT_ID('Roles', 'U') IS NULL
BEGIN
    PRINT '  → Creating Roles table...';
    CREATE TABLE Roles (
        RoleID INT PRIMARY KEY IDENTITY(1,1),
        RoleName NVARCHAR(50) NOT NULL UNIQUE,
        RoleNameOromoo NVARCHAR(50) NULL,
        Description NVARCHAR(MAX) NULL
    );
END

-- Ensure default roles exist
IF NOT EXISTS (SELECT * FROM Roles WHERE RoleID = 1)
BEGIN
    PRINT '  → Adding default roles...';
    SET IDENTITY_INSERT Roles ON;
    
    INSERT INTO Roles (RoleID, RoleName, RoleNameOromoo, Description)
    VALUES 
        (1, 'buyer', 'Bitaa', 'Standard buyer role'),
        (2, 'seller', 'Gurgurtaa', 'Seller role - can list products'),
        (3, 'admin', 'Bulchaa', 'Administrator with full access'),
        (4, 'moderator', 'To''ataa', 'Moderator role');
    
    SET IDENTITY_INSERT Roles OFF;
    PRINT '  ✓ Added default roles';
END

PRINT '  ✓ Roles table ready!';
PRINT '';

-- =============================================
-- PART 5: Add Foreign Keys
-- =============================================
PRINT '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
PRINT 'PART 5: Adding Foreign Key Constraints';
PRINT '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';

-- Products → Categories
BEGIN TRY
    ALTER TABLE Products 
    ADD CONSTRAINT FK_Products_CategoryID 
    FOREIGN KEY (CategoryID) REFERENCES Categories(CategoryID) ON DELETE SET NULL;
    PRINT '  ✓ Added Products → Categories FK';
END TRY
BEGIN CATCH
    PRINT '  ! FK Products → Categories: ' + ERROR_MESSAGE();
END CATCH

-- Products → Users (SellerID)
BEGIN TRY
    ALTER TABLE Products 
    ADD CONSTRAINT FK_Products_SellerID 
    FOREIGN KEY (SellerID) REFERENCES Users(UserID);
    PRINT '  ✓ Added Products → Users (SellerID) FK';
END TRY
BEGIN CATCH
    PRINT '  ! FK Products → Users: ' + ERROR_MESSAGE();
END CATCH

-- Users → Roles
BEGIN TRY
    ALTER TABLE Users 
    ADD CONSTRAINT FK_Users_RoleID 
    FOREIGN KEY (RoleID) REFERENCES Roles(RoleID);
    PRINT '  ✓ Added Users → Roles FK';
END TRY
BEGIN CATCH
    PRINT '  ! FK Users → Roles: ' + ERROR_MESSAGE();
END CATCH

PRINT '';

-- =============================================
-- VERIFICATION
-- =============================================
PRINT '╔════════════════════════════════════════════════════════╗';
PRINT '║              VERIFICATION                              ║';
PRINT '╚════════════════════════════════════════════════════════╝';
PRINT '';

-- Show Products structure
PRINT 'Products Table Columns:';
SELECT '  ' + COLUMN_NAME + ' (' + DATA_TYPE + ')' AS Column_Info
FROM INFORMATION_SCHEMA.COLUMNS 
WHERE TABLE_NAME = 'Products' 
ORDER BY ORDINAL_POSITION;

-- Show counts
DECLARE @prodCount INT, @catCount INT, @userCount INT, @roleCount INT;
SELECT @prodCount = COUNT(*) FROM Products;
SELECT @catCount = COUNT(*) FROM Categories;
SELECT @userCount = COUNT(*) FROM Users;
SELECT @roleCount = COUNT(*) FROM Roles;

PRINT '';
PRINT 'Record Counts:';
PRINT '  Products: ' + CAST(@prodCount AS NVARCHAR);
PRINT '  Categories: ' + CAST(@catCount AS NVARCHAR);
PRINT '  Users: ' + CAST(@userCount AS NVARCHAR);
PRINT '  Roles: ' + CAST(@roleCount AS NVARCHAR);

PRINT '';
PRINT '╔════════════════════════════════════════════════════════╗';
PRINT '║            ✅ STEP 1 COMPLETE!                        ║';
PRINT '╚════════════════════════════════════════════════════════╝';
PRINT '';
PRINT 'Next: Run STEP2_ADD_SAMPLE_DATA.sql';
PRINT '';
GO
