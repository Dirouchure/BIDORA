-- =============================================
-- Fix Categories Table - Quick Fix
-- =============================================

USE BIDORA;
GO

PRINT 'Fixing Categories table...';

-- Create new Categories table with PascalCase
IF OBJECT_ID('Categories_New', 'U') IS NOT NULL
    DROP TABLE Categories_New;

CREATE TABLE Categories_New (
    CategoryID INT PRIMARY KEY IDENTITY(1,1),
    CategoryName NVARCHAR(100) NOT NULL,
    CategoryNameOromoo NVARCHAR(100) NULL,
    Description NVARCHAR(MAX) NULL,
    ParentCategoryID INT NULL,
    IsActive BIT DEFAULT 1,
    CreatedAt DATETIME2 DEFAULT GETDATE()
);

-- Copy data from old table
SET IDENTITY_INSERT Categories_New ON;

INSERT INTO Categories_New (CategoryID, CategoryName, CategoryNameOromoo, Description, IsActive, CreatedAt)
SELECT 
    category_id,
    category_name,
    category_name_oromoo,
    description,
    CASE WHEN is_active = 1 THEN 1 ELSE 0 END,
    COALESCE(created_at, GETDATE())
FROM Categories;

SET IDENTITY_INSERT Categories_New OFF;

-- Drop old, rename new
DROP TABLE Categories;
EXEC sp_rename 'Categories_New', 'Categories';

-- Now add FK from Products to Categories
ALTER TABLE Products 
ADD CONSTRAINT FK_Products_CategoryID 
FOREIGN KEY (CategoryID) REFERENCES Categories(CategoryID);

PRINT '✅ Categories table fixed and linked to Products!';
PRINT '';

SELECT CategoryID, CategoryName, CategoryNameOromoo FROM Categories;
GO
