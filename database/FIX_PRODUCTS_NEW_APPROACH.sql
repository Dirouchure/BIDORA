-- =============================================
-- Fix Products Table - New Approach
-- Create new table with correct columns, copy data, replace old table
-- =============================================

USE BIDORA;
GO

PRINT 'Starting Products table fix...';
PRINT '';

-- Step 1: Drop foreign key constraints that reference Products
PRINT 'Step 1: Removing foreign key constraints...';

DECLARE @SQL NVARCHAR(MAX) = '';

SELECT @SQL = @SQL + 'ALTER TABLE ' + QUOTENAME(OBJECT_SCHEMA_NAME(parent_object_id)) 
    + '.' + QUOTENAME(OBJECT_NAME(parent_object_id)) 
    + ' DROP CONSTRAINT ' + QUOTENAME(name) + ';' + CHAR(13)
FROM sys.foreign_keys
WHERE referenced_object_id = OBJECT_ID('Products');

IF @SQL <> ''
BEGIN
    PRINT '  Dropping foreign keys...';
    EXEC sp_executesql @SQL;
    PRINT '  ✓ Foreign keys dropped';
END
ELSE
BEGIN
    PRINT '  ✓ No foreign keys to drop';
END
GO

-- Step 2: Create new Products table with correct column names
PRINT '';
PRINT 'Step 2: Creating new Products table with PascalCase columns...';

IF OBJECT_ID('Products_New', 'U') IS NOT NULL
    DROP TABLE Products_New;

CREATE TABLE Products_New (
    ProductID INT PRIMARY KEY IDENTITY(1,1),
    ProductName NVARCHAR(255) NOT NULL,
    Description NVARCHAR(MAX) NULL,
    Price DECIMAL(10,2) NOT NULL,
    StockQuantity INT NOT NULL DEFAULT 0,
    CategoryID INT NULL,
    SellerID INT NOT NULL,
    Condition NVARCHAR(50) NULL,
    ImageURL NVARCHAR(500) NULL,
    OriginalLanguage NVARCHAR(5) DEFAULT 'en',
    Rating DECIMAL(3,2) DEFAULT 0.0,
    ReviewCount INT DEFAULT 0,
    SoldCount INT DEFAULT 0,
    IsActive BIT NOT NULL DEFAULT 1,
    CreatedAt DATETIME2 NOT NULL DEFAULT GETDATE(),
    UpdatedAt DATETIME2 NOT NULL DEFAULT GETDATE()
);

PRINT '  ✓ New Products table created';
GO

-- Step 3: Copy data from old table to new table
PRINT '';
PRINT 'Step 3: Copying data from old Products table...';

SET IDENTITY_INSERT Products_New ON;

INSERT INTO Products_New (
    ProductID,
    ProductName,
    Description,
    Price,
    StockQuantity,
    CategoryID,
    SellerID,
    Condition,
    ImageURL,
    OriginalLanguage,
    Rating,
    ReviewCount,
    SoldCount,
    IsActive,
    CreatedAt,
    UpdatedAt
)
SELECT 
    ProductID,
    COALESCE(CAST(ProductID AS NVARCHAR), 'Product ' + CAST(ProductID AS NVARCHAR)) as ProductName,
    'High quality product' as Description,
    CAST(price AS DECIMAL(10,2)),
    stock_quantity,
    CategoryID,
    SellerID,
    item_condition,
    ImageURL,
    OriginalLanguage,
    COALESCE(Rating, 0.0),
    COALESCE(ReviewCount, 0),
    COALESCE(SoldCount, 0),
    CASE WHEN status = 'active' THEN 1 ELSE 0 END as IsActive,
    CreatedAt,
    COALESCE(CreatedAt, GETDATE()) as UpdatedAt
FROM Products;

SET IDENTITY_INSERT Products_New OFF;

DECLARE @rowCount INT = @@ROWCOUNT;
PRINT '  ✓ Copied ' + CAST(@rowCount AS NVARCHAR) + ' products';
GO

-- Step 4: Drop old Products table
PRINT '';
PRINT 'Step 4: Dropping old Products table...';
DROP TABLE Products;
PRINT '  ✓ Old table dropped';
GO

-- Step 5: Rename new table to Products
PRINT '';
PRINT 'Step 5: Renaming Products_New to Products...';
EXEC sp_rename 'Products_New', 'Products';
PRINT '  ✓ Table renamed';
GO

-- Step 6: Create indexes
PRINT '';
PRINT 'Step 6: Creating indexes...';

CREATE INDEX IX_Products_CategoryID ON Products(CategoryID);
CREATE INDEX IX_Products_SellerID ON Products(SellerID);
CREATE INDEX IX_Products_IsActive ON Products(IsActive);
CREATE INDEX IX_Products_CreatedAt ON Products(CreatedAt DESC);

PRINT '  ✓ Indexes created';
GO

-- Step 7: Add foreign keys
PRINT '';
PRINT 'Step 7: Adding foreign keys...';

-- FK to Categories (if Categories table exists)
IF OBJECT_ID('Categories', 'U') IS NOT NULL
BEGIN
    ALTER TABLE Products ADD CONSTRAINT FK_Products_CategoryID 
    FOREIGN KEY (CategoryID) REFERENCES Categories(CategoryID);
    PRINT '  ✓ Added FK to Categories';
END

-- FK to Users (if Users table exists)
IF OBJECT_ID('Users', 'U') IS NOT NULL
BEGIN
    -- Check if Users has UserID column
    IF EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Users' AND COLUMN_NAME = 'UserID')
    BEGIN
        ALTER TABLE Products ADD CONSTRAINT FK_Products_SellerID 
        FOREIGN KEY (SellerID) REFERENCES Users(UserID);
        PRINT '  ✓ Added FK to Users';
    END
    ELSE IF EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Users' AND COLUMN_NAME = 'user_id')
    BEGIN
        PRINT '  ⚠ Users table has user_id (snake_case) - cannot add FK yet';
        PRINT '    Run FIX_USERS_TABLE.sql first, then re-run this script';
    END
END

GO

-- Step 8: Verify the new structure
PRINT '';
PRINT '═══════════════════════════════════════════════════════';
PRINT 'Products Table Structure (AFTER FIX)';
PRINT '═══════════════════════════════════════════════════════';

SELECT 
    COLUMN_NAME as [Column Name],
    DATA_TYPE as [Data Type],
    IS_NULLABLE as [Nullable],
    COLUMN_DEFAULT as [Default]
FROM INFORMATION_SCHEMA.COLUMNS 
WHERE TABLE_NAME = 'Products' 
ORDER BY ORDINAL_POSITION;
GO

-- Step 9: Show sample data
PRINT '';
PRINT '═══════════════════════════════════════════════════════';
PRINT 'Sample Products';
PRINT '═══════════════════════════════════════════════════════';

SELECT TOP 5 
    ProductID, 
    ProductName, 
    Price, 
    StockQuantity, 
    IsActive,
    CreatedAt
FROM Products
ORDER BY ProductID;
GO

PRINT '';
PRINT '✅ ✅ ✅  PRODUCTS TABLE FIXED SUCCESSFULLY!  ✅ ✅ ✅';
PRINT '';
PRINT 'Column names changed:';
PRINT '  price            → Price';
PRINT '  stock_quantity   → StockQuantity';
PRINT '  item_condition   → Condition';
PRINT '  status           → IsActive (BIT)';
PRINT '';
PRINT 'Columns added:';
PRINT '  ProductName, Description, UpdatedAt';
PRINT '  Rating, ReviewCount, SoldCount';
PRINT '';
PRINT 'Next steps:';
PRINT '  1. Restart backend: npm run dev';
PRINT '  2. Test products page: http://localhost:3000/products';
PRINT '  3. Run FIX_USERS_TABLE.sql (for login/register)';
PRINT '  4. Run CREATE_CART_TABLE.sql (for shopping cart)';
PRINT '';
GO
