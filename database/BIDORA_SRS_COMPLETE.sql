-- ============================================================================
-- BIDORA Online Marketplace - Complete SSMS Database Setup & Upgrade Script
-- Target: Microsoft SQL Server (SSMS)
-- Supports: English, Afaan Oromoo, Amharic | Currency: ETB
-- Safe to run on an empty OR existing BIDORA database (snake_case or PascalCase)
-- ============================================================================

IF NOT EXISTS (SELECT * FROM sys.databases WHERE name = 'BIDORA')
BEGIN
    CREATE DATABASE BIDORA;
END
GO

USE BIDORA;
GO

PRINT '============================================================';
PRINT 'BIDORA SRS Database Setup & Alignment Starting...';
PRINT '============================================================';
GO

-- ============================================================================
-- 1. ROLES
-- ============================================================================
IF OBJECT_ID('Roles', 'U') IS NULL
BEGIN
    CREATE TABLE Roles (
        RoleID INT PRIMARY KEY,
        RoleName NVARCHAR(50) NOT NULL UNIQUE,
        RoleNameOromoo NVARCHAR(50) NULL,
        Description NVARCHAR(255) NULL,
        CreatedAt DATETIME2 DEFAULT GETDATE()
    );
END
ELSE
BEGIN
    IF COL_LENGTH('Roles', 'role_id') IS NOT NULL AND COL_LENGTH('Roles', 'RoleID') IS NULL
        EXEC sp_rename 'Roles.role_id', 'RoleID', 'COLUMN';
    IF COL_LENGTH('Roles', 'role_name') IS NOT NULL AND COL_LENGTH('Roles', 'RoleName') IS NULL
        EXEC sp_rename 'Roles.role_name', 'RoleName', 'COLUMN';
    IF COL_LENGTH('Roles', 'RoleNameOromoo') IS NULL
        ALTER TABLE Roles ADD RoleNameOromoo NVARCHAR(50) NULL;
    IF COL_LENGTH('Roles', 'Description') IS NULL
        ALTER TABLE Roles ADD Description NVARCHAR(255) NULL;
    IF COL_LENGTH('Roles', 'CreatedAt') IS NULL
        ALTER TABLE Roles ADD CreatedAt DATETIME2 DEFAULT GETDATE();
END
GO

-- Seed Roles safely (handles both IDENTITY and non-IDENTITY RoleID without Msg 544)
IF COLUMNPROPERTY(OBJECT_ID('Roles'), 'RoleID', 'IsIdentity') = 1
BEGIN
    IF NOT EXISTS (SELECT 1 FROM Roles WHERE LOWER(RoleName) = 'buyer')
        INSERT INTO Roles (RoleName, RoleNameOromoo, Description) VALUES ('buyer', 'Bitaa', 'Standard buyer account');
    IF NOT EXISTS (SELECT 1 FROM Roles WHERE LOWER(RoleName) = 'seller')
        INSERT INTO Roles (RoleName, RoleNameOromoo, Description) VALUES ('seller', 'Gurgurtaa', 'Seller account - can list products and auctions');
    IF NOT EXISTS (SELECT 1 FROM Roles WHERE LOWER(RoleName) = 'admin')
        INSERT INTO Roles (RoleName, RoleNameOromoo, Description) VALUES ('admin', 'Bulchaa', 'Administrator with full access');
    IF NOT EXISTS (SELECT 1 FROM Roles WHERE LOWER(RoleName) = 'moderator')
        INSERT INTO Roles (RoleName, RoleNameOromoo, Description) VALUES ('moderator', 'To''ataa', 'Content moderator');
    IF NOT EXISTS (SELECT 1 FROM Roles WHERE LOWER(RoleName) = 'delivery_provider')
        INSERT INTO Roles (RoleName, RoleNameOromoo, Description) VALUES ('delivery_provider', 'Geejjibaa', 'Delivery provider account');
END
ELSE
BEGIN
    EXEC sp_executesql N'
        IF NOT EXISTS (SELECT 1 FROM Roles WHERE LOWER(RoleName) = ''buyer'')
            INSERT INTO Roles (RoleID, RoleName, RoleNameOromoo, Description) VALUES (1, ''buyer'', ''Bitaa'', ''Standard buyer account'');
        IF NOT EXISTS (SELECT 1 FROM Roles WHERE LOWER(RoleName) = ''seller'')
            INSERT INTO Roles (RoleID, RoleName, RoleNameOromoo, Description) VALUES (2, ''seller'', ''Gurgurtaa'', ''Seller account - can list products and auctions'');
        IF NOT EXISTS (SELECT 1 FROM Roles WHERE LOWER(RoleName) = ''admin'')
            INSERT INTO Roles (RoleID, RoleName, RoleNameOromoo, Description) VALUES (3, ''admin'', ''Bulchaa'', ''Administrator with full access'');
        IF NOT EXISTS (SELECT 1 FROM Roles WHERE LOWER(RoleName) = ''moderator'')
            INSERT INTO Roles (RoleID, RoleName, RoleNameOromoo, Description) VALUES (4, ''moderator'', ''To''''ataa'', ''Content moderator'');
        IF NOT EXISTS (SELECT 1 FROM Roles WHERE LOWER(RoleName) = ''delivery_provider'')
            INSERT INTO Roles (RoleID, RoleName, RoleNameOromoo, Description) VALUES (5, ''delivery_provider'', ''Geejjibaa'', ''Delivery provider account'');
    ';
END
GO

-- ============================================================================
-- 2. USERS
-- ============================================================================
IF OBJECT_ID('Users', 'U') IS NULL
BEGIN
    CREATE TABLE Users (
        UserID INT PRIMARY KEY IDENTITY(1,1),
        FullName NVARCHAR(255) NOT NULL,
        Email NVARCHAR(255) NOT NULL UNIQUE,
        PhoneNumber NVARCHAR(20) NULL,
        PasswordHash NVARCHAR(255) NOT NULL,
        RoleID INT NOT NULL DEFAULT 1,
        PreferredLanguage NVARCHAR(5) DEFAULT 'en',
        ProfilePicture NVARCHAR(500) NULL,
        IsActive BIT NOT NULL DEFAULT 1,
        IsVerified BIT NOT NULL DEFAULT 0,
        ResetToken NVARCHAR(255) NULL,
        ResetTokenExpiry DATETIME2 NULL,
        LastLoginAt DATETIME2 NULL,
        CreatedAt DATETIME2 DEFAULT GETDATE(),
        UpdatedAt DATETIME2 DEFAULT GETDATE()
    );
END
ELSE
BEGIN
    IF COL_LENGTH('Users', 'user_id') IS NOT NULL AND COL_LENGTH('Users', 'UserID') IS NULL
        EXEC sp_rename 'Users.user_id', 'UserID', 'COLUMN';
    IF COL_LENGTH('Users', 'full_name') IS NOT NULL AND COL_LENGTH('Users', 'FullName') IS NULL
        EXEC sp_rename 'Users.full_name', 'FullName', 'COLUMN';
    IF COL_LENGTH('Users', 'email') IS NOT NULL AND COL_LENGTH('Users', 'Email') IS NULL
        EXEC sp_rename 'Users.email', 'Email', 'COLUMN';
    IF COL_LENGTH('Users', 'phone') IS NOT NULL AND COL_LENGTH('Users', 'PhoneNumber') IS NULL
        EXEC sp_rename 'Users.phone', 'PhoneNumber', 'COLUMN';
    IF COL_LENGTH('Users', 'password_hash') IS NOT NULL AND COL_LENGTH('Users', 'PasswordHash') IS NULL
        EXEC sp_rename 'Users.password_hash', 'PasswordHash', 'COLUMN';
    IF COL_LENGTH('Users', 'role_id') IS NOT NULL AND COL_LENGTH('Users', 'RoleID') IS NULL
        EXEC sp_rename 'Users.role_id', 'RoleID', 'COLUMN';
    IF COL_LENGTH('Users', 'preferred_language') IS NOT NULL AND COL_LENGTH('Users', 'PreferredLanguage') IS NULL
        EXEC sp_rename 'Users.preferred_language', 'PreferredLanguage', 'COLUMN';
    IF COL_LENGTH('Users', 'is_active') IS NOT NULL AND COL_LENGTH('Users', 'IsActive') IS NULL
        EXEC sp_rename 'Users.is_active', 'IsActive', 'COLUMN';
    IF COL_LENGTH('Users', 'is_verified') IS NOT NULL AND COL_LENGTH('Users', 'IsVerified') IS NULL
        EXEC sp_rename 'Users.is_verified', 'IsVerified', 'COLUMN';
    IF COL_LENGTH('Users', 'RoleID') IS NULL ALTER TABLE Users ADD RoleID INT NOT NULL DEFAULT 1;
    IF COL_LENGTH('Users', 'PreferredLanguage') IS NULL ALTER TABLE Users ADD PreferredLanguage NVARCHAR(5) DEFAULT 'en';
    IF COL_LENGTH('Users', 'ProfilePicture') IS NULL ALTER TABLE Users ADD ProfilePicture NVARCHAR(500) NULL;
    IF COL_LENGTH('Users', 'IsActive') IS NULL ALTER TABLE Users ADD IsActive BIT NOT NULL DEFAULT 1;
    IF COL_LENGTH('Users', 'IsVerified') IS NULL ALTER TABLE Users ADD IsVerified BIT NOT NULL DEFAULT 0;
    IF COL_LENGTH('Users', 'ResetToken') IS NULL ALTER TABLE Users ADD ResetToken NVARCHAR(255) NULL;
    IF COL_LENGTH('Users', 'ResetTokenExpiry') IS NULL ALTER TABLE Users ADD ResetTokenExpiry DATETIME2 NULL;
    IF COL_LENGTH('Users', 'LastLoginAt') IS NULL ALTER TABLE Users ADD LastLoginAt DATETIME2 NULL;
    IF COL_LENGTH('Users', 'CreatedAt') IS NULL ALTER TABLE Users ADD CreatedAt DATETIME2 DEFAULT GETDATE();
    IF COL_LENGTH('Users', 'UpdatedAt') IS NULL ALTER TABLE Users ADD UpdatedAt DATETIME2 DEFAULT GETDATE();
END
GO

-- ============================================================================
-- 3. SELLER_PROFILES
-- ============================================================================
IF OBJECT_ID('Seller_Profiles', 'U') IS NULL
BEGIN
    CREATE TABLE Seller_Profiles (
        SellerID INT PRIMARY KEY IDENTITY(1,1),
        UserID INT NOT NULL UNIQUE,
        BusinessName NVARCHAR(255) NOT NULL,
        BusinessNameOromoo NVARCHAR(255) NULL,
        BusinessDescription NVARCHAR(MAX) NULL,
        BusinessDescriptionOromoo NVARCHAR(MAX) NULL,
        City NVARCHAR(100) NULL,
        Region NVARCHAR(100) NULL,
        IsVerified BIT NOT NULL DEFAULT 1,
        VerificationStatus NVARCHAR(20) DEFAULT 'Verified',
        Rating DECIMAL(3,2) DEFAULT 0.00,
        TotalSales INT DEFAULT 0,
        TotalRevenue DECIMAL(18,2) DEFAULT 0.00,
        CreatedAt DATETIME2 DEFAULT GETDATE(),
        UpdatedAt DATETIME2 DEFAULT GETDATE()
    );
END
GO

-- ============================================================================
-- 4. CATEGORIES
-- ============================================================================
IF OBJECT_ID('Categories', 'U') IS NULL
BEGIN
    CREATE TABLE Categories (
        CategoryID INT PRIMARY KEY IDENTITY(1,1),
        CategoryName NVARCHAR(100) NOT NULL UNIQUE,
        CategoryNameOromoo NVARCHAR(100) NULL,
        CategoryNameAmharic NVARCHAR(100) NULL,
        Description NVARCHAR(500) NULL,
        ParentCategoryID INT NULL,
        ImageURL NVARCHAR(500) NULL,
        IsActive BIT NOT NULL DEFAULT 1,
        DisplayOrder INT DEFAULT 0,
        CreatedAt DATETIME2 DEFAULT GETDATE(),
        UpdatedAt DATETIME2 DEFAULT GETDATE()
    );
END
ELSE
BEGIN
    IF COL_LENGTH('Categories', 'category_id') IS NOT NULL AND COL_LENGTH('Categories', 'CategoryID') IS NULL
        EXEC sp_rename 'Categories.category_id', 'CategoryID', 'COLUMN';
    IF COL_LENGTH('Categories', 'parent_id') IS NOT NULL AND COL_LENGTH('Categories', 'ParentCategoryID') IS NULL
        EXEC sp_rename 'Categories.parent_id', 'ParentCategoryID', 'COLUMN';
    IF COL_LENGTH('Categories', 'is_active') IS NOT NULL AND COL_LENGTH('Categories', 'IsActive') IS NULL
        EXEC sp_rename 'Categories.is_active', 'IsActive', 'COLUMN';
    IF COL_LENGTH('Categories', 'CategoryName') IS NULL
        ALTER TABLE Categories ADD CategoryName NVARCHAR(100) NULL;
    IF COL_LENGTH('Categories', 'CategoryNameOromoo') IS NULL
        ALTER TABLE Categories ADD CategoryNameOromoo NVARCHAR(100) NULL;
    IF COL_LENGTH('Categories', 'CategoryNameAmharic') IS NULL
        ALTER TABLE Categories ADD CategoryNameAmharic NVARCHAR(100) NULL;
    IF COL_LENGTH('Categories', 'Description') IS NULL
        ALTER TABLE Categories ADD Description NVARCHAR(500) NULL;
    IF COL_LENGTH('Categories', 'ParentCategoryID') IS NULL
        ALTER TABLE Categories ADD ParentCategoryID INT NULL;
    IF COL_LENGTH('Categories', 'ImageURL') IS NULL
        ALTER TABLE Categories ADD ImageURL NVARCHAR(500) NULL;
    IF COL_LENGTH('Categories', 'IsActive') IS NULL
        ALTER TABLE Categories ADD IsActive BIT NOT NULL DEFAULT 1;
    IF COL_LENGTH('Categories', 'DisplayOrder') IS NULL
        ALTER TABLE Categories ADD DisplayOrder INT DEFAULT 0;
    IF COL_LENGTH('Categories', 'CreatedAt') IS NULL
        ALTER TABLE Categories ADD CreatedAt DATETIME2 DEFAULT GETDATE();
    IF COL_LENGTH('Categories', 'UpdatedAt') IS NULL
        ALTER TABLE Categories ADD UpdatedAt DATETIME2 DEFAULT GETDATE();
END
GO

-- Migrate names from legacy Category_Translations if it exists
IF OBJECT_ID('Category_Translations', 'U') IS NOT NULL
BEGIN
    EXEC sp_executesql N'
        UPDATE c
        SET c.CategoryName = COALESCE(c.CategoryName, en.name),
            c.CategoryNameOromoo = COALESCE(c.CategoryNameOromoo, om.name),
            c.CategoryNameAmharic = COALESCE(c.CategoryNameAmharic, am.name)
        FROM Categories c
        LEFT JOIN Category_Translations en ON en.category_id = c.CategoryID AND en.language = ''en''
        LEFT JOIN Category_Translations om ON om.category_id = c.CategoryID AND om.language = ''om''
        LEFT JOIN Category_Translations am ON am.category_id = c.CategoryID AND am.language = ''am''
        WHERE c.CategoryName IS NULL OR c.CategoryNameOromoo IS NULL OR c.CategoryNameAmharic IS NULL;
    ';
END
GO

UPDATE Categories
SET CategoryName = 'Category ' + CAST(CategoryID AS NVARCHAR(20))
WHERE CategoryName IS NULL;
GO

DECLARE @Cats TABLE (Name NVARCHAR(100), NameOm NVARCHAR(100), NameAm NVARCHAR(100), Ord INT);
INSERT INTO @Cats VALUES
('Electronics', 'Elektirooniksii', N'ኤሌክትሮኒክስ', 1),
('Clothing', 'Uffata', N'አልባሳት', 2),
('Books & Education', 'Kitaabota fi Barnoota', N'መጻሕፍት እና ትምህርት', 3),
('Home & Garden', 'Mana fi Iddoo Biqiltuu', N'ቤት እና የአትክልት ስፍራ', 4),
('Sports Equipment', 'Meeshaalee Ispoortii', N'የስፖርት መሳሪያዎች', 5),
('Mobile Phones', 'Bilbila Harkaa', N'ሞባይል ስልኮች', 6),
('Computers & Accessories', 'Kompiitara fi Meeshaalee', N'ኮምፒውተሮች እና መለዋወጫዎች', 7),
('Shoes & Bags', 'Kophee fi Boorsaa', N'ጫማዎች እና ቦርሳዎች', 8),
('Vehicles', 'Konkolaataa', N'ተሽከርካሪዎች', 9),
('Furniture', 'Meeshaalee Manaa', N'የቤት ዕቃዎች', 10),
('Home Appliances', 'Meeshaalee Elektirooniksii Manaa', N'የቤት ውስጥ መገልገያዎች', 11),
('Other Approved Products', 'Oomishaalee Biroo', N'ሌሎች የተፈቀዱ ምርቶች', 12);

INSERT INTO Categories (CategoryName, CategoryNameOromoo, CategoryNameAmharic, IsActive, DisplayOrder)
SELECT c.Name, c.NameOm, c.NameAm, 1, c.Ord
FROM @Cats c
WHERE NOT EXISTS (SELECT 1 FROM Categories existing WHERE existing.CategoryName = c.Name);
GO

-- ============================================================================
-- 5. PRODUCTS & PRODUCT_IMAGES
-- ============================================================================
IF OBJECT_ID('Products', 'U') IS NULL
BEGIN
    CREATE TABLE Products (
        ProductID INT PRIMARY KEY IDENTITY(1,1),
        ProductName NVARCHAR(255) NOT NULL,
        ProductNameOromoo NVARCHAR(255) NULL,
        ProductNameAmharic NVARCHAR(255) NULL,
        Description NVARCHAR(MAX) NULL,
        DescriptionOromoo NVARCHAR(MAX) NULL,
        DescriptionAmharic NVARCHAR(MAX) NULL,
        Price DECIMAL(12,2) NOT NULL,
        StockQuantity INT NOT NULL DEFAULT 0,
        CategoryID INT NULL,
        SellerID INT NOT NULL,
        Condition NVARCHAR(50) DEFAULT 'New',
        ImageURL NVARCHAR(500) NULL,
        OriginalLanguage NVARCHAR(5) DEFAULT 'en',
        Rating DECIMAL(3,2) DEFAULT 0.00,
        ReviewCount INT DEFAULT 0,
        SoldCount INT DEFAULT 0,
        ViewCount INT DEFAULT 0,
        IsActive BIT NOT NULL DEFAULT 1,
        IsFeatured BIT DEFAULT 0,
        CreatedAt DATETIME2 DEFAULT GETDATE(),
        UpdatedAt DATETIME2 DEFAULT GETDATE()
    );
END
ELSE
BEGIN
    IF COL_LENGTH('Products', 'product_id') IS NOT NULL AND COL_LENGTH('Products', 'ProductID') IS NULL
        EXEC sp_rename 'Products.product_id', 'ProductID', 'COLUMN';
    IF COL_LENGTH('Products', 'seller_id') IS NOT NULL AND COL_LENGTH('Products', 'SellerID') IS NULL
        EXEC sp_rename 'Products.seller_id', 'SellerID', 'COLUMN';
    IF COL_LENGTH('Products', 'category_id') IS NOT NULL AND COL_LENGTH('Products', 'CategoryID') IS NULL
        EXEC sp_rename 'Products.category_id', 'CategoryID', 'COLUMN';
    IF COL_LENGTH('Products', 'price') IS NOT NULL AND COL_LENGTH('Products', 'Price') IS NULL
        EXEC sp_rename 'Products.price', 'Price', 'COLUMN';
    IF COL_LENGTH('Products', 'item_condition') IS NOT NULL AND COL_LENGTH('Products', 'Condition') IS NULL
        EXEC sp_rename 'Products.item_condition', 'Condition', 'COLUMN';
    IF COL_LENGTH('Products', 'stock_quantity') IS NOT NULL AND COL_LENGTH('Products', 'StockQuantity') IS NULL
        EXEC sp_rename 'Products.stock_quantity', 'StockQuantity', 'COLUMN';
    IF COL_LENGTH('Products', 'original_language') IS NOT NULL AND COL_LENGTH('Products', 'OriginalLanguage') IS NULL
        EXEC sp_rename 'Products.original_language', 'OriginalLanguage', 'COLUMN';
    IF COL_LENGTH('Products', 'created_at') IS NOT NULL AND COL_LENGTH('Products', 'CreatedAt') IS NULL
        EXEC sp_rename 'Products.created_at', 'CreatedAt', 'COLUMN';
    IF COL_LENGTH('Products', 'SellerID') IS NULL ALTER TABLE Products ADD SellerID INT NOT NULL DEFAULT 1;
    IF COL_LENGTH('Products', 'CategoryID') IS NULL ALTER TABLE Products ADD CategoryID INT NULL;
    IF COL_LENGTH('Products', 'Price') IS NULL ALTER TABLE Products ADD Price DECIMAL(12,2) NOT NULL DEFAULT 0;
    IF COL_LENGTH('Products', 'Condition') IS NULL ALTER TABLE Products ADD Condition NVARCHAR(50) DEFAULT 'New';
    IF COL_LENGTH('Products', 'StockQuantity') IS NULL ALTER TABLE Products ADD StockQuantity INT NOT NULL DEFAULT 0;
    IF COL_LENGTH('Products', 'CreatedAt') IS NULL ALTER TABLE Products ADD CreatedAt DATETIME2 DEFAULT GETDATE();
    IF COL_LENGTH('Products', 'ProductName') IS NULL ALTER TABLE Products ADD ProductName NVARCHAR(255) NULL;
    IF COL_LENGTH('Products', 'ProductNameOromoo') IS NULL ALTER TABLE Products ADD ProductNameOromoo NVARCHAR(255) NULL;
    IF COL_LENGTH('Products', 'ProductNameAmharic') IS NULL ALTER TABLE Products ADD ProductNameAmharic NVARCHAR(255) NULL;
    IF COL_LENGTH('Products', 'Description') IS NULL ALTER TABLE Products ADD Description NVARCHAR(MAX) NULL;
    IF COL_LENGTH('Products', 'DescriptionOromoo') IS NULL ALTER TABLE Products ADD DescriptionOromoo NVARCHAR(MAX) NULL;
    IF COL_LENGTH('Products', 'DescriptionAmharic') IS NULL ALTER TABLE Products ADD DescriptionAmharic NVARCHAR(MAX) NULL;
    IF COL_LENGTH('Products', 'OriginalLanguage') IS NULL ALTER TABLE Products ADD OriginalLanguage NVARCHAR(5) DEFAULT 'en';
    IF COL_LENGTH('Products', 'ImageURL') IS NULL ALTER TABLE Products ADD ImageURL NVARCHAR(500) NULL;
    IF COL_LENGTH('Products', 'Rating') IS NULL ALTER TABLE Products ADD Rating DECIMAL(3,2) DEFAULT 0.00;
    IF COL_LENGTH('Products', 'ReviewCount') IS NULL ALTER TABLE Products ADD ReviewCount INT DEFAULT 0;
    IF COL_LENGTH('Products', 'SoldCount') IS NULL ALTER TABLE Products ADD SoldCount INT DEFAULT 0;
    IF COL_LENGTH('Products', 'IsActive') IS NULL ALTER TABLE Products ADD IsActive BIT NOT NULL DEFAULT 1;
    IF COL_LENGTH('Products', 'UpdatedAt') IS NULL ALTER TABLE Products ADD UpdatedAt DATETIME2 DEFAULT GETDATE();
END
GO

-- Migrate legacy Product_Translations, Products.status, and Product_Images into Products
IF OBJECT_ID('Product_Translations', 'U') IS NOT NULL
BEGIN
    EXEC sp_executesql N'
        UPDATE p
        SET p.ProductName = COALESCE(p.ProductName, en.name, orig.name),
            p.ProductNameOromoo = COALESCE(p.ProductNameOromoo, om.name),
            p.ProductNameAmharic = COALESCE(p.ProductNameAmharic, am.name),
            p.Description = COALESCE(p.Description, en.description, orig.description),
            p.DescriptionOromoo = COALESCE(p.DescriptionOromoo, om.description),
            p.DescriptionAmharic = COALESCE(p.DescriptionAmharic, am.description)
        FROM Products p
        LEFT JOIN Product_Translations orig ON orig.product_id = p.ProductID AND orig.language = ISNULL(p.OriginalLanguage, ''en'')
        LEFT JOIN Product_Translations en ON en.product_id = p.ProductID AND en.language = ''en''
        LEFT JOIN Product_Translations om ON om.product_id = p.ProductID AND om.language = ''om''
        LEFT JOIN Product_Translations am ON am.product_id = p.ProductID AND am.language = ''am''
        WHERE p.ProductName IS NULL OR p.Description IS NULL OR p.ProductNameOromoo IS NULL OR p.ProductNameAmharic IS NULL;
    ';
END
GO

IF COL_LENGTH('Products', 'status') IS NOT NULL
BEGIN
    DECLARE @dropProdCons NVARCHAR(MAX) = N'';
    SELECT @dropProdCons = @dropProdCons + N'ALTER TABLE Products DROP CONSTRAINT ' + QUOTENAME(cc.name) + N'; '
    FROM sys.check_constraints cc
    WHERE cc.parent_object_id = OBJECT_ID('Products') AND cc.definition LIKE '%status%';
    SELECT @dropProdCons = @dropProdCons + N'ALTER TABLE Products DROP CONSTRAINT ' + QUOTENAME(dc.name) + N'; '
    FROM sys.default_constraints dc
    INNER JOIN sys.columns c ON c.object_id = dc.parent_object_id AND c.column_id = dc.parent_column_id
    WHERE dc.parent_object_id = OBJECT_ID('Products') AND c.name = 'status';
    IF @dropProdCons <> N'' EXEC sp_executesql @dropProdCons;

    EXEC sp_executesql N'
        UPDATE Products SET IsActive = CASE WHEN LOWER(status) = ''active'' THEN 1 ELSE 0 END;
        ALTER TABLE Products DROP COLUMN status;
    ';
END
GO

UPDATE Products
SET ProductName = 'Product ' + CAST(ProductID AS NVARCHAR(20))
WHERE ProductName IS NULL;
GO

IF OBJECT_ID('Product_Images', 'U') IS NULL
BEGIN
    CREATE TABLE Product_Images (
        ImageID INT PRIMARY KEY IDENTITY(1,1),
        ProductID INT NOT NULL,
        ImageURL NVARCHAR(500) NOT NULL,
        IsPrimary BIT DEFAULT 0,
        DisplayOrder INT DEFAULT 0,
        CreatedAt DATETIME2 DEFAULT GETDATE()
    );
END
ELSE
BEGIN
    IF COL_LENGTH('Product_Images', 'image_id') IS NOT NULL AND COL_LENGTH('Product_Images', 'ImageID') IS NULL
        EXEC sp_rename 'Product_Images.image_id', 'ImageID', 'COLUMN';
    IF COL_LENGTH('Product_Images', 'product_id') IS NOT NULL AND COL_LENGTH('Product_Images', 'ProductID') IS NULL
        EXEC sp_rename 'Product_Images.product_id', 'ProductID', 'COLUMN';
    IF COL_LENGTH('Product_Images', 'image_url') IS NOT NULL AND COL_LENGTH('Product_Images', 'ImageURL') IS NULL
        EXEC sp_rename 'Product_Images.image_url', 'ImageURL', 'COLUMN';
    IF COL_LENGTH('Product_Images', 'IsPrimary') IS NULL ALTER TABLE Product_Images ADD IsPrimary BIT DEFAULT 0;
    IF COL_LENGTH('Product_Images', 'DisplayOrder') IS NULL ALTER TABLE Product_Images ADD DisplayOrder INT DEFAULT 0;
END
GO

UPDATE p
SET p.ImageURL = img.ImageURL
FROM Products p
CROSS APPLY (
    SELECT TOP 1 pi.ImageURL
    FROM Product_Images pi
    WHERE pi.ProductID = p.ProductID
    ORDER BY ISNULL(pi.IsPrimary, 0) DESC, pi.ImageID ASC
) img
WHERE p.ImageURL IS NULL;
GO

-- Ensure demo accounts work with password 'test123' and IsActive = 1
UPDATE Users
SET PasswordHash = '$2b$10$SvnayhN9yv5gDwA8tCVRBuyuDQVoElRwG2nXzOoeN4SGFYyPfURLC'
WHERE PasswordHash = '$2a$10$TESTHASH';

UPDATE Users SET IsActive = 1 WHERE IsActive IS NULL;

DECLARE @rBuyer INT = ISNULL((SELECT TOP 1 RoleID FROM Roles WHERE LOWER(RoleName) = 'buyer'), 1);
DECLARE @rSeller INT = ISNULL((SELECT TOP 1 RoleID FROM Roles WHERE LOWER(RoleName) = 'seller'), 2);
DECLARE @rAdmin INT = ISNULL((SELECT TOP 1 RoleID FROM Roles WHERE LOWER(RoleName) = 'admin'), 3);

IF NOT EXISTS (SELECT 1 FROM Users WHERE Email = 'seller@bidora.com')
    INSERT INTO Users (FullName, Email, PhoneNumber, PasswordHash, RoleID, PreferredLanguage, IsActive, IsVerified)
    VALUES ('Abebe Seller', 'seller@bidora.com', '0911111111', '$2b$10$SvnayhN9yv5gDwA8tCVRBuyuDQVoElRwG2nXzOoeN4SGFYyPfURLC', @rSeller, 'en', 1, 1);

IF NOT EXISTS (SELECT 1 FROM Users WHERE Email = 'buyer@bidora.com')
    INSERT INTO Users (FullName, Email, PhoneNumber, PasswordHash, RoleID, PreferredLanguage, IsActive, IsVerified)
    VALUES ('Chaltu Buyer', 'buyer@bidora.com', '0922222222', '$2b$10$SvnayhN9yv5gDwA8tCVRBuyuDQVoElRwG2nXzOoeN4SGFYyPfURLC', @rBuyer, 'en', 1, 1);

IF NOT EXISTS (SELECT 1 FROM Users WHERE Email = 'admin@bidora.com')
    INSERT INTO Users (FullName, Email, PhoneNumber, PasswordHash, RoleID, PreferredLanguage, IsActive, IsVerified)
    VALUES ('Admin User', 'admin@bidora.com', '0933333333', '$2b$10$SvnayhN9yv5gDwA8tCVRBuyuDQVoElRwG2nXzOoeN4SGFYyPfURLC', @rAdmin, 'en', 1, 1);
GO

IF NOT EXISTS (SELECT 1 FROM Products WHERE IsActive = 1)
BEGIN
    DECLARE @sellerId INT = (SELECT TOP 1 u.UserID FROM Users u INNER JOIN Roles r ON u.RoleID = r.RoleID WHERE r.RoleName = 'seller' ORDER BY u.UserID);
    IF @sellerId IS NULL SET @sellerId = (SELECT TOP 1 UserID FROM Users ORDER BY UserID);
    DECLARE @catElec INT = ISNULL((SELECT TOP 1 CategoryID FROM Categories WHERE CategoryName = 'Electronics'), (SELECT TOP 1 CategoryID FROM Categories));
    DECLARE @catCloth INT = ISNULL((SELECT TOP 1 CategoryID FROM Categories WHERE CategoryName = 'Clothing'), @catElec);
    DECLARE @catBooks INT = ISNULL((SELECT TOP 1 CategoryID FROM Categories WHERE CategoryName LIKE 'Books%'), @catElec);

    INSERT INTO Products (ProductName, ProductNameOromoo, ProductNameAmharic, Description, Price, StockQuantity, CategoryID, SellerID, Condition, IsActive, Rating, ReviewCount, SoldCount)
    VALUES
    ('Samsung Galaxy S23 Ultra', 'Samsung Galaxy S23 Ultra', N'ሳምሰንግ ጋላክሲ S23 Ultra', 'Flagship smartphone with 256GB storage and 200MP camera.', 42000.00, 15, @catElec, @sellerId, 'New', 1, 4.8, 12, 5),
    ('Dell XPS 15 Laptop', 'Kompiitara Dell XPS 15', N'ዴል XPS 15 ላፕቶፕ', 'Intel i7, 16GB RAM, 512GB SSD, 15.6" display.', 85000.00, 8, @catElec, @sellerId, 'New', 1, 4.9, 8, 3),
    ('Nike Air Max 270', 'Kophee Nike Air Max 270', N'ናይኪ ኤር ማክስ 270', 'Comfortable running shoes with Air Max cushioning.', 8500.00, 30, @catCloth, @sellerId, 'New', 1, 4.6, 15, 11),
    ('Atomic Habits', 'Amala Atomikii', N'አቶሚክ ሀቢትስ', 'Bestselling personal growth book by James Clear.', 920.00, 40, @catBooks, @sellerId, 'New', 1, 4.9, 25, 19);
END
GO

-- ============================================================================
-- 6. CARTITEMS
-- ============================================================================
IF OBJECT_ID('CartItems', 'U') IS NULL
BEGIN
    CREATE TABLE CartItems (
        CartItemID INT PRIMARY KEY IDENTITY(1,1),
        UserID INT NOT NULL,
        ProductID INT NOT NULL,
        Quantity INT NOT NULL DEFAULT 1,
        CreatedAt DATETIME2 DEFAULT GETDATE(),
        UpdatedAt DATETIME2 DEFAULT GETDATE(),
        CONSTRAINT UQ_CartItems_UserProduct UNIQUE (UserID, ProductID)
    );
END
GO

-- ============================================================================
-- 7. ORDERS & ORDER_ITEMS
-- ============================================================================
IF OBJECT_ID('Orders', 'U') IS NULL
BEGIN
    CREATE TABLE Orders (
        OrderID INT PRIMARY KEY IDENTITY(1,1),
        OrderNumber NVARCHAR(50) NOT NULL UNIQUE,
        BuyerID INT NOT NULL,
        SellerID INT NULL,
        Subtotal DECIMAL(12,2) NOT NULL DEFAULT 0,
        DeliveryFee DECIMAL(12,2) NOT NULL DEFAULT 0,
        TotalAmount DECIMAL(12,2) NOT NULL,
        Currency NVARCHAR(5) DEFAULT 'ETB',
        OrderStatus NVARCHAR(30) DEFAULT 'Pending',
        PaymentStatus NVARCHAR(30) DEFAULT 'Pending',
        PaymentMethod NVARCHAR(50) NULL,
        ShippingName NVARCHAR(150) NULL,
        ShippingPhone NVARCHAR(30) NULL,
        ShippingCity NVARCHAR(100) NULL,
        ShippingRegion NVARCHAR(100) NULL,
        ShippingAddress NVARCHAR(500) NULL,
        Notes NVARCHAR(500) NULL,
        CreatedAt DATETIME2 DEFAULT GETDATE(),
        UpdatedAt DATETIME2 DEFAULT GETDATE()
    );
END
ELSE
BEGIN
    IF COL_LENGTH('Orders', 'order_id') IS NOT NULL AND COL_LENGTH('Orders', 'OrderID') IS NULL
        EXEC sp_rename 'Orders.order_id', 'OrderID', 'COLUMN';
    IF COL_LENGTH('Orders', 'order_number') IS NOT NULL AND COL_LENGTH('Orders', 'OrderNumber') IS NULL
        EXEC sp_rename 'Orders.order_number', 'OrderNumber', 'COLUMN';
    IF COL_LENGTH('Orders', 'buyer_id') IS NOT NULL AND COL_LENGTH('Orders', 'BuyerID') IS NULL
        EXEC sp_rename 'Orders.buyer_id', 'BuyerID', 'COLUMN';
    IF COL_LENGTH('Orders', 'seller_id') IS NOT NULL AND COL_LENGTH('Orders', 'SellerID') IS NULL
        EXEC sp_rename 'Orders.seller_id', 'SellerID', 'COLUMN';
    IF COL_LENGTH('Orders', 'total') IS NOT NULL AND COL_LENGTH('Orders', 'TotalAmount') IS NULL
        EXEC sp_rename 'Orders.total', 'TotalAmount', 'COLUMN';
    IF COL_LENGTH('Orders', 'shipping_name') IS NOT NULL AND COL_LENGTH('Orders', 'ShippingName') IS NULL
        EXEC sp_rename 'Orders.shipping_name', 'ShippingName', 'COLUMN';
    IF COL_LENGTH('Orders', 'shipping_phone') IS NOT NULL AND COL_LENGTH('Orders', 'ShippingPhone') IS NULL
        EXEC sp_rename 'Orders.shipping_phone', 'ShippingPhone', 'COLUMN';
    IF COL_LENGTH('Orders', 'shipping_city') IS NOT NULL AND COL_LENGTH('Orders', 'ShippingCity') IS NULL
        EXEC sp_rename 'Orders.shipping_city', 'ShippingCity', 'COLUMN';
    IF COL_LENGTH('Orders', 'shipping_address') IS NOT NULL AND COL_LENGTH('Orders', 'ShippingAddress') IS NULL
        EXEC sp_rename 'Orders.shipping_address', 'ShippingAddress', 'COLUMN';
    IF COL_LENGTH('Orders', 'notes') IS NOT NULL AND COL_LENGTH('Orders', 'Notes') IS NULL
        EXEC sp_rename 'Orders.notes', 'Notes', 'COLUMN';
    IF COL_LENGTH('Orders', 'created_at') IS NOT NULL AND COL_LENGTH('Orders', 'CreatedAt') IS NULL
        EXEC sp_rename 'Orders.created_at', 'CreatedAt', 'COLUMN';
    IF COL_LENGTH('Orders', 'updated_at') IS NOT NULL AND COL_LENGTH('Orders', 'UpdatedAt') IS NULL
        EXEC sp_rename 'Orders.updated_at', 'UpdatedAt', 'COLUMN';
    IF COL_LENGTH('Orders', 'SellerID') IS NULL ALTER TABLE Orders ADD SellerID INT NULL;
    IF COL_LENGTH('Orders', 'Subtotal') IS NULL ALTER TABLE Orders ADD Subtotal DECIMAL(12,2) NOT NULL DEFAULT 0;
    IF COL_LENGTH('Orders', 'DeliveryFee') IS NULL ALTER TABLE Orders ADD DeliveryFee DECIMAL(12,2) NOT NULL DEFAULT 0;
    IF COL_LENGTH('Orders', 'Currency') IS NULL ALTER TABLE Orders ADD Currency NVARCHAR(5) DEFAULT 'ETB';
    IF COL_LENGTH('Orders', 'OrderStatus') IS NULL ALTER TABLE Orders ADD OrderStatus NVARCHAR(30) DEFAULT 'Pending';
    IF COL_LENGTH('Orders', 'PaymentStatus') IS NULL ALTER TABLE Orders ADD PaymentStatus NVARCHAR(30) DEFAULT 'Pending';
    IF COL_LENGTH('Orders', 'PaymentMethod') IS NULL ALTER TABLE Orders ADD PaymentMethod NVARCHAR(50) NULL;
    IF COL_LENGTH('Orders', 'ShippingName') IS NULL ALTER TABLE Orders ADD ShippingName NVARCHAR(150) NULL;
    IF COL_LENGTH('Orders', 'ShippingPhone') IS NULL ALTER TABLE Orders ADD ShippingPhone NVARCHAR(30) NULL;
    IF COL_LENGTH('Orders', 'ShippingCity') IS NULL ALTER TABLE Orders ADD ShippingCity NVARCHAR(100) NULL;
    IF COL_LENGTH('Orders', 'ShippingRegion') IS NULL ALTER TABLE Orders ADD ShippingRegion NVARCHAR(100) NULL;
    IF COL_LENGTH('Orders', 'ShippingAddress') IS NULL ALTER TABLE Orders ADD ShippingAddress NVARCHAR(500) NULL;
    IF COL_LENGTH('Orders', 'Notes') IS NULL ALTER TABLE Orders ADD Notes NVARCHAR(500) NULL;
    IF COL_LENGTH('Orders', 'CreatedAt') IS NULL ALTER TABLE Orders ADD CreatedAt DATETIME2 DEFAULT GETDATE();
    IF COL_LENGTH('Orders', 'UpdatedAt') IS NULL ALTER TABLE Orders ADD UpdatedAt DATETIME2 DEFAULT GETDATE();
END
GO

IF OBJECT_ID('Order_Items', 'U') IS NULL
BEGIN
    CREATE TABLE Order_Items (
        OrderItemID INT PRIMARY KEY IDENTITY(1,1),
        OrderID INT NOT NULL,
        ProductID INT NOT NULL,
        SellerID INT NOT NULL,
        Quantity INT NOT NULL,
        UnitPrice DECIMAL(12,2) NOT NULL,
        TotalPrice DECIMAL(12,2) NOT NULL,
        CreatedAt DATETIME2 DEFAULT GETDATE()
    );
END
ELSE
BEGIN
    IF COL_LENGTH('Order_Items', 'order_item_id') IS NOT NULL AND COL_LENGTH('Order_Items', 'OrderItemID') IS NULL
        EXEC sp_rename 'Order_Items.order_item_id', 'OrderItemID', 'COLUMN';
    IF COL_LENGTH('Order_Items', 'order_id') IS NOT NULL AND COL_LENGTH('Order_Items', 'OrderID') IS NULL
        EXEC sp_rename 'Order_Items.order_id', 'OrderID', 'COLUMN';
    IF COL_LENGTH('Order_Items', 'product_id') IS NOT NULL AND COL_LENGTH('Order_Items', 'ProductID') IS NULL
        EXEC sp_rename 'Order_Items.product_id', 'ProductID', 'COLUMN';
    IF COL_LENGTH('Order_Items', 'quantity') IS NOT NULL AND COL_LENGTH('Order_Items', 'Quantity') IS NULL
        EXEC sp_rename 'Order_Items.quantity', 'Quantity', 'COLUMN';
    IF COL_LENGTH('Order_Items', 'unit_price') IS NOT NULL AND COL_LENGTH('Order_Items', 'UnitPrice') IS NULL
        EXEC sp_rename 'Order_Items.unit_price', 'UnitPrice', 'COLUMN';
    IF COL_LENGTH('Order_Items', 'line_total') IS NOT NULL AND COL_LENGTH('Order_Items', 'TotalPrice') IS NULL
        EXEC sp_rename 'Order_Items.line_total', 'TotalPrice', 'COLUMN';
    IF COL_LENGTH('Order_Items', 'SellerID') IS NULL ALTER TABLE Order_Items ADD SellerID INT NOT NULL DEFAULT 1;
    IF COL_LENGTH('Order_Items', 'CreatedAt') IS NULL ALTER TABLE Order_Items ADD CreatedAt DATETIME2 DEFAULT GETDATE();
END
GO

-- ============================================================================
-- 8. PAYMENTS
-- ============================================================================
IF OBJECT_ID('Payments', 'U') IS NULL
BEGIN
    CREATE TABLE Payments (
        PaymentID INT PRIMARY KEY IDENTITY(1,1),
        Reference NVARCHAR(60) NOT NULL UNIQUE,
        OrderID INT NOT NULL,
        UserID INT NOT NULL,
        Provider NVARCHAR(50) NOT NULL,
        ProviderReference NVARCHAR(150) NULL,
        Amount DECIMAL(12,2) NOT NULL,
        Currency NVARCHAR(5) DEFAULT 'ETB',
        PaymentStatus NVARCHAR(30) DEFAULT 'Pending',
        PaidAt DATETIME2 NULL,
        CreatedAt DATETIME2 DEFAULT GETDATE(),
        UpdatedAt DATETIME2 DEFAULT GETDATE()
    );
END
ELSE
BEGIN
    IF COL_LENGTH('Payments', 'payment_id') IS NOT NULL AND COL_LENGTH('Payments', 'PaymentID') IS NULL
        EXEC sp_rename 'Payments.payment_id', 'PaymentID', 'COLUMN';
    IF COL_LENGTH('Payments', 'reference') IS NOT NULL AND COL_LENGTH('Payments', 'Reference') IS NULL
        EXEC sp_rename 'Payments.reference', 'Reference', 'COLUMN';
    IF COL_LENGTH('Payments', 'order_id') IS NOT NULL AND COL_LENGTH('Payments', 'OrderID') IS NULL
        EXEC sp_rename 'Payments.order_id', 'OrderID', 'COLUMN';
    IF COL_LENGTH('Payments', 'buyer_id') IS NOT NULL AND COL_LENGTH('Payments', 'UserID') IS NULL
        EXEC sp_rename 'Payments.buyer_id', 'UserID', 'COLUMN';
    IF COL_LENGTH('Payments', 'provider') IS NOT NULL AND COL_LENGTH('Payments', 'Provider') IS NULL
        EXEC sp_rename 'Payments.provider', 'Provider', 'COLUMN';
    IF COL_LENGTH('Payments', 'provider_reference') IS NOT NULL AND COL_LENGTH('Payments', 'ProviderReference') IS NULL
        EXEC sp_rename 'Payments.provider_reference', 'ProviderReference', 'COLUMN';
    IF COL_LENGTH('Payments', 'amount') IS NOT NULL AND COL_LENGTH('Payments', 'Amount') IS NULL
        EXEC sp_rename 'Payments.amount', 'Amount', 'COLUMN';
    IF COL_LENGTH('Payments', 'Reference') IS NULL ALTER TABLE Payments ADD Reference NVARCHAR(60) NULL;
    IF COL_LENGTH('Payments', 'Provider') IS NULL ALTER TABLE Payments ADD Provider NVARCHAR(50) NULL;
    IF COL_LENGTH('Payments', 'ProviderReference') IS NULL ALTER TABLE Payments ADD ProviderReference NVARCHAR(150) NULL;
    IF COL_LENGTH('Payments', 'Currency') IS NULL ALTER TABLE Payments ADD Currency NVARCHAR(5) DEFAULT 'ETB';
    IF COL_LENGTH('Payments', 'PaymentStatus') IS NULL ALTER TABLE Payments ADD PaymentStatus NVARCHAR(30) DEFAULT 'Pending';
    IF COL_LENGTH('Payments', 'PaidAt') IS NULL ALTER TABLE Payments ADD PaidAt DATETIME2 NULL;
    IF COL_LENGTH('Payments', 'CreatedAt') IS NULL ALTER TABLE Payments ADD CreatedAt DATETIME2 DEFAULT GETDATE();
    IF COL_LENGTH('Payments', 'UpdatedAt') IS NULL ALTER TABLE Payments ADD UpdatedAt DATETIME2 DEFAULT GETDATE();
END
GO

-- ============================================================================
-- 9. DELIVERY_PROVIDERS, DELIVERIES & DELIVERY_EVENTS
-- ============================================================================
IF OBJECT_ID('Delivery_Providers', 'U') IS NULL
BEGIN
    CREATE TABLE Delivery_Providers (
        ProviderID INT PRIMARY KEY IDENTITY(1,1),
        UserID INT NULL,
        CompanyName NVARCHAR(150) NOT NULL,
        Phone NVARCHAR(30) NULL,
        IsActive BIT NOT NULL DEFAULT 1,
        CreatedAt DATETIME2 DEFAULT GETDATE()
    );
END
ELSE
BEGIN
    IF COL_LENGTH('Delivery_Providers', 'provider_id') IS NOT NULL AND COL_LENGTH('Delivery_Providers', 'ProviderID') IS NULL
        EXEC sp_rename 'Delivery_Providers.provider_id', 'ProviderID', 'COLUMN';
    IF COL_LENGTH('Delivery_Providers', 'user_id') IS NOT NULL AND COL_LENGTH('Delivery_Providers', 'UserID') IS NULL
        EXEC sp_rename 'Delivery_Providers.user_id', 'UserID', 'COLUMN';
    IF COL_LENGTH('Delivery_Providers', 'company_name') IS NOT NULL AND COL_LENGTH('Delivery_Providers', 'CompanyName') IS NULL
        EXEC sp_rename 'Delivery_Providers.company_name', 'CompanyName', 'COLUMN';
    IF COL_LENGTH('Delivery_Providers', 'phone') IS NOT NULL AND COL_LENGTH('Delivery_Providers', 'Phone') IS NULL
        EXEC sp_rename 'Delivery_Providers.phone', 'Phone', 'COLUMN';
    IF COL_LENGTH('Delivery_Providers', 'is_active') IS NOT NULL AND COL_LENGTH('Delivery_Providers', 'IsActive') IS NULL
        EXEC sp_rename 'Delivery_Providers.is_active', 'IsActive', 'COLUMN';
    IF COL_LENGTH('Delivery_Providers', 'UserID') IS NULL ALTER TABLE Delivery_Providers ADD UserID INT NULL;
    IF COL_LENGTH('Delivery_Providers', 'CompanyName') IS NULL ALTER TABLE Delivery_Providers ADD CompanyName NVARCHAR(150) NOT NULL DEFAULT 'Delivery Partner';
    IF COL_LENGTH('Delivery_Providers', 'Phone') IS NULL ALTER TABLE Delivery_Providers ADD Phone NVARCHAR(30) NULL;
    IF COL_LENGTH('Delivery_Providers', 'IsActive') IS NULL ALTER TABLE Delivery_Providers ADD IsActive BIT NOT NULL DEFAULT 1;
    IF COL_LENGTH('Delivery_Providers', 'CreatedAt') IS NULL ALTER TABLE Delivery_Providers ADD CreatedAt DATETIME2 DEFAULT GETDATE();
END
GO

IF NOT EXISTS (SELECT 1 FROM Delivery_Providers)
BEGIN
    INSERT INTO Delivery_Providers (CompanyName, Phone, IsActive) VALUES
    ('BIDORA Express Addis', '0911000101', 1),
    ('Ethiopian Postal Service', '0911000102', 1),
    ('ZayRide Logistics', '0911000103', 1);
END
GO

IF OBJECT_ID('Deliveries', 'U') IS NULL
BEGIN
    CREATE TABLE Deliveries (
        DeliveryID INT PRIMARY KEY IDENTITY(1,1),
        OrderID INT NOT NULL UNIQUE,
        Method NVARCHAR(30) DEFAULT 'seller',
        ProviderID INT NULL,
        TrackingNumber NVARCHAR(100) NULL,
        DeliveryStatus NVARCHAR(30) DEFAULT 'Assigned',
        DeliveryNotes NVARCHAR(MAX) NULL,
        EstimatedDeliveryDate DATETIME2 NULL,
        DeliveredAt DATETIME2 NULL,
        CreatedAt DATETIME2 DEFAULT GETDATE(),
        UpdatedAt DATETIME2 DEFAULT GETDATE()
    );
END
ELSE
BEGIN
    IF COL_LENGTH('Deliveries', 'delivery_id') IS NOT NULL AND COL_LENGTH('Deliveries', 'DeliveryID') IS NULL
        EXEC sp_rename 'Deliveries.delivery_id', 'DeliveryID', 'COLUMN';
    IF COL_LENGTH('Deliveries', 'order_id') IS NOT NULL AND COL_LENGTH('Deliveries', 'OrderID') IS NULL
        EXEC sp_rename 'Deliveries.order_id', 'OrderID', 'COLUMN';
    IF COL_LENGTH('Deliveries', 'method') IS NOT NULL AND COL_LENGTH('Deliveries', 'Method') IS NULL
        EXEC sp_rename 'Deliveries.method', 'Method', 'COLUMN';
    IF COL_LENGTH('Deliveries', 'provider_id') IS NOT NULL AND COL_LENGTH('Deliveries', 'ProviderID') IS NULL
        EXEC sp_rename 'Deliveries.provider_id', 'ProviderID', 'COLUMN';
    IF COL_LENGTH('Deliveries', 'delivered_at') IS NOT NULL AND COL_LENGTH('Deliveries', 'DeliveredAt') IS NULL
        EXEC sp_rename 'Deliveries.delivered_at', 'DeliveredAt', 'COLUMN';
    IF COL_LENGTH('Deliveries', 'Method') IS NULL ALTER TABLE Deliveries ADD Method NVARCHAR(30) DEFAULT 'seller';
    IF COL_LENGTH('Deliveries', 'ProviderID') IS NULL ALTER TABLE Deliveries ADD ProviderID INT NULL;
    IF COL_LENGTH('Deliveries', 'TrackingNumber') IS NULL ALTER TABLE Deliveries ADD TrackingNumber NVARCHAR(100) NULL;
    IF COL_LENGTH('Deliveries', 'DeliveryStatus') IS NULL ALTER TABLE Deliveries ADD DeliveryStatus NVARCHAR(30) DEFAULT 'Assigned';
    IF COL_LENGTH('Deliveries', 'DeliveredAt') IS NULL ALTER TABLE Deliveries ADD DeliveredAt DATETIME2 NULL;
    IF COL_LENGTH('Deliveries', 'CreatedAt') IS NULL ALTER TABLE Deliveries ADD CreatedAt DATETIME2 DEFAULT GETDATE();
    IF COL_LENGTH('Deliveries', 'UpdatedAt') IS NULL ALTER TABLE Deliveries ADD UpdatedAt DATETIME2 DEFAULT GETDATE();
END
GO

IF OBJECT_ID('Delivery_Events', 'U') IS NULL
BEGIN
    CREATE TABLE Delivery_Events (
        EventID INT PRIMARY KEY IDENTITY(1,1),
        DeliveryID INT NOT NULL,
        Status NVARCHAR(30) NOT NULL,
        Note NVARCHAR(300) NULL,
        CreatedBy INT NULL,
        CreatedAt DATETIME2 DEFAULT GETDATE()
    );
END
ELSE
BEGIN
    IF COL_LENGTH('Delivery_Events', 'event_id') IS NOT NULL AND COL_LENGTH('Delivery_Events', 'EventID') IS NULL
        EXEC sp_rename 'Delivery_Events.event_id', 'EventID', 'COLUMN';
    IF COL_LENGTH('Delivery_Events', 'delivery_id') IS NOT NULL AND COL_LENGTH('Delivery_Events', 'DeliveryID') IS NULL
        EXEC sp_rename 'Delivery_Events.delivery_id', 'DeliveryID', 'COLUMN';
    IF COL_LENGTH('Delivery_Events', 'status') IS NOT NULL AND COL_LENGTH('Delivery_Events', 'Status') IS NULL
        EXEC sp_rename 'Delivery_Events.status', 'Status', 'COLUMN';
    IF COL_LENGTH('Delivery_Events', 'note') IS NOT NULL AND COL_LENGTH('Delivery_Events', 'Note') IS NULL
        EXEC sp_rename 'Delivery_Events.note', 'Note', 'COLUMN';
    IF COL_LENGTH('Delivery_Events', 'created_by') IS NOT NULL AND COL_LENGTH('Delivery_Events', 'CreatedBy') IS NULL
        EXEC sp_rename 'Delivery_Events.created_by', 'CreatedBy', 'COLUMN';
    IF COL_LENGTH('Delivery_Events', 'created_at') IS NOT NULL AND COL_LENGTH('Delivery_Events', 'CreatedAt') IS NULL
        EXEC sp_rename 'Delivery_Events.created_at', 'CreatedAt', 'COLUMN';
END
GO

-- ============================================================================
-- 10. AUCTIONS & BIDS
-- ============================================================================
IF OBJECT_ID('Auctions', 'U') IS NULL
BEGIN
    CREATE TABLE Auctions (
        AuctionID INT PRIMARY KEY IDENTITY(1,1),
        ProductID INT NOT NULL,
        SellerID INT NOT NULL,
        StartingPrice DECIMAL(12,2) NOT NULL,
        ReservePrice DECIMAL(12,2) NULL,
        CurrentBid DECIMAL(12,2) NULL,
        MinimumBidIncrement DECIMAL(12,2) DEFAULT 50.00,
        Currency NVARCHAR(5) DEFAULT 'ETB',
        StartTime DATETIME2 NOT NULL,
        EndTime DATETIME2 NOT NULL,
        AuctionStatus NVARCHAR(20) DEFAULT 'Scheduled',
        WinnerUserID INT NULL,
        WinningBid DECIMAL(12,2) NULL,
        TotalBids INT DEFAULT 0,
        BuyNowPrice DECIMAL(12,2) NULL,
        IsReserveMet BIT DEFAULT 0,
        CreatedAt DATETIME2 DEFAULT GETDATE(),
        UpdatedAt DATETIME2 DEFAULT GETDATE(),
        ClosedAt DATETIME2 NULL
    );
END
GO

IF OBJECT_ID('Bids', 'U') IS NULL
BEGIN
    CREATE TABLE Bids (
        BidID INT PRIMARY KEY IDENTITY(1,1),
        AuctionID INT NOT NULL,
        UserID INT NOT NULL,
        BidAmount DECIMAL(12,2) NOT NULL,
        BidStatus NVARCHAR(20) DEFAULT 'Active',
        CreatedAt DATETIME2 DEFAULT GETDATE()
    );
END
GO

-- ============================================================================
-- 11. MESSAGES & NOTIFICATIONS
-- ============================================================================
IF OBJECT_ID('Messages', 'U') IS NULL
BEGIN
    CREATE TABLE Messages (
        MessageID INT PRIMARY KEY IDENTITY(1,1),
        SenderID INT NOT NULL,
        ReceiverID INT NOT NULL,
        ProductID INT NULL,
        Subject NVARCHAR(255) NULL,
        MessageText NVARCHAR(MAX) NOT NULL,
        IsRead BIT NOT NULL DEFAULT 0,
        ReadAt DATETIME2 NULL,
        ParentMessageID INT NULL,
        IsDeleted BIT NOT NULL DEFAULT 0,
        CreatedAt DATETIME2 DEFAULT GETDATE()
    );
END
ELSE
BEGIN
    IF COL_LENGTH('Messages', 'MessageBody') IS NOT NULL AND COL_LENGTH('Messages', 'MessageText') IS NULL
        EXEC sp_rename 'Messages.MessageBody', 'MessageText', 'COLUMN';
END
GO

IF OBJECT_ID('Notifications', 'U') IS NULL
BEGIN
    CREATE TABLE Notifications (
        NotificationID INT PRIMARY KEY IDENTITY(1,1),
        UserID INT NOT NULL,
        NotificationType NVARCHAR(50) NOT NULL,
        Title NVARCHAR(255) NOT NULL,
        TitleOromoo NVARCHAR(255) NULL,
        Message NVARCHAR(MAX) NOT NULL,
        MessageOromoo NVARCHAR(MAX) NULL,
        IsRead BIT NOT NULL DEFAULT 0,
        ReadAt DATETIME2 NULL,
        RelatedEntityType NVARCHAR(50) NULL,
        RelatedEntityID INT NULL,
        Priority NVARCHAR(20) DEFAULT 'Normal',
        CreatedAt DATETIME2 DEFAULT GETDATE()
    );
END
ELSE
BEGIN
    IF COL_LENGTH('Notifications', 'notification_id') IS NOT NULL AND COL_LENGTH('Notifications', 'NotificationID') IS NULL
        EXEC sp_rename 'Notifications.notification_id', 'NotificationID', 'COLUMN';
    IF COL_LENGTH('Notifications', 'user_id') IS NOT NULL AND COL_LENGTH('Notifications', 'UserID') IS NULL
        EXEC sp_rename 'Notifications.user_id', 'UserID', 'COLUMN';
    IF COL_LENGTH('Notifications', 'type') IS NOT NULL AND COL_LENGTH('Notifications', 'NotificationType') IS NULL
        EXEC sp_rename 'Notifications.type', 'NotificationType', 'COLUMN';
    IF COL_LENGTH('Notifications', 'title') IS NOT NULL AND COL_LENGTH('Notifications', 'Title') IS NULL
        EXEC sp_rename 'Notifications.title', 'Title', 'COLUMN';
    IF COL_LENGTH('Notifications', 'message') IS NOT NULL AND COL_LENGTH('Notifications', 'Message') IS NULL
        EXEC sp_rename 'Notifications.message', 'Message', 'COLUMN';
    IF COL_LENGTH('Notifications', 'is_read') IS NOT NULL AND COL_LENGTH('Notifications', 'IsRead') IS NULL
        EXEC sp_rename 'Notifications.is_read', 'IsRead', 'COLUMN';
    IF COL_LENGTH('Notifications', 'related_type') IS NOT NULL AND COL_LENGTH('Notifications', 'RelatedEntityType') IS NULL
        EXEC sp_rename 'Notifications.related_type', 'RelatedEntityType', 'COLUMN';
    IF COL_LENGTH('Notifications', 'related_id') IS NOT NULL AND COL_LENGTH('Notifications', 'RelatedEntityID') IS NULL
        EXEC sp_rename 'Notifications.related_id', 'RelatedEntityID', 'COLUMN';
    IF COL_LENGTH('Notifications', 'created_at') IS NOT NULL AND COL_LENGTH('Notifications', 'CreatedAt') IS NULL
        EXEC sp_rename 'Notifications.created_at', 'CreatedAt', 'COLUMN';
    IF COL_LENGTH('Notifications', 'TitleOromoo') IS NULL ALTER TABLE Notifications ADD TitleOromoo NVARCHAR(255) NULL;
    IF COL_LENGTH('Notifications', 'MessageOromoo') IS NULL ALTER TABLE Notifications ADD MessageOromoo NVARCHAR(MAX) NULL;
    IF COL_LENGTH('Notifications', 'ReadAt') IS NULL ALTER TABLE Notifications ADD ReadAt DATETIME2 NULL;
    IF COL_LENGTH('Notifications', 'Priority') IS NULL ALTER TABLE Notifications ADD Priority NVARCHAR(20) DEFAULT 'Normal';
END
GO

-- ============================================================================
-- 12. REVIEWS, REPORTS & ADMIN_LOGS
-- ============================================================================
IF OBJECT_ID('Reviews', 'U') IS NULL
BEGIN
    CREATE TABLE Reviews (
        ReviewID INT PRIMARY KEY IDENTITY(1,1),
        ProductID INT NOT NULL,
        OrderID INT NOT NULL,
        UserID INT NOT NULL,
        SellerID INT NOT NULL,
        ProductRating INT NOT NULL CHECK (ProductRating BETWEEN 1 AND 5),
        SellerRating INT NOT NULL DEFAULT 5 CHECK (SellerRating BETWEEN 1 AND 5),
        ReviewTitle NVARCHAR(255) NULL,
        ReviewText NVARCHAR(MAX) NULL,
        IsVerifiedPurchase BIT DEFAULT 1,
        IsApproved BIT DEFAULT 1,
        HelpfulCount INT DEFAULT 0,
        CreatedAt DATETIME2 DEFAULT GETDATE()
    );
END
ELSE
BEGIN
    IF COL_LENGTH('Reviews', 'BuyerID') IS NOT NULL AND COL_LENGTH('Reviews', 'UserID') IS NULL
        EXEC sp_rename 'Reviews.BuyerID', 'UserID', 'COLUMN';
    IF COL_LENGTH('Reviews', 'SellerID') IS NULL ALTER TABLE Reviews ADD SellerID INT NOT NULL DEFAULT 1;
    IF COL_LENGTH('Reviews', 'SellerRating') IS NULL ALTER TABLE Reviews ADD SellerRating INT NOT NULL DEFAULT 5;
    IF COL_LENGTH('Reviews', 'ReviewTitle') IS NULL ALTER TABLE Reviews ADD ReviewTitle NVARCHAR(255) NULL;
    IF COL_LENGTH('Reviews', 'IsApproved') IS NULL ALTER TABLE Reviews ADD IsApproved BIT DEFAULT 1;
END
GO

IF OBJECT_ID('Reports', 'U') IS NULL
BEGIN
    CREATE TABLE Reports (
        ReportID INT PRIMARY KEY IDENTITY(1,1),
        ReporterID INT NOT NULL,
        ReportedUserID INT NULL,
        ProductID INT NULL,
        AuctionID INT NULL,
        ReportType NVARCHAR(50) NOT NULL,
        ReportReason NVARCHAR(MAX) NOT NULL,
        ReportStatus NVARCHAR(20) DEFAULT 'Pending',
        AdminNotes NVARCHAR(MAX) NULL,
        ResolvedBy INT NULL,
        ResolvedAt DATETIME2 NULL,
        CreatedAt DATETIME2 DEFAULT GETDATE()
    );
END
ELSE
BEGIN
    IF COL_LENGTH('Reports', 'AuctionID') IS NULL ALTER TABLE Reports ADD AuctionID INT NULL;
END
GO

IF OBJECT_ID('Admin_Logs', 'U') IS NULL
BEGIN
    CREATE TABLE Admin_Logs (
        LogID INT PRIMARY KEY IDENTITY(1,1),
        AdminID INT NOT NULL,
        ActionType NVARCHAR(50) NOT NULL,
        EntityType NVARCHAR(50) NULL,
        EntityID INT NULL,
        Description NVARCHAR(MAX) NULL,
        CreatedAt DATETIME2 DEFAULT GETDATE()
    );
END
GO

-- ============================================================================
-- 13. CLEANUP ANY LEGACY CONSTRAINTS ON RENAMED STATUS / RATING COLUMNS
-- ============================================================================
DECLARE @dropSql NVARCHAR(MAX) = N'';

SELECT @dropSql = @dropSql + N'ALTER TABLE ' + QUOTENAME(OBJECT_SCHEMA_NAME(cc.parent_object_id)) + N'.' + QUOTENAME(OBJECT_NAME(cc.parent_object_id))
    + N' DROP CONSTRAINT ' + QUOTENAME(cc.name) + N'; '
FROM sys.check_constraints cc
WHERE OBJECT_NAME(cc.parent_object_id) IN ('Orders', 'Payments', 'Deliveries', 'Reviews')
  AND (
      cc.definition LIKE '%status%'
      OR cc.definition LIKE '%Rating%'
  );

SELECT @dropSql = @dropSql + N'ALTER TABLE ' + QUOTENAME(OBJECT_SCHEMA_NAME(dc.parent_object_id)) + N'.' + QUOTENAME(OBJECT_NAME(dc.parent_object_id))
    + N' DROP CONSTRAINT ' + QUOTENAME(dc.name) + N'; '
FROM sys.default_constraints dc
INNER JOIN sys.columns col ON col.object_id = dc.parent_object_id AND col.column_id = dc.parent_column_id
WHERE OBJECT_NAME(dc.parent_object_id) IN ('Orders', 'Payments', 'Deliveries', 'Reviews')
  AND col.name IN ('status', 'payment_status', 'Rating');

IF @dropSql <> N'' EXEC sp_executesql @dropSql;
GO

-- Migrate and drop/rename legacy columns if they still exist
IF COL_LENGTH('Orders', 'status') IS NOT NULL
BEGIN
    IF COL_LENGTH('Orders', 'OrderStatus') IS NULL
        EXEC sp_rename 'Orders.status', 'OrderStatus', 'COLUMN';
    ELSE
    BEGIN
        EXEC sp_executesql N'
            UPDATE Orders
            SET OrderStatus = CASE LOWER(status)
                WHEN ''pending'' THEN ''Pending''
                WHEN ''preparing'' THEN ''Preparing''
                WHEN ''shipped'' THEN ''Shipped''
                WHEN ''delivered'' THEN ''Delivered''
                WHEN ''cancelled'' THEN ''Cancelled''
                ELSE ISNULL(OrderStatus, ''Pending'')
            END
            WHERE status IS NOT NULL;
            ALTER TABLE Orders DROP COLUMN status;
        ';
    END
END
GO

IF COL_LENGTH('Orders', 'payment_status') IS NOT NULL
BEGIN
    IF COL_LENGTH('Orders', 'PaymentStatus') IS NULL
        EXEC sp_rename 'Orders.payment_status', 'PaymentStatus', 'COLUMN';
    ELSE
    BEGIN
        EXEC sp_executesql N'
            UPDATE Orders
            SET PaymentStatus = CASE LOWER(payment_status)
                WHEN ''paid'' THEN ''Paid''
                WHEN ''failed'' THEN ''Failed''
                WHEN ''refunded'' THEN ''Refunded''
                ELSE ''Pending''
            END
            WHERE payment_status IS NOT NULL;
            ALTER TABLE Orders DROP COLUMN payment_status;
        ';
    END
END
GO

IF COL_LENGTH('Payments', 'status') IS NOT NULL
BEGIN
    DECLARE @dropPayIdx NVARCHAR(MAX) = N'';
    SELECT @dropPayIdx = @dropPayIdx + N'DROP INDEX ' + QUOTENAME(i.name) + N' ON ' + QUOTENAME(OBJECT_SCHEMA_NAME(i.object_id)) + N'.' + QUOTENAME(OBJECT_NAME(i.object_id)) + N'; '
    FROM sys.indexes i
    WHERE i.object_id = OBJECT_ID('Payments')
      AND i.is_primary_key = 0
      AND (
          i.name = 'UX_Payments_OneSuccess'
          OR i.filter_definition LIKE '%status%'
          OR EXISTS (
              SELECT 1 FROM sys.index_columns ic
              INNER JOIN sys.columns c ON c.object_id = ic.object_id AND c.column_id = ic.column_id
              WHERE ic.object_id = i.object_id AND ic.index_id = i.index_id AND c.name = 'status'
          )
      );
    IF @dropPayIdx <> N'' EXEC sp_executesql @dropPayIdx;

    IF COL_LENGTH('Payments', 'PaymentStatus') IS NULL
        EXEC sp_rename 'Payments.status', 'PaymentStatus', 'COLUMN';
    ELSE
    BEGIN
        EXEC sp_executesql N'
            UPDATE Payments
            SET PaymentStatus = CASE LOWER(status)
                WHEN ''success'' THEN ''Completed''
                WHEN ''completed'' THEN ''Completed''
                WHEN ''failed'' THEN ''Failed''
                WHEN ''refunded'' THEN ''Refunded''
                ELSE ''Pending''
            END
            WHERE status IS NOT NULL;
            ALTER TABLE Payments DROP COLUMN status;
        ';
    END
END
GO

IF OBJECT_ID('Payments', 'U') IS NOT NULL
   AND COL_LENGTH('Payments', 'PaymentStatus') IS NOT NULL
   AND NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id = OBJECT_ID('Payments') AND name = 'UX_Payments_OneCompleted')
BEGIN
    CREATE UNIQUE INDEX UX_Payments_OneCompleted ON Payments(OrderID) WHERE PaymentStatus = 'Completed';
END
GO

IF COL_LENGTH('Deliveries', 'status') IS NOT NULL
BEGIN
    IF COL_LENGTH('Deliveries', 'DeliveryStatus') IS NULL
        EXEC sp_rename 'Deliveries.status', 'DeliveryStatus', 'COLUMN';
    ELSE
    BEGIN
        EXEC sp_executesql N'
            UPDATE Deliveries
            SET DeliveryStatus = CASE LOWER(status)
                WHEN ''assigned'' THEN ''Assigned''
                WHEN ''picked_up'' THEN ''PickedUp''
                WHEN ''in_transit'' THEN ''InTransit''
                WHEN ''delivered'' THEN ''Delivered''
                WHEN ''failed'' THEN ''Failed''
                ELSE ISNULL(DeliveryStatus, ''Assigned'')
            END
            WHERE status IS NOT NULL;
            ALTER TABLE Deliveries DROP COLUMN status;
        ';
    END
END
GO

IF COL_LENGTH('Reviews', 'Rating') IS NOT NULL AND COL_LENGTH('Reviews', 'ProductRating') IS NULL
BEGIN
    EXEC sp_rename 'Reviews.Rating', 'ProductRating', 'COLUMN';
END
GO

IF COL_LENGTH('Reviews', 'ProductRating') IS NOT NULL
   AND NOT EXISTS (
       SELECT 1 FROM sys.check_constraints
       WHERE parent_object_id = OBJECT_ID('Reviews') AND definition LIKE '%ProductRating%'
   )
BEGIN
    ALTER TABLE Reviews ADD CONSTRAINT CK_Reviews_ProductRating CHECK (ProductRating BETWEEN 1 AND 5);
END
GO

PRINT '============================================================';
PRINT '✅ BIDORA SRS Database Setup & Alignment Complete!';
PRINT '============================================================';
GO