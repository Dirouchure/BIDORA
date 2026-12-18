-- =============================================
-- Add Test Products to Database
-- =============================================

USE BIDORA;
GO

PRINT 'Adding test products...';
PRINT '';

-- First, make sure we have a test user to be the seller
IF NOT EXISTS (SELECT * FROM Users WHERE UserID = 1)
BEGIN
    PRINT 'Creating test seller user...';
    SET IDENTITY_INSERT Users ON;
    INSERT INTO Users (UserID, FullName, Email, PhoneNumber, PasswordHash, RoleID, IsActive, IsVerified, CreatedAt)
    VALUES (1, 'Test Seller', 'seller@bidora.com', '0911223344', 'test_hash', 2, 1, 1, GETDATE());
    SET IDENTITY_INSERT Users OFF;
    PRINT '✓ Test seller created';
END
ELSE
BEGIN
    PRINT '✓ Seller user exists';
END
GO

-- Make sure we have a test category
IF NOT EXISTS (SELECT * FROM Categories WHERE CategoryID = 1)
BEGIN
    PRINT 'Creating test category...';
    SET IDENTITY_INSERT Categories ON;
    INSERT INTO Categories (CategoryID, CategoryName, CategoryNameOromoo, IsActive, CreatedAt)
    VALUES (1, 'Electronics', 'Elektirooniksii', 1, GETDATE());
    SET IDENTITY_INSERT Categories OFF;
    PRINT '✓ Test category created';
END
ELSE
BEGIN
    PRINT '✓ Category exists';
END
GO

-- Clear existing test products
DELETE FROM Products WHERE ProductName LIKE 'Test Product%';
PRINT '✓ Cleared old test products';
GO

-- Add test products
PRINT 'Adding 10 test products...';

INSERT INTO Products (ProductName, Description, Price, StockQuantity, CategoryID, SellerID, Condition, IsActive, Rating, ReviewCount, SoldCount, ImageURL)
VALUES 
('Test Product 1 - Laptop', 'High-performance laptop with 16GB RAM and 512GB SSD. Perfect for work and gaming.', 45000.00, 10, 1, 1, 'New', 1, 4.5, 23, 15, '/uploads/laptop.jpg'),
('Test Product 2 - Smartphone', 'Latest smartphone with 128GB storage, dual camera, and long battery life.', 25000.00, 25, 1, 1, 'New', 1, 4.8, 45, 32, '/uploads/phone.jpg'),
('Test Product 3 - Tablet', 'Powerful tablet with 10-inch display, perfect for reading and entertainment.', 15000.00, 15, 1, 1, 'New', 1, 4.3, 12, 8, '/uploads/tablet.jpg'),
('Test Product 4 - Headphones', 'Wireless noise-cancelling headphones with premium sound quality.', 3500.00, 50, 1, 1, 'New', 1, 4.7, 67, 89, '/uploads/headphones.jpg'),
('Test Product 5 - Smart Watch', 'Fitness tracker smartwatch with heart rate monitor and GPS.', 8000.00, 30, 1, 1, 'New', 1, 4.6, 34, 28, '/uploads/watch.jpg'),
('Test Product 6 - Camera', 'Professional DSLR camera with 24MP sensor and 4K video recording.', 65000.00, 5, 1, 1, 'Used', 1, 4.9, 15, 7, '/uploads/camera.jpg'),
('Test Product 7 - Gaming Console', 'Latest gaming console with wireless controller and 1TB storage.', 35000.00, 8, 1, 1, 'New', 1, 4.8, 56, 42, '/uploads/console.jpg'),
('Test Product 8 - Keyboard', 'Mechanical RGB gaming keyboard with customizable keys.', 2500.00, 40, 1, 1, 'New', 1, 4.4, 23, 18, '/uploads/keyboard.jpg'),
('Test Product 9 - Mouse', 'Wireless ergonomic mouse with precision tracking.', 1200.00, 60, 1, 1, 'New', 1, 4.5, 89, 103, '/uploads/mouse.jpg'),
('Test Product 10 - Monitor', '27-inch 4K monitor with HDR support and 144Hz refresh rate.', 28000.00, 12, 1, 1, 'New', 1, 4.7, 28, 19, '/uploads/monitor.jpg');

PRINT '✓ 10 test products added';
GO

-- Verify products
PRINT '';
PRINT '═══════════════════════════════════════════════════════';
PRINT 'Products in Database';
PRINT '═══════════════════════════════════════════════════════';

SELECT 
    ProductID,
    ProductName,
    Price,
    StockQuantity,
    IsActive
FROM Products
WHERE IsActive = 1
ORDER BY ProductID;
GO

PRINT '';
PRINT '✅ Test products added successfully!';
PRINT '';
PRINT 'Next steps:';
PRINT '  1. Restart backend: npm run dev';
PRINT '  2. Open: http://localhost:3000/products';
PRINT '  3. You should now see 10 products!';
PRINT '';
GO
