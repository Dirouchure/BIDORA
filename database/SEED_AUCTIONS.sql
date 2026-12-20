IF NOT EXISTS (SELECT 1 FROM Seller_Profiles WHERE UserID = 6)
BEGIN
    INSERT INTO Seller_Profiles
        (UserID, BusinessName, BusinessNameOromoo, BusinessDescription, IsVerified, VerificationStatus, Rating)
    VALUES
        (6, 'Abebe Electronics', 'Elektrooniksii Abebe', 'Verified marketplace seller', 1, 'Approved', 4.8);
END
GO

DECLARE @SellerID INT = (SELECT TOP 1 SellerID FROM Seller_Profiles WHERE UserID = 6);

IF NOT EXISTS (SELECT 1 FROM Auctions)
BEGIN
    INSERT INTO Auctions
        (ProductID, SellerID, StartingPrice, ReservePrice, MinimumBidIncrement, StartTime, EndTime,
         BuyNowPrice, AuctionStatus, TotalBids, ViewCount)
    SELECT TOP 1 ProductID, @SellerID, 2200, 3000, 100, DATEADD(HOUR, -1, GETDATE()),
           DATEADD(DAY, 2, GETDATE()), 3500, 'Active', 0, 0
    FROM Products WHERE IsActive = 1 AND ProductName LIKE '%Smart Watch%' ORDER BY ProductID;

    INSERT INTO Auctions
        (ProductID, SellerID, StartingPrice, ReservePrice, MinimumBidIncrement, StartTime, EndTime,
         BuyNowPrice, AuctionStatus, TotalBids, ViewCount)
    SELECT TOP 1 ProductID, @SellerID, 1500, 2200, 50, DATEADD(DAY, 1, GETDATE()),
           DATEADD(DAY, 4, GETDATE()), 2800, 'Scheduled', 0, 0
    FROM Products WHERE IsActive = 1 AND ProductName LIKE '%Wireless Gaming Mouse%' ORDER BY ProductID;

    INSERT INTO Auctions
        (ProductID, SellerID, StartingPrice, ReservePrice, MinimumBidIncrement, StartTime, EndTime,
         BuyNowPrice, AuctionStatus, TotalBids, ViewCount)
    SELECT TOP 1 ProductID, @SellerID, 1800, 2000, 100, DATEADD(DAY, -3, GETDATE()),
           DATEADD(DAY, -1, GETDATE()), 2500, 'Closed', 3, 42
    FROM Products WHERE IsActive = 1 AND ProductName LIKE '%Bluetooth Headphones%' ORDER BY ProductID;
END
GO
