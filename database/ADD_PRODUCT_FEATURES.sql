IF COL_LENGTH('Products', 'DiscountPercentage') IS NULL
    ALTER TABLE Products ADD DiscountPercentage DECIMAL(5,2) NOT NULL DEFAULT 0;
GO

IF COL_LENGTH('Products', 'LowStockThreshold') IS NULL
    ALTER TABLE Products ADD LowStockThreshold INT NOT NULL DEFAULT 5;
GO

IF OBJECT_ID('Wishlist', 'U') IS NULL
BEGIN
    CREATE TABLE Wishlist (
        WishlistID INT PRIMARY KEY IDENTITY(1,1),
        UserID INT NOT NULL,
        ProductID INT NOT NULL,
        AddedAt DATETIME2 NOT NULL DEFAULT GETDATE(),
        CONSTRAINT UQ_Wishlist_User_Product UNIQUE(UserID, ProductID)
    );
END
GO
