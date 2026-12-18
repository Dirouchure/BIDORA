-- =============================================
-- BIDORA Stored Procedures
-- Business logic procedures for the marketplace
-- =============================================

USE BIDORA;
GO

-- =============================================
-- SP: Create Order with Items
-- =============================================
IF EXISTS (SELECT * FROM sys.objects WHERE type = 'P' AND name = 'sp_CreateOrder')
    DROP PROCEDURE sp_CreateOrder;
GO

CREATE PROCEDURE sp_CreateOrder
    @UserID INT,
    @SellerID INT,
    @DeliveryAddress NVARCHAR(MAX),
    @DeliveryCity NVARCHAR(100),
    @DeliveryRegion NVARCHAR(100),
    @DeliveryPhone NVARCHAR(20),
    @SpecialInstructions NVARCHAR(MAX) = NULL,
    @OrderType NVARCHAR(20) = 'Regular',
    @OrderItems NVARCHAR(MAX), -- JSON array of {ProductID, Quantity, UnitPrice}
    @OrderID INT OUTPUT,
    @OrderNumber NVARCHAR(50) OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;
        
        -- Generate unique order number
        SET @OrderNumber = 'ORD-' + FORMAT(GETDATE(), 'yyyyMMdd') + '-' + 
                          RIGHT('000000' + CAST(NEXT VALUE FOR seq_OrderNumber AS VARCHAR), 6);
        
        -- Calculate total amount from JSON
        DECLARE @TotalAmount DECIMAL(18,2) = 0;
        
        SELECT @TotalAmount = SUM(Quantity * UnitPrice)
        FROM OPENJSON(@OrderItems)
        WITH (
            ProductID INT,
            Quantity INT,
            UnitPrice DECIMAL(18,2)
        );
        
        -- Insert Order
        INSERT INTO Orders (OrderNumber, UserID, SellerID, TotalAmount, OrderStatus, PaymentStatus,
                           DeliveryAddress, DeliveryCity, DeliveryRegion, DeliveryPhone, 
                           SpecialInstructions, OrderType)
        VALUES (@OrderNumber, @UserID, @SellerID, @TotalAmount, 'Pending', 'Pending',
                @DeliveryAddress, @DeliveryCity, @DeliveryRegion, @DeliveryPhone,
                @SpecialInstructions, @OrderType);
        
        SET @OrderID = SCOPE_IDENTITY();
        
        -- Insert Order Items
        INSERT INTO Order_Items (OrderID, ProductID, ProductName, Quantity, UnitPrice, SubTotal)
        SELECT 
            @OrderID,
            j.ProductID,
            p.ProductName,
            j.Quantity,
            j.UnitPrice,
            j.Quantity * j.UnitPrice
        FROM OPENJSON(@OrderItems)
        WITH (
            ProductID INT,
            Quantity INT,
            UnitPrice DECIMAL(18,2)
        ) j
        INNER JOIN Products p ON j.ProductID = p.ProductID;
        
        -- Update product stock
        UPDATE p
        SET StockQuantity = p.StockQuantity - j.Quantity,
            SoldCount = p.SoldCount + j.Quantity,
            UpdatedAt = GETDATE()
        FROM Products p
        INNER JOIN OPENJSON(@OrderItems)
        WITH (
            ProductID INT,
            Quantity INT
        ) j ON p.ProductID = j.ProductID;
        
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        THROW;
    END CATCH
END
GO

-- =============================================
-- Sequence for Order Numbers
-- =============================================
IF NOT EXISTS (SELECT * FROM sys.sequences WHERE name = 'seq_OrderNumber')
    CREATE SEQUENCE seq_OrderNumber START WITH 1 INCREMENT BY 1;
GO

-- =============================================
-- SP: Place Bid on Auction
-- =============================================
IF EXISTS (SELECT * FROM sys.objects WHERE type = 'P' AND name = 'sp_PlaceBid')
    DROP PROCEDURE sp_PlaceBid;
GO

CREATE PROCEDURE sp_PlaceBid
    @AuctionID INT,
    @UserID INT,
    @BidAmount DECIMAL(18,2),
    @IPAddress NVARCHAR(50) = NULL,
    @Success BIT OUTPUT,
    @Message NVARCHAR(500) OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;
        
        -- Get auction details
        DECLARE @CurrentBid DECIMAL(18,2);
        DECLARE @MinIncrement DECIMAL(18,2);
        DECLARE @StartingPrice DECIMAL(18,2);
        DECLARE @AuctionStatus NVARCHAR(20);
        DECLARE @EndTime DATETIME2;
        DECLARE @SellerID INT;
        
        SELECT 
            @CurrentBid = ISNULL(CurrentBid, StartingPrice),
            @MinIncrement = MinimumBidIncrement,
            @StartingPrice = StartingPrice,
            @AuctionStatus = AuctionStatus,
            @EndTime = EndTime,
            @SellerID = SellerID
        FROM Auctions
        WHERE AuctionID = @AuctionID;
        
        -- Validate auction is active
        IF @AuctionStatus != 'Active'
        BEGIN
            SET @Success = 0;
            SET @Message = 'Auction is not active';
            ROLLBACK TRANSACTION;
            RETURN;
        END
        
        -- Check if auction has ended
        IF GETDATE() > @EndTime
        BEGIN
            SET @Success = 0;
            SET @Message = 'Auction has ended';
            ROLLBACK TRANSACTION;
            RETURN;
        END
        
        -- Validate bid amount
        IF @BidAmount < (@CurrentBid + @MinIncrement)
        BEGIN
            SET @Success = 0;
            SET @Message = 'Bid must be at least ' + CAST((@CurrentBid + @MinIncrement) AS NVARCHAR(20));
            ROLLBACK TRANSACTION;
            RETURN;
        END
        
        -- Prevent seller from bidding on own auction
        IF EXISTS (SELECT 1 FROM Seller_Profiles WHERE SellerID = @SellerID AND UserID = @UserID)
        BEGIN
            SET @Success = 0;
            SET @Message = 'Sellers cannot bid on their own auctions';
            ROLLBACK TRANSACTION;
            RETURN;
        END
        
        -- Insert bid
        INSERT INTO Bids (AuctionID, UserID, BidAmount, BidStatus, IPAddress)
        VALUES (@AuctionID, @UserID, @BidAmount, 'Active', @IPAddress);
        
        -- Update previous bids status
        UPDATE Bids
        SET BidStatus = 'Outbid'
        WHERE AuctionID = @AuctionID 
          AND UserID != @UserID 
          AND BidStatus = 'Active';
        
        -- Update auction current bid
        UPDATE Auctions
        SET CurrentBid = @BidAmount,
            TotalBids = TotalBids + 1,
            UpdatedAt = GETDATE()
        WHERE AuctionID = @AuctionID;
        
        SET @Success = 1;
        SET @Message = 'Bid placed successfully';
        
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        SET @Success = 0;
        SET @Message = ERROR_MESSAGE();
    END CATCH
END
GO

-- =============================================
-- SP: Close Auction
-- =============================================
IF EXISTS (SELECT * FROM sys.objects WHERE type = 'P' AND name = 'sp_CloseAuction')
    DROP PROCEDURE sp_CloseAuction;
GO

CREATE PROCEDURE sp_CloseAuction
    @AuctionID INT
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;
        
        -- Get highest bid
        DECLARE @WinnerUserID INT;
        DECLARE @WinningBid DECIMAL(18,2);
        
        SELECT TOP 1
            @WinnerUserID = UserID,
            @WinningBid = BidAmount
        FROM Bids
        WHERE AuctionID = @AuctionID
        ORDER BY BidAmount DESC, BidTime ASC;
        
        -- Update auction status
        UPDATE Auctions
        SET AuctionStatus = 'Closed',
            WinnerUserID = @WinnerUserID,
            WinningBid = @WinningBid,
            ClosedAt = GETDATE(),
            UpdatedAt = GETDATE()
        WHERE AuctionID = @AuctionID;
        
        -- Update winning bid status
        IF @WinnerUserID IS NOT NULL
        BEGIN
            UPDATE Bids
            SET BidStatus = 'Won'
            WHERE AuctionID = @AuctionID AND UserID = @WinnerUserID;
            
            -- Update losing bids
            UPDATE Bids
            SET BidStatus = 'Lost'
            WHERE AuctionID = @AuctionID AND UserID != @WinnerUserID;
        END
        
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        THROW;
    END CATCH
END
GO

-- =============================================
-- SP: Update Product Rating
-- =============================================
IF EXISTS (SELECT * FROM sys.objects WHERE type = 'P' AND name = 'sp_UpdateProductRating')
    DROP PROCEDURE sp_UpdateProductRating;
GO

CREATE PROCEDURE sp_UpdateProductRating
    @ProductID INT
AS
BEGIN
    SET NOCOUNT ON;
    
    UPDATE Products
    SET Rating = (
            SELECT AVG(CAST(ProductRating AS DECIMAL(3,2)))
            FROM Reviews
            WHERE ProductID = @ProductID AND IsApproved = 1
        ),
        ReviewCount = (
            SELECT COUNT(*)
            FROM Reviews
            WHERE ProductID = @ProductID AND IsApproved = 1
        ),
        UpdatedAt = GETDATE()
    WHERE ProductID = @ProductID;
END
GO

-- =============================================
-- SP: Update Seller Rating
-- =============================================
IF EXISTS (SELECT * FROM sys.objects WHERE type = 'P' AND name = 'sp_UpdateSellerRating')
    DROP PROCEDURE sp_UpdateSellerRating;
GO

CREATE PROCEDURE sp_UpdateSellerRating
    @SellerID INT
AS
BEGIN
    SET NOCOUNT ON;
    
    UPDATE Seller_Profiles
    SET Rating = (
            SELECT AVG(CAST(SellerRating AS DECIMAL(3,2)))
            FROM Reviews
            WHERE SellerID = @SellerID AND IsApproved = 1
        ),
        UpdatedAt = GETDATE()
    WHERE SellerID = @SellerID;
END
GO

-- =============================================
-- SP: Get Product Search Results
-- =============================================
IF EXISTS (SELECT * FROM sys.objects WHERE type = 'P' AND name = 'sp_SearchProducts')
    DROP PROCEDURE sp_SearchProducts;
GO

CREATE PROCEDURE sp_SearchProducts
    @SearchTerm NVARCHAR(255) = NULL,
    @CategoryID INT = NULL,
    @MinPrice DECIMAL(18,2) = NULL,
    @MaxPrice DECIMAL(18,2) = NULL,
    @SortBy NVARCHAR(50) = 'Newest', -- Newest, PriceLow, PriceHigh, Popular, Rating
    @PageNumber INT = 1,
    @PageSize INT = 20
AS
BEGIN
    SET NOCOUNT ON;
    
    DECLARE @Offset INT = (@PageNumber - 1) * @PageSize;
    
    WITH ProductResults AS (
        SELECT 
            p.ProductID,
            p.ProductName,
            p.ProductNameOromoo,
            p.Description,
            p.Price,
            p.StockQuantity,
            p.Rating,
            p.ReviewCount,
            p.SoldCount,
            p.ViewCount,
            p.CreatedAt,
            c.CategoryName,
            c.CategoryNameOromoo,
            s.BusinessName,
            s.Rating AS SellerRating,
            (SELECT TOP 1 ImageURL FROM Product_Images WHERE ProductID = p.ProductID AND IsPrimary = 1) AS PrimaryImage,
            ROW_NUMBER() OVER (
                ORDER BY 
                    CASE WHEN @SortBy = 'Newest' THEN p.CreatedAt END DESC,
                    CASE WHEN @SortBy = 'PriceLow' THEN p.Price END ASC,
                    CASE WHEN @SortBy = 'PriceHigh' THEN p.Price END DESC,
                    CASE WHEN @SortBy = 'Popular' THEN p.SoldCount END DESC,
                    CASE WHEN @SortBy = 'Rating' THEN p.Rating END DESC
            ) AS RowNum
        FROM Products p
        INNER JOIN Categories c ON p.CategoryID = c.CategoryID
        INNER JOIN Seller_Profiles s ON p.SellerID = s.SellerID
        WHERE p.IsActive = 1
          AND p.StockQuantity > 0
          AND (@SearchTerm IS NULL OR p.ProductName LIKE '%' + @SearchTerm + '%' 
               OR p.ProductNameOromoo LIKE '%' + @SearchTerm + '%'
               OR p.Description LIKE '%' + @SearchTerm + '%')
          AND (@CategoryID IS NULL OR p.CategoryID = @CategoryID)
          AND (@MinPrice IS NULL OR p.Price >= @MinPrice)
          AND (@MaxPrice IS NULL OR p.Price <= @MaxPrice)
    )
    SELECT *
    FROM ProductResults
    WHERE RowNum BETWEEN @Offset + 1 AND @Offset + @PageSize
    ORDER BY RowNum;
    
    -- Return total count
    SELECT COUNT(*) AS TotalRecords
    FROM Products p
    WHERE p.IsActive = 1
      AND p.StockQuantity > 0
      AND (@SearchTerm IS NULL OR p.ProductName LIKE '%' + @SearchTerm + '%' 
           OR p.ProductNameOromoo LIKE '%' + @SearchTerm + '%'
           OR p.Description LIKE '%' + @SearchTerm + '%')
      AND (@CategoryID IS NULL OR p.CategoryID = @CategoryID)
      AND (@MinPrice IS NULL OR p.Price >= @MinPrice)
      AND (@MaxPrice IS NULL OR p.Price <= @MaxPrice);
END
GO

PRINT 'BIDORA Stored Procedures Created Successfully';
GO
