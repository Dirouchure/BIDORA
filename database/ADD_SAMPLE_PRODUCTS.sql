-- =============================================
-- Add Sample Products - Simple Version
-- =============================================

USE BIDORA;
GO

PRINT 'Adding Sample Products...';
PRINT '';

-- Clear old sample products first
DELETE FROM Products WHERE ProductName LIKE '%Sample%' OR ProductName LIKE '%Test%';
PRINT 'Cleared old products';
PRINT '';

-- Add products directly (using SellerID = 1)
INSERT INTO Products (ProductName, Description, Price, StockQuantity, CategoryID, SellerID, Condition, Rating, ReviewCount, SoldCount, IsActive, ImageURL) VALUES
('Samsung Galaxy S23', 'Latest smartphone with 256GB storage', 42000.00, 15, 1, 1, 'New', 4.8, 127, 45, 1, '/uploads/phone.jpg'),
('MacBook Pro 14', 'M3 Pro chip, 16GB RAM, 512GB SSD', 125000.00, 8, 1, 1, 'New', 4.9, 89, 23, 1, '/uploads/laptop.jpg'),
('Sony Headphones', 'Noise canceling wireless headphones', 18500.00, 25, 1, 1, 'New', 4.7, 213, 156, 1, '/uploads/headphones.jpg'),
('Nike Air Jordan', 'Classic basketball shoes', 8500.00, 30, 2, 1, 'New', 4.6, 342, 234, 1, '/uploads/shoes.jpg'),
('Levis 501 Jeans', 'Classic straight fit jeans', 3500.00, 50, 2, 1, 'New', 4.5, 456, 567, 1, '/uploads/jeans.jpg'),
('Dyson Vacuum', 'Cordless vacuum with laser detection', 32000.00, 12, 4, 1, 'New', 4.8, 178, 67, 1, '/uploads/vacuum.jpg'),
('Coffee Table', 'Solid wood with storage', 4500.00, 20, 4, 1, 'New', 4.4, 234, 123, 1, '/uploads/table.jpg'),
('Football', 'Professional size 5 football', 1200.00, 40, 5, 1, 'New', 4.6, 567, 789, 1, '/uploads/football.jpg'),
('Yoga Mat', 'Non-slip 6mm exercise mat', 850.00, 60, 5, 1, 'New', 4.3, 890, 1234, 1, '/uploads/yoga.jpg'),
('Think and Grow Rich', 'Classic self-help book', 450.00, 35, 3, 1, 'New', 4.9, 1234, 2345, 1, '/uploads/book.jpg'),
('Wireless Mouse', 'Ergonomic with 12-month battery', 450.00, 75, 1, 1, 'New', 4.4, 345, 456, 1, '/uploads/mouse.jpg'),
('USB-C Charger', '30W fast charger with cable', 850.00, 90, 1, 1, 'New', 4.5, 234, 567, 1, '/uploads/charger.jpg'),
('T-Shirt Pack', '100% cotton 3-pack', 1200.00, 100, 2, 1, 'New', 4.3, 890, 1234, 1, '/uploads/tshirt.jpg'),
('Water Bottle', 'Stainless steel 1L', 650.00, 80, 5, 1, 'New', 4.4, 456, 678, 1, '/uploads/bottle.jpg'),
('Backpack', 'Laptop backpack with USB port', 2200.00, 45, 2, 1, 'New', 4.6, 234, 345, 1, '/uploads/backpack.jpg');

PRINT '✅ Added 15 products';
PRINT '';

SELECT COUNT(*) AS TotalProducts FROM Products WHERE IsActive = 1;

PRINT '';
PRINT 'Done! Restart backend and open http://localhost:3000/products';
GO
