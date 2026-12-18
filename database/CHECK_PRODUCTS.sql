-- Check if products exist
USE BIDORA;
GO

SELECT COUNT(*) as TotalProducts FROM Products;
GO

SELECT TOP 5 
    ProductID,
    ProductName,
    Price,
    StockQuantity
FROM Products;
GO
