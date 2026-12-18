-- =============================================
-- SIMPLE DATABASE FIX - ALL IN ONE
-- This handles all cases and fixes everything
-- =============================================

USE BIDORA;
GO

PRINT '╔════════════════════════════════════════════════════════╗';
PRINT '║     BIDORA SIMPLE FIX - ALL IN ONE                     ║';
PRINT '╚════════════════════════════════════════════════════════╝';
PRINT '';

-- =============================================
-- 1. DROP ALL FOREIGN KEYS
-- =============================================
PRINT '1. Removing all foreign key constraints...';

DECLARE @sql NVARCHAR(MAX) = N'';

-- Drop all FKs
SELECT @sql += 'ALTER TABLE ' + QUOTENAME(OBJECT_SCHEMA_NAME(parent_object_id)) + '.' 
    + QUOTENAME(OBJECT_NAME(parent_object_id)) + ' DROP CONSTRAINT ' + QUOTENAME(name) + ';'
FROM sys.foreign_keys;

IF @sql <> N''
    EXEC sp_executesql @sql;

PRINT '   ✓ Foreign keys removed';
PRINT '';

-- =============================================
-- 2. DROP AND RECREATE ROLES TABLE
-- =============================================
PRINT '2. Creating Roles table...';

IF OBJECT_ID('Roles', 'U') IS NOT NULL
    DROP TABLE Roles;

CREATE TABLE Roles (
    RoleID INT PRIMARY KEY,
    RoleName NVARCHAR(50) NOT NULL,
    RoleNameOromoo NVARCHAR(50) NULL,
    Description NVARCHAR(MAX) NULL
);

INSERT INTO Roles (RoleID, RoleName, RoleNameOromoo, Description) VALUES
(1, 'buyer', 'Bitaa', 'Standard buyer'),
(2, 'seller', 'Gurgurtaa', 'Can sell products'),
(3, 'admin', 'Bulchaa', 'Full access'),
(4, 'moderator', 'To''ataa', 'Moderator');

PRINT '   ✓ Roles table created with 4 roles';
PRINT '';

-- =============================================
-- 3. DROP AND RECREATE CATEGORIES TABLE
-- =============================================
PRINT '3. Creating Categories table...';

IF OBJECT_ID('Categories', 'U') IS NOT NULL
    DROP TABLE Categories;

CREATE TABLE Categories (
    CategoryID INT PRIMARY KEY,
    CategoryName NVARCHAR(100) NOT NULL,
    CategoryNameOromoo NVARCHAR(100) NULL,
    Description NVARCHAR(MAX) NULL,
    IsActive BIT DEFAULT 1
);

INSERT INTO Categories (CategoryID, CategoryName, CategoryNameOromoo, IsActive) VALUES
(1, 'Electronics', 'Elektirooniksii', 1),
(2, 'Clothing', 'Uffata', 1),
(3, 'Books', 'Kitaabota', 1),
(4, 'Home & Garden', 'Mana fi Iddoo Biqiltuu', 1),
(5, 'Sports', 'Ispoortii', 1);

PRINT '   ✓ Categories table created with 5 categories';
PRINT '';

-- =============================================
-- 4. DROP AND RECREATE USERS TABLE
-- =============================================
PRINT '4. Creating Users table...';

IF OBJECT_ID('Users', 'U') IS NOT NULL
    DROP TABLE Users;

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
    UpdatedAt DATETIME2 DEFAULT GETDATE()
);

-- Add test users
INSERT INTO Users (FullName, Email, PhoneNumber, PasswordHash, RoleID, IsActive, IsVerified) VALUES
('Test Seller', 'seller@bidora.com', '0911111111', '$2a$10$TESTHASH', 2, 1, 1),
('Test Buyer', 'buyer@bidora.com', '0922222222', '$2a$10$TESTHASH', 1, 1, 1),
('Admin User', 'admin@bidora.com', '0933333333', '$2a$10$TESTHASH', 3, 1, 1);

PRINT '   ✓ Users table created with 3 test users';
PRINT '';

-- =============================================
-- 5. DROP AND RECREATE PRODUCTS TABLE
-- =============================================
PRINT '5. Creating Products table...';

IF OBJECT_ID('Products', 'U') IS NOT NULL
    DROP TABLE Products;

CREATE TABLE Products (
    ProductID INT PRIMARY KEY IDENTITY(1,1),
    ProductName NVARCHAR(255) NOT NULL,
    Description NVARCHAR(MAX) NULL,
    Price DECIMAL(10,2) NOT NULL,
    StockQuantity INT NOT NULL DEFAULT 0,
    CategoryID INT NULL,
    SellerID INT NOT NULL,
    Condition NVARCHAR(50) DEFAULT 'New',
    ImageURL NVARCHAR(500) NULL,
    OriginalLanguage NVARCHAR(5) DEFAULT 'en',
    Rating DECIMAL(3,2) DEFAULT 0.0,
    ReviewCount INT DEFAULT 0,
    SoldCount INT DEFAULT 0,
    IsActive BIT NOT NULL DEFAULT 1,
    CreatedAt DATETIME2 DEFAULT GETDATE(),
    UpdatedAt DATETIME2 DEFAULT GETDATE()
);

PRINT '   ✓ Products table created';
PRINT '';

-- =============================================
-- 6. ADD SAMPLE PRODUCTS
-- =============================================
PRINT '6. Adding 15 sample products...';

INSERT INTO Products (ProductName, Description, Price, StockQuantity, CategoryID, SellerID, Condition, IsActive, Rating, ReviewCount, SoldCount, ImageURL) VALUES
-- Electronics
('Samsung Galaxy S23', 'Latest flagship smartphone with 256GB storage and advanced camera', 42000.00, 15, 1, 1, 'New', 1, 4.8, 127, 89, '/uploads/galaxy-s23.jpg'),
('Dell XPS 15 Laptop', 'Premium laptop with Intel i7, 16GB RAM, 512GB SSD', 85000.00, 8, 1, 1, 'New', 1, 4.9, 83, 45, '/uploads/dell-xps15.jpg'),
('Sony WH-1000XM5', 'Industry-leading noise cancelling headphones', 18000.00, 25, 1, 1, 'New', 1, 4.9, 256, 178, '/uploads/sony-headphones.jpg'),
('Apple iPad Air', '10.9-inch tablet with A14 chip and 64GB storage', 35000.00, 12, 1, 1, 'New', 1, 4.7, 94, 67, '/uploads/ipad-air.jpg'),
('Canon EOS R50', 'Mirrorless camera with 24.2MP sensor and 4K video', 65000.00, 5, 1, 1, 'New', 1, 4.8, 42, 23, '/uploads/canon-r50.jpg'),

-- Clothing
('Nike Air Max', 'Comfortable running shoes with Air Max cushioning', 8500.00, 40, 2, 1, 'New', 1, 4.6, 189, 234, '/uploads/nike-airmax.jpg'),
('Levis 501 Jeans', 'Classic straight fit jeans in premium denim', 4200.00, 60, 2, 1, 'New', 1, 4.7, 312, 445, '/uploads/levis-501.jpg'),
('Adidas Training Jacket', 'Lightweight sports jacket for workouts', 3500.00, 35, 2, 1, 'New', 1, 4.5, 156, 198, '/uploads/adidas-jacket.jpg'),

-- Books
('The Psychology of Money', 'Bestseller about wealth and happiness by Morgan Housel', 850.00, 50, 3, 1, 'New', 1, 4.9, 2341, 1876, '/uploads/psychology-money.jpg'),
('Atomic Habits', 'Transform your life with tiny changes by James Clear', 920.00, 45, 3, 1, 'New', 1, 4.9, 3127, 2543, '/uploads/atomic-habits.jpg'),
('Sapiens', 'A brief history of humankind by Yuval Noah Harari', 1100.00, 30, 3, 1, 'New', 1, 4.8, 4523, 3892, '/uploads/sapiens.jpg'),

-- Home & Garden
('Philips Air Fryer', 'Large capacity air fryer with rapid air technology', 12500.00, 18, 4, 1, 'New', 1, 4.7, 523, 387, '/uploads/airfryer.jpg'),
('Dyson V11 Vacuum', 'Powerful cordless vacuum cleaner', 32000.00, 10, 4, 1, 'New', 1, 4.8, 234, 156, '/uploads/dyson-v11.jpg'),

-- Sports
('Premium Yoga Mat', 'Extra thick non-slip yoga mat with carrying strap', 1500.00, 75, 5, 1, 'New', 1, 4.6, 678, 892, '/uploads/yoga-mat.jpg'),
('Dumbbell Set 20kg', 'Adjustable dumbbells with storage case', 5500.00, 20, 5, 1, 'New', 1, 4.7, 234, 189, '/uploads/dumbbells.jpg');

PRINT '   ✓ Added 15 products';
PRINT '';

-- =============================================
-- 7. ADD FOREIGN KEYS
-- =============================================
PRINT '7. Adding foreign key constraints...';

ALTER TABLE Users ADD CONSTRAINT FK_Users_RoleID 
    FOREIGN KEY (RoleID) REFERENCES Roles(RoleID);

ALTER TABLE Products ADD CONSTRAINT FK_Products_CategoryID 
    FOREIGN KEY (CategoryID) REFERENCES Categories(CategoryID) ON DELETE SET NULL;

ALTER TABLE Products ADD CONSTRAINT FK_Products_SellerID 
    FOREIGN KEY (SellerID) REFERENCES Users(UserID);

PRINT '   ✓ Foreign keys added';
PRINT '';

-- =============================================
-- 8. CREATE INDEXES
-- =============================================
PRINT '8. Creating indexes...';

CREATE INDEX IX_Products_CategoryID ON Products(CategoryID);
CREATE INDEX IX_Products_SellerID ON Products(SellerID);
CREATE INDEX IX_Products_IsActive ON Products(IsActive);
CREATE INDEX IX_Users_Email ON Users(Email);
CREATE INDEX IX_Users_RoleID ON Users(RoleID);

PRINT '   ✓ Indexes created';
PRINT '';

-- =============================================
-- VERIFICATION
-- =============================================
PRINT '╔════════════════════════════════════════════════════════╗';
PRINT '║              VERIFICATION                              ║';
PRINT '╚════════════════════════════════════════════════════════╝';
PRINT '';

DECLARE @roles INT, @cats INT, @users INT, @prods INT;
SELECT @roles = COUNT(*) FROM Roles;
SELECT @cats = COUNT(*) FROM Categories;
SELECT @users = COUNT(*) FROM Users;
SELECT @prods = COUNT(*) FROM Products WHERE IsActive = 1;

PRINT 'Database Contents:';
PRINT '  Roles: ' + CAST(@roles AS NVARCHAR);
PRINT '  Categories: ' + CAST(@cats AS NVARCHAR);
PRINT '  Users: ' + CAST(@users AS NVARCHAR);
PRINT '  Active Products: ' + CAST(@prods AS NVARCHAR);
PRINT '';

PRINT 'Sample Products:';
SELECT TOP 5 ProductID, ProductName, Price, StockQuantity 
FROM Products 
ORDER BY ProductID;

PRINT '';
PRINT '╔════════════════════════════════════════════════════════╗';
PRINT '║            ✅✅✅ ALL DONE! ✅✅✅                     ║';
PRINT '╚════════════════════════════════════════════════════════╝';
PRINT '';
PRINT 'Next Steps:';
PRINT '  1. Restart backend: cd backend && npm run dev';
PRINT '  2. Open: http://localhost:3000/products';
PRINT '  3. You should see 15 products!';
PRINT '';
GO
