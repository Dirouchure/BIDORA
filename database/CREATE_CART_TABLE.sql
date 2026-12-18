-- Create CartItems table if it doesn't exist
USE BIDORA;
GO

-- Check if table exists
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'CartItems')
BEGIN
    PRINT '📦 Creating CartItems table...';
    
    CREATE TABLE CartItems (
        CartItemID INT PRIMARY KEY IDENTITY(1,1),
        UserID INT NOT NULL,
        ProductID INT NOT NULL,
        Quantity INT NOT NULL DEFAULT 1,
        CreatedAt DATETIME DEFAULT GETDATE(),
        UpdatedAt DATETIME DEFAULT GETDATE(),
        CONSTRAINT FK_CartItems_Users FOREIGN KEY (UserID) REFERENCES Users(UserID) ON DELETE CASCADE,
        CONSTRAINT FK_CartItems_Products FOREIGN KEY (ProductID) REFERENCES Products(ProductID) ON DELETE CASCADE,
        CONSTRAINT CHK_Quantity CHECK (Quantity > 0)
    );
    
    -- Create index for faster queries
    CREATE INDEX IX_CartItems_UserID ON CartItems(UserID);
    CREATE INDEX IX_CartItems_ProductID ON CartItems(ProductID);
    
    -- Unique constraint: one user can have only one entry per product
    CREATE UNIQUE INDEX UX_CartItems_UserProduct ON CartItems(UserID, ProductID);
    
    PRINT '✅ CartItems table created successfully!';
END
ELSE
BEGIN
    PRINT '✅ CartItems table already exists';
END
GO

-- Verify table structure
SELECT 
    'CartItems' AS TableName,
    COUNT(*) AS TotalItems
FROM CartItems;
GO

PRINT '✅ Cart system is ready!';
GO
