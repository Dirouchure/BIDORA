-- =============================================
-- BIDORA Database Views
-- Common query views for reporting and display
-- =============================================

USE BIDORA;
GO

-- =============================================
-- VIEW: Active Products with Details
-- =============================================
IF EXISTS (SELECT * FROM sys.views WHERE name = 'vw_ActiveProducts')
    DROP VIEW vw_ActiveProducts;
GO

CREATE VIEW vw_ActiveProducts
AS
SELECT 
    p.ProductID,
    p.ProductName,
    p.ProductNameOromoo,
    p.Description,
    p.DescriptionOromoo,
    p.Price,
    p.Currency,
    p.StockQuantity,
    p.Rating,
    p.ReviewCount,
    p.SoldCount,
    p.ViewCount,
    p.CreatedAt,
    p.UpdatedAt,
    c.CategoryID,
    c.CategoryName,
    c.CategoryNameOromoo,
    s.SellerID,
    s.BusinessName,
    s.BusinessNameOromoo,
    s.Rating AS SellerRating,
    s.City AS SellerCity,
    s.Region AS SellerRegion,
    (SELECT TOP 1 ImageURL FROM Product_Images WHERE ProductID = p.ProductID AND IsPrimary = 1) AS PrimaryImageURL,
    (SELECT COUNT(*) FROM Product_Images WHERE ProductID = p.ProductID) AS ImageCount
FROM Products p
INNER JOIN Categories c ON p.CategoryID = c.CategoryID
INNER JOIN Seller_Profiles s ON p.SellerID = s.SellerID
WHERE p.IsActive = 1 AND p.StockQuantity > 0;
GO

-- =============================================
-- VIEW: Active Auctions with Details
-- =============================================
IF EXISTS (SELECT * FROM sys.views WHERE name = 'vw_ActiveAuctions')
    DROP VIEW vw_ActiveAuctions;
GO

CREATE VIEW vw_ActiveAuctions
AS
SELECT 
    a.AuctionID,
    a.ProductID,
    p.ProductName,
    p.ProductNameOromoo,
    p.Description,
    p.DescriptionOromoo,
    a.StartingPrice,
    a.CurrentBid,
    a.MinimumBidIncrement,
    a.Currency,
    a.StartTime,
    a.EndTime,
    a.AuctionStatus,
    a.TotalBids,
    a.ViewCount,
    a.BuyNowPrice,
    s.SellerID,
    s.BusinessName,
    s.BusinessNameOromoo,
    s.Rating AS SellerRating,
    c.CategoryName,
    c.CategoryNameOromoo,
    (SELECT TOP 1 ImageURL FROM Product_Images WHERE ProductID = p.ProductID AND IsPrimary = 1) AS PrimaryImageURL,
    DATEDIFF(MINUTE, GETDATE(), a.EndTime) AS MinutesRemaining,
    CASE 
        WHEN GETDATE() < a.StartTime THEN 'Upcoming'
        WHEN GETDATE() BETWEEN a.StartTime AND a.EndTime THEN 'Active'
        WHEN GETDATE() > a.EndTime THEN 'Ended'
    END AS TimeStatus
FROM Auctions a
INNER JOIN Products p ON a.ProductID = p.ProductID
INNER JOIN Seller_Profiles s ON a.SellerID = s.SellerID
INNER JOIN Categories c ON p.CategoryID = c.CategoryID
WHERE a.AuctionStatus IN ('Scheduled', 'Active');
GO

-- =============================================
-- VIEW: Order Summary
-- =============================================
IF EXISTS (SELECT * FROM sys.views WHERE name = 'vw_OrderSummary')
    DROP VIEW vw_OrderSummary;
GO

CREATE VIEW vw_OrderSummary
AS
SELECT 
    o.OrderID,
    o.OrderNumber,
    o.UserID,
    u.Email AS BuyerEmail,
    u.FirstName + ' ' + u.LastName AS BuyerName,
    o.SellerID,
    s.BusinessName AS SellerBusinessName,
    o.TotalAmount,
    o.Currency,
    o.OrderStatus,
    o.PaymentStatus,
    o.OrderType,
    o.DeliveryCity,
    o.DeliveryRegion,
    o.CreatedAt,
    o.ConfirmedAt,
    o.ShippedAt,
    o.DeliveredAt,
    (SELECT COUNT(*) FROM Order_Items WHERE OrderID = o.OrderID) AS ItemCount,
    d.DeliveryStatus,
    d.TrackingNumber,
    p.PaymentMethod,
    p.PaymentStatus AS PaymentTransactionStatus,
    p.TransactionReference
FROM Orders o
INNER JOIN Users u ON o.UserID = u.UserID
INNER JOIN Seller_Profiles s ON o.SellerID = s.SellerID
LEFT JOIN Deliveries d ON o.OrderID = d.OrderID
LEFT JOIN Payments p ON o.OrderID = p.OrderID;
GO

-- =============================================
-- VIEW: Seller Dashboard Stats
-- =============================================
IF EXISTS (SELECT * FROM sys.views WHERE name = 'vw_SellerDashboard')
    DROP VIEW vw_SellerDashboard;
GO

CREATE VIEW vw_SellerDashboard
AS
SELECT 
    s.SellerID,
    s.UserID,
    s.BusinessName,
    s.BusinessNameOromoo,
    s.Rating,
    s.TotalSales,
    s.TotalRevenue,
    (SELECT COUNT(*) FROM Products WHERE SellerID = s.SellerID AND IsActive = 1) AS ActiveProducts,
    (SELECT COUNT(*) FROM Orders WHERE SellerID = s.SellerID AND OrderStatus = 'Pending') AS PendingOrders,
    (SELECT COUNT(*) FROM Orders WHERE SellerID = s.SellerID AND OrderStatus = 'Processing') AS ProcessingOrders,
    (SELECT COUNT(*) FROM Auctions WHERE SellerID = s.SellerID AND AuctionStatus = 'Active') AS ActiveAuctions,
    (SELECT COUNT(*) FROM Live_Sessions WHERE SellerID = s.SellerID AND SessionStatus = 'Scheduled') AS ScheduledLiveSessions,
    (SELECT COUNT(*) FROM Reviews WHERE SellerID = s.SellerID) AS TotalReviews,
    (SELECT AVG(CAST(SellerRating AS DECIMAL(3,2))) FROM Reviews WHERE SellerID = s.SellerID) AS AverageRating
FROM Seller_Profiles s;
GO

-- =============================================
-- VIEW: User Notifications Unread
-- =============================================
IF EXISTS (SELECT * FROM sys.views WHERE name = 'vw_UnreadNotifications')
    DROP VIEW vw_UnreadNotifications;
GO

CREATE VIEW vw_UnreadNotifications
AS
SELECT 
    n.NotificationID,
    n.UserID,
    n.NotificationType,
    n.Title,
    n.TitleOromoo,
    n.Message,
    n.MessageOromoo,
    n.RelatedEntityType,
    n.RelatedEntityID,
    n.ActionURL,
    n.Priority,
    n.CreatedAt,
    u.PreferredLanguage
FROM Notifications n
INNER JOIN Users u ON n.UserID = u.UserID
WHERE n.IsRead = 0 
  AND (n.ExpiresAt IS NULL OR n.ExpiresAt > GETDATE());
GO

-- =============================================
-- VIEW: Live Shopping Sessions Schedule
-- =============================================
IF EXISTS (SELECT * FROM sys.views WHERE name = 'vw_LiveSessionsSchedule')
    DROP VIEW vw_LiveSessionsSchedule;
GO

CREATE VIEW vw_LiveSessionsSchedule
AS
SELECT 
    ls.SessionID,
    ls.Title,
    ls.TitleOromoo,
    ls.Description,
    ls.DescriptionOromoo,
    ls.ThumbnailURL,
    ls.ScheduledStartTime,
    ls.ScheduledEndTime,
    ls.SessionStatus,
    ls.ViewerCount,
    ls.PeakViewerCount,
    s.SellerID,
    s.BusinessName,
    s.BusinessNameOromoo,
    s.Rating AS SellerRating,
    (SELECT COUNT(*) FROM Live_Session_Products WHERE SessionID = ls.SessionID) AS ProductCount,
    CASE 
        WHEN ls.SessionStatus = 'Live' THEN 1
        WHEN ls.SessionStatus = 'Scheduled' AND ls.ScheduledStartTime <= DATEADD(HOUR, 1, GETDATE()) THEN 2
        WHEN ls.SessionStatus = 'Scheduled' THEN 3
        ELSE 4
    END AS SortPriority
FROM Live_Sessions ls
INNER JOIN Seller_Profiles s ON ls.SellerID = s.SellerID
WHERE ls.SessionStatus IN ('Scheduled', 'Live');
GO

-- =============================================
-- VIEW: Product Reviews with User Info
-- =============================================
IF EXISTS (SELECT * FROM sys.views WHERE name = 'vw_ProductReviews')
    DROP VIEW vw_ProductReviews;
GO

CREATE VIEW vw_ProductReviews
AS
SELECT 
    r.ReviewID,
    r.ProductID,
    p.ProductName,
    r.UserID,
    u.FirstName + ' ' + u.LastName AS ReviewerName,
    r.ProductRating,
    r.SellerRating,
    r.ReviewTitle,
    r.ReviewText,
    r.IsVerifiedPurchase,
    r.IsApproved,
    r.HelpfulCount,
    r.SellerResponse,
    r.SellerResponseDate,
    r.CreatedAt,
    o.OrderNumber
FROM Reviews r
INNER JOIN Products p ON r.ProductID = p.ProductID
INNER JOIN Users u ON r.UserID = u.UserID
INNER JOIN Orders o ON r.OrderID = o.OrderID
WHERE r.IsApproved = 1;
GO

-- =============================================
-- VIEW: Category Hierarchy
-- =============================================
IF EXISTS (SELECT * FROM sys.views WHERE name = 'vw_CategoryHierarchy')
    DROP VIEW vw_CategoryHierarchy;
GO

CREATE VIEW vw_CategoryHierarchy
AS
SELECT 
    c.CategoryID,
    c.CategoryName,
    c.CategoryNameOromoo,
    c.Description,
    c.DescriptionOromoo,
    c.ParentCategoryID,
    pc.CategoryName AS ParentCategoryName,
    pc.CategoryNameOromoo AS ParentCategoryNameOromoo,
    c.IconURL,
    c.IsActive,
    c.DisplayOrder,
    (SELECT COUNT(*) FROM Products WHERE CategoryID = c.CategoryID AND IsActive = 1) AS ProductCount,
    CASE WHEN c.ParentCategoryID IS NULL THEN 0 ELSE 1 END AS CategoryLevel
FROM Categories c
LEFT JOIN Categories pc ON c.ParentCategoryID = pc.CategoryID
WHERE c.IsActive = 1;
GO

-- =============================================
-- VIEW: Buyer Order History
-- =============================================
IF EXISTS (SELECT * FROM sys.views WHERE name = 'vw_BuyerOrderHistory')
    DROP VIEW vw_BuyerOrderHistory;
GO

CREATE VIEW vw_BuyerOrderHistory
AS
SELECT 
    o.OrderID,
    o.OrderNumber,
    o.UserID,
    o.TotalAmount,
    o.Currency,
    o.OrderStatus,
    o.PaymentStatus,
    o.OrderType,
    o.CreatedAt,
    s.BusinessName AS SellerName,
    s.BusinessNameOromoo AS SellerNameOromoo,
    (SELECT COUNT(*) FROM Order_Items WHERE OrderID = o.OrderID) AS TotalItems,
    d.DeliveryStatus,
    d.TrackingNumber,
    d.EstimatedDeliveryDate,
    CASE 
        WHEN EXISTS (SELECT 1 FROM Reviews WHERE OrderID = o.OrderID) THEN 1
        ELSE 0
    END AS HasReview
FROM Orders o
INNER JOIN Seller_Profiles s ON o.SellerID = s.SellerID
LEFT JOIN Deliveries d ON o.OrderID = d.OrderID;
GO

-- =============================================
-- VIEW: Admin Dashboard Statistics
-- =============================================
IF EXISTS (SELECT * FROM sys.views WHERE name = 'vw_AdminStats')
    DROP VIEW vw_AdminStats;
GO

CREATE VIEW vw_AdminStats
AS
SELECT 
    (SELECT COUNT(*) FROM Users WHERE IsActive = 1) AS TotalActiveUsers,
    (SELECT COUNT(*) FROM Seller_Profiles WHERE IsVerified = 1) AS TotalVerifiedSellers,
    (SELECT COUNT(*) FROM Seller_Profiles WHERE VerificationStatus = 'Pending') AS PendingSellers,
    (SELECT COUNT(*) FROM Products WHERE IsActive = 1) AS TotalActiveProducts,
    (SELECT COUNT(*) FROM Orders WHERE OrderStatus = 'Pending') AS PendingOrders,
    (SELECT COUNT(*) FROM Orders WHERE PaymentStatus = 'Pending') AS PendingPayments,
    (SELECT COUNT(*) FROM Auctions WHERE AuctionStatus = 'Active') AS ActiveAuctions,
    (SELECT COUNT(*) FROM Live_Sessions WHERE SessionStatus = 'Live') AS LiveSessions,
    (SELECT COUNT(*) FROM Reports WHERE ReportStatus = 'Pending') AS PendingReports,
    (SELECT SUM(TotalAmount) FROM Orders WHERE OrderStatus = 'Delivered' AND PaymentStatus = 'Paid') AS TotalRevenue,
    (SELECT COUNT(*) FROM Orders WHERE CAST(CreatedAt AS DATE) = CAST(GETDATE() AS DATE)) AS TodayOrders,
    (SELECT SUM(TotalAmount) FROM Orders WHERE CAST(CreatedAt AS DATE) = CAST(GETDATE() AS DATE)) AS TodayRevenue;
GO

PRINT 'BIDORA Database Views Created Successfully';
GO
