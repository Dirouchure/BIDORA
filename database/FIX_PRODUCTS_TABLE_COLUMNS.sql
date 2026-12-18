-- =============================================
-- Fix Products Table Column Names to PascalCase
-- Run this in SQL Server Management Studio (SSMS)
-- =============================================

USE BIDORA;
GO

PRINT 'Starting Products table column rename...';
GO

-- Rename columns from snake_case to PascalCase
EXEC sp_rename 'Products.product_id', 'ProductID', 'COLUMN';
EXEC sp_rename 'Products.seller_id', 'SellerID', 'COLUMN';
EXEC sp_rename 'Products.category_id', 'CategoryID', 'COLUMN';
EXEC sp_rename 'Products.price', 'Price', 'COLUMN';
EXEC sp_rename 'Products.item_condition', 'Condition', 'COLUMN';
EXEC sp_rename 'Products.stock_quantity', 'StockQuantity', 'COLUMN';
EXEC sp_rename 'Products.original_language', 'OriginalLanguage', 'COLUMN';
EXEC sp_rename 'Products.status', 'IsActive', 'COLUMN';
EXEC sp_rename 'Products.created_at', 'CreatedAt', 'COLUMN';
-- ImageURL already correct

PRINT 'Column renames complete.';
GO

-- Check if ProductName column exists, if not add it
IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Products' AND COLUMN_NAME = 'ProductName')
BEGIN
    PRINT 'Adding ProductName column...';
    ALTER TABLE Products ADD ProductName NVARCHAR(255) NULL;
    
    -- If there's a 'name' or 'product_name' column, copy data
    IF EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Products' AND COLUMN_NAME = 'product_name')
    BEGIN
        EXEC sp_rename 'Products.product_name', 'ProductName', 'COLUMN';
        PRINT 'Renamed product_name to ProductName';
    END
    ELSE IF EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Products' AND COLUMN_NAME = 'name')
    BEGIN
        EXEC sp_rename 'Products.name', 'ProductName', 'COLUMN';
        PRINT 'Renamed name to ProductName';
    END
    ELSE
    BEGIN
        -- Set default values for existing products
        UPDATE Products SET ProductName = 'Product ' + CAST(ProductID AS NVARCHAR) WHERE ProductName IS NULL;
        ALTER TABLE Products ALTER COLUMN ProductName NVARCHAR(255) NOT NULL;
        PRINT 'ProductName column added with default values';
    END
END
ELSE
BEGIN
    PRINT 'ProductName column already exists';
END
GO

-- Check if Description column exists, if not add it
IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Products' AND COLUMN_NAME = 'Description')
BEGIN
    PRINT 'Adding Description column...';
    ALTER TABLE Products ADD Description NVARCHAR(MAX) NULL;
    
    -- If there's a 'description' column, rename it
    IF EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Products' AND COLUMN_NAME = 'description')
    BEGIN
        EXEC sp_rename 'Products.description', 'Description', 'COLUMN';
        PRINT 'Renamed description to Description';
    END
    ELSE
    BEGIN
        -- Set default values
        UPDATE Products SET Description = ProductName + ' - High quality product' WHERE Description IS NULL;
        PRINT 'Description column added with default values';
    END
END
ELSE
BEGIN
    PRINT 'Description column already exists';
END
GO

-- Add UpdatedAt column if it doesn't exist
IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Products' AND COLUMN_NAME = 'UpdatedAt')
BEGIN
    PRINT 'Adding UpdatedAt column...';
    ALTER TABLE Products ADD UpdatedAt DATETIME2 NULL DEFAULT GETDATE();
    UPDATE Products SET UpdatedAt = CreatedAt WHERE UpdatedAt IS NULL;
    PRINT 'UpdatedAt column added';
END
ELSE
BEGIN
    PRINT 'UpdatedAt column already exists';
END
GO

-- Add optional columns for enhanced features
IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Products' AND COLUMN_NAME = 'Rating')
BEGIN
    PRINT 'Adding Rating column...';
    ALTER TABLE Products ADD Rating DECIMAL(3,2) DEFAULT 0.0;
    PRINT 'Rating column added';
END

IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Products' AND COLUMN_NAME = 'ReviewCount')
BEGIN
    PRINT 'Adding ReviewCount column...';
    ALTER TABLE Products ADD ReviewCount INT DEFAULT 0;
    PRINT 'ReviewCount column added';
END

IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Products' AND COLUMN_NAME = 'SoldCount')
BEGIN
    PRINT 'Adding SoldCount column...';
    ALTER TABLE Products ADD SoldCount INT DEFAULT 0;
    PRINT 'SoldCount column added';
END
GO

-- Convert IsActive to BIT if it's not already
IF EXISTS (
    SELECT * FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_NAME = 'Products' 
    AND COLUMN_NAME = 'IsActive' 
    AND DATA_TYPE != 'bit'
)
BEGIN
    PRINT 'Converting IsActive to BIT...';
    
    -- Create temporary column
    ALTER TABLE Products ADD IsActive_Temp BIT NULL;
    
    -- Convert values: 'active' or 1 = TRUE, anything else = FALSE
    UPDATE Products 
    SET IsActive_Temp = CASE 
        WHEN CAST(IsActive AS NVARCHAR(50)) IN ('active', '1', 'true') THEN 1
        ELSE 0
    END;
    
    -- Drop old column
    ALTER TABLE Products DROP COLUMN IsActive;
    
    -- Rename temp column
    EXEC sp_rename 'Products.IsActive_Temp', 'IsActive', 'COLUMN';
    
    -- Make it NOT NULL with default
    ALTER TABLE Products ALTER COLUMN IsActive BIT NOT NULL;
    ALTER TABLE Products ADD CONSTRAINT DF_Products_IsActive DEFAULT 1 FOR IsActive;
    
    PRINT 'IsActive converted to BIT';
END
ELSE
BEGIN
    PRINT 'IsActive is already BIT or doesn''t exist';
END
GO

-- Verify the changes
PRINT '';
PRINT '=== Products Table Structure ===';
SELECT 
    COLUMN_NAME as ColumnName,
    DATA_TYPE as DataType,
    IS_NULLABLE as IsNullable,
    COLUMN_DEFAULT as DefaultValue
FROM INFORMATION_SCHEMA.COLUMNS 
WHERE TABLE_NAME = 'Products' 
ORDER BY ORDINAL_POSITION;
GO

-- Show sample data
PRINT '';
PRINT '=== Sample Products ===';
SELECT TOP 3 
    ProductID, ProductName, Price, StockQuantity, IsActive
FROM Products;
GO

PRINT '';
PRINT '✅ Products table structure fixed successfully!';
PRINT 'Backend should now work correctly.';
GO
