-- =============================================
-- STEP 2: Add Sample Data
-- Add test users, categories, and products
-- Run AFTER STEP1_FIX_ALL_TABLES.sql
-- =============================================

USE BIDORA;
GO

PRINT '';
PRINT '╔════════════════════════════════════════════════════════╗';
PRINT '║     BIDORA DATABASE FIX - STEP 2                       ║';
PRINT '║     Adding Sample Data                                 ║';
PRINT '╚════════════════════════════════════════════════════════╝';
PRINT '';

-- =============================================
-- Add Test Users
-- =============================================
PRINT 'Adding test users...';

-- Check if test users exist
IF NOT EXISTS (SELECT * FROM Users WHERE Email = 'seller@bidora.com')
BEGIN
    INSERT INTO Users (FullName, Email, PhoneNumber, PasswordHash, RoleID, IsActive, IsVerified)
    VALUES 
        ('Test Seller', 'seller@bidora.com', '0911234567', '$2a$10$TESTHASHDONTUSEINPRODUCTION', 2, 1, 1),
        ('Test Buyer', 'buyer@bidora.com', '0911234568', '$2a$10$TESTHASHDONTUSEINPRODUCTION', 1, 1, 1),
        ('Admin User', 'admin@bidora.com', '0911234569', '$2a$10$TESTHASHDONTUSEINPRODUCTION', 3, 1, 1);
    
    PRINT '  ✓ Added 3 test users';
    PRINT '    - seller@bidora.com (Seller)';
    PRINT '    - buyer@bidora.com (Buyer)';
    PRINT '    - admin@bidora.com (Admin)';
END
ELSE
BEGIN
    PRINT '  ✓ Test users already exist';
END

PRINT '';

-- =============================================
-- Add Products
-- =============================================
PRINT 'Adding sample products...';

-- Get seller ID
DECLARE @SellerID INT;
SELECT TOP 1 @SellerID = UserID FROM Users WHERE RoleID = 2 OR Email = 'seller@bidora.com';

IF @SellerID IS NULL
BEGIN
    SELECT TOP 1 @SellerID = UserID FROM Users;
END

-- Clear old test products
DELETE FROM Products WHERE ProductName LIKE 'Sample Product%' OR ProductName LIKE 'Test Product%';

-- Add 15 diverse products
INSERT INTO Products (ProductName, Description, Price, StockQuantity, CategoryID, SellerID, Condition, IsActive, Rating, ReviewCount, SoldCount, ImageURL)
VALUES 
-- Electronics (CategoryID = 1)
('Samsung Galaxy S23', 'Latest flagship smartphone with 256GB storage, 5G capability, and stunning camera system. Perfect for photography enthusiasts.', 42000.00, 15, 1, @SellerID, 'New', 1, 4.8, 127, 89, '/uploads/phone-galaxy.jpg'),
('Dell XPS 15 Laptop', 'Premium laptop with Intel i7, 16GB RAM, 512GB SSD. Ideal for professionals and content creators.', 85000.00, 8, 1, @SellerID, 'New', 1, 4.9, 83, 45, '/uploads/laptop-dell.jpg'),
('Sony WH-1000XM5 Headphones', 'Industry-leading noise cancelling wireless headphones with exceptional sound quality and 30-hour battery life.', 18000.00, 25, 1, @SellerID, 'New', 1, 4.9, 256, 178, '/uploads/headphones-sony.jpg'),
('Apple iPad Air', '10.9-inch Retina display, A14 Bionic chip, 64GB storage. Perfect for work and entertainment.', 35000.00, 12, 1, @SellerID, 'New', 1, 4.7, 94, 67, '/uploads/ipad-air.jpg'),
('Canon EOS R50 Camera', 'Mirrorless camera with 24.2MP sensor, 4K video, perfect for beginners and enthusiasts.', 65000.00, 5, 1, @SellerID, 'New', 1, 4.8, 42, 23, '/uploads/camera-canon.jpg'),

-- Clothing (CategoryID = 2)
('Nike Air Max Sneakers', 'Comfortable and stylish running shoes with Air Max cushioning technology. Available in multiple colors.', 8500.00, 40, 2, @SellerID, 'New', 1, 4.6, 189, 234, '/uploads/shoes-nike.jpg'),
('Levi''s 501 Jeans', 'Classic straight fit jeans made from premium denim. Timeless style that never goes out of fashion.', 4200.00, 60, 2, @SellerID, 'New', 1, 4.7, 312, 445, '/uploads/jeans-levis.jpg'),
('Adidas Training Jacket', 'Lightweight and breathable training jacket perfect for workouts and outdoor activities.', 3500.00, 35, 2, @SellerID, 'New', 1, 4.5, 156, 198, '/uploads/jacket-adidas.jpg'),

-- Books (CategoryID = 3)
('The Psychology of Money', 'Bestselling book about wealth, greed, and happiness by Morgan Housel. Life-changing financial wisdom.', 850.00, 50, 3, @SellerID, 'New', 1, 4.9, 2341, 1876, '/uploads/book-psychology-money.jpg'),
('Atomic Habits', 'Transform your life with tiny changes that deliver remarkable results. By James Clear.', 920.00, 45, 3, @SellerID, 'New', 1, 4.9, 3127, 2543, '/uploads/book-atomic-habits.jpg'),
('Sapiens', 'A brief history of humankind by Yuval Noah Harari. International bestseller that challenges everything you thought you knew.', 1100.00, 30, 3, @SellerID, 'New', 1, 4.8, 4523, 3892, '/uploads/book-sapiens.jpg'),

-- Home & Garden (CategoryID = 4)
('Philips Air Fryer XXL', 'Large capacity air fryer with rapid air technology. Cook healthy meals for the whole family.', 12500.00, 18, 4, @SellerID, 'New', 1, 4.7, 523, 387, '/uploads/airfryer-philips.jpg'),
('Dyson V11 Vacuum Cleaner', 'Powerful cordless vacuum with intelligent suction adjustment. Makes cleaning effortless.', 32000.00, 10, 4, @SellerID, 'New', 1, 4.8, 234, 156, '/uploads/vacuum-dyson.jpg'),

-- Sports (CategoryID = 5)
('Yoga Mat Premium', 'Extra thick non-slip yoga mat with carrying strap. Perfect for yoga, pilates, and fitness.', 1500.00, 75, 5, @SellerID, 'New', 1, 4.6, 678, 892, '/uploads/yoga-mat.jpg'),
('Dumbbell Set 20kg', 'Adjustable dumbbell set with storage case. Ideal for home gym and strength training.', 5500.00, 20, 5, @SellerID, 'New', 1, 4.7, 234, 189, '/uploads/dumbbells.jpg');

PRINT '  ✓ Added 15 sample products across all categories';
PRINT '';

-- =============================================
-- Verification
-- =============================================
PRINT '╔════════════════════════════════════════════════════════╗';
PRINT '║              VERIFICATION                              ║';
PRINT '╚════════════════════════════════════════════════════════╝';
PRINT '';

-- Show counts
DECLARE @totalProducts INT, @activeProducts INT;
SELECT @totalProducts = COUNT(*) FROM Products;
SELECT @activeProducts = COUNT(*) FROM Products WHERE IsActive = 1;

PRINT 'Database Contents:';
PRINT '  Total Products: ' + CAST(@totalProducts AS NVARCHAR);
PRINT '  Active Products: ' + CAST(@activeProducts AS NVARCHAR);
PRINT '  Categories: ' + CAST((SELECT COUNT(*) FROM Categories) AS NVARCHAR);
PRINT '  Users: ' + CAST((SELECT COUNT(*) FROM Users) AS NVARCHAR);
PRINT '';

-- Show sample products
PRINT 'Sample Products:';
SELECT TOP 5 
    '  [' + CAST(ProductID AS NVARCHAR) + '] ' + ProductName + ' - ' + CAST(Price AS NVARCHAR) + ' Birr'
FROM Products
WHERE IsActive = 1
ORDER BY ProductID;

PRINT '';
PRINT '╔════════════════════════════════════════════════════════╗';
PRINT '║            ✅ STEP 2 COMPLETE!                        ║';
PRINT '╚════════════════════════════════════════════════════════╝';
PRINT '';
PRINT 'Database is ready!';
PRINT 'Next: Restart backend server';
PRINT '';
GO
