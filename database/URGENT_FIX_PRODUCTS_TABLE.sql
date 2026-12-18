-- =============================================
-- URGENT FIX: Products Table Column Names
-- This fixes the column naming issue causing products to not load
-- Run this in SQL Server Management Studio (SSMS)
-- =============================================

USE BIDORA;
GO

PRINT 'Fixing Products table columns...';
GO

-- Rename columns from snake_case to PascalCase
EXEC sp_rename 'Products.product_id', 'ProductID', 'COLUMN';
EXEC sp_rename 'Products.seller_id', 'SellerID', 'COLUMN';
EXEC sp_rename 'Products.category_id', 'CategoryID', 'COLUMN';
EXEC sp_rename 'Products.price', 'Price', 'COLUMN';
EXEC sp_rename 'Products.item_condition', 'Condition', 'COLUMN';
EXEC sp_rename 'Products.stock_quantity', 'StockQuantity', 'COLUMN';
EXEC sp_rename 'Products.original_language', 'OriginalLanguage', 'COLUMN';
EXEC sp_rename 'Products.created_at', 'CreatedAt', 'COLUMN';
GO

-- Add ProductName if it doesn't exist
IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Products' AND COLUMN_NAME = 'ProductName')
BEGIN
    ALTER TABLE Products ADD ProductName NVARCHAR(255) NULL;
    UPDATE Products SET ProductName = 'Product ' + CAST(ProductID AS NVARCHAR);
    ALTER TABLE Products ALTER COLUMN ProductName NVARCHAR(255) NOT NULL;
END
GO

-- Add Description if it doesn't exist
IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Products' AND COLUMN_NAME = 'Description')
BEGIN
    ALTER TABLE Products ADD Description NVARCHAR(MAX) NULL;
    UPDATE Products SET Description = ProductName + ' - High quality product';
END
GO

-- Convert status to IsActive (BIT)
IF EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Products' AND COLUMN_NAME = 'status')
BEGIN
    ALTER TABLE Products ADD IsActive BIT NULL;
    UPDATE Products SET IsActive = CASE WHEN status = 'active' THEN 1 ELSE 0 END;
    ALTER TABLE Products DROP COLUMN status;
    ALTER TABLE Products ALTER COLUMN IsActive BIT NOT NULL;
END
GO

-- Add UpdatedAt if it doesn't exist
IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Products' AND COLUMN_NAME = 'UpdatedAt')
BEGIN
    ALTER TABLE Products ADD UpdatedAt DATETIME2 NULL DEFAULT GETDATE();
    UPDATE Products SET UpdatedAt = CreatedAt;
END
GO

-- Add optional enhancement columns
IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Products' AND COLUMN_NAME = 'Rating')
    ALTER TABLE Products ADD Rating DECIMAL(3,2) DEFAULT 0.0;

IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Products' AND COLUMN_NAME = 'ReviewCount')
    ALTER TABLE Products ADD ReviewCount INT DEFAULT 0;

IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Products' AND COLUMN_NAME = 'SoldCount')
    ALTER TABLE Products ADD SoldCount INT DEFAULT 0;
GO

PRINT 'Products table fixed successfully!';
PRINT '';
PRINT 'Verifying changes...';
GO

-- Show the new structure
SELECT COLUMN_NAME, DATA_TYPE 
FROM INFORMATION_SCHEMA.COLUMNS 
WHERE TABLE_NAME = 'Products' 
ORDER BY ORDINAL_POSITION;
GO

SELECT TOP 5 ProductID, ProductName, Price, StockQuantity, IsActive FROM Products;
GO

PRINT '';
PRINT '✅ Done! Backend should now work correctly.';
GO
