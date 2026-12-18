-- =============================================
-- BIDORA Database Indexes
-- Performance optimization indexes
-- =============================================

USE BIDORA;
GO

-- =============================================
-- Users Table Indexes
-- =============================================
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Users_Email')
    CREATE UNIQUE INDEX IX_Users_Email ON Users(Email);

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Users_IsActive')
    CREATE INDEX IX_Users_IsActive ON Users(IsActive) WHERE IsActive = 1;

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Users_PreferredLanguage')
    CREATE INDEX IX_Users_PreferredLanguage ON Users(PreferredLanguage);

-- =============================================
-- User_Roles Table Indexes
-- =============================================
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_UserRoles_UserID')
    CREATE INDEX IX_UserRoles_UserID ON User_Roles(UserID);

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_UserRoles_RoleID')
    CREATE INDEX IX_UserRoles_RoleID ON User_Roles(RoleID);

-- =============================================
-- Seller_Profiles Table Indexes
-- =============================================
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_SellerProfiles_UserID')
    CREATE UNIQUE INDEX IX_SellerProfiles_UserID ON Seller_Profiles(UserID);

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_SellerProfiles_IsVerified')
    CREATE INDEX IX_SellerProfiles_IsVerified ON Seller_Profiles(IsVerified) WHERE IsVerified = 1;

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_SellerProfiles_Rating')
    CREATE INDEX IX_SellerProfiles_Rating ON Seller_Profiles(Rating DESC);

-- =============================================
-- Products Table Indexes
-- =============================================
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Products_SellerID')
    CREATE INDEX IX_Products_SellerID ON Products(SellerID);

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Products_CategoryID')
    CREATE INDEX IX_Products_CategoryID ON Products(CategoryID);

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Products_IsActive_Stock')
    CREATE INDEX IX_Products_IsActive_Stock ON Products(IsActive, StockQuantity) 
    WHERE IsActive = 1 AND StockQuantity > 0;

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Products_Price')
    CREATE INDEX IX_Products_Price ON Products(Price);

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Products_CreatedAt')
    CREATE INDEX IX_Products_CreatedAt ON Products(CreatedAt DESC);

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Products_Rating')
    CREATE INDEX IX_Products_Rating ON Products(Rating DESC);

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Products_SoldCount')
    CREATE INDEX IX_Products_SoldCount ON Products(SoldCount DESC);

-- Full-text search index for product names and descriptions
IF NOT EXISTS (SELECT * FROM sys.fulltext_catalogs WHERE name = 'ftc_Products')
    CREATE FULLTEXT CATALOG ftc_Products AS DEFAULT;
GO

IF NOT EXISTS (SELECT * FROM sys.fulltext_indexes WHERE object_id = OBJECT_ID('Products'))
BEGIN
    CREATE FULLTEXT INDEX ON Products(ProductName, ProductNameOromoo, Description, DescriptionOromoo)
    KEY INDEX PK__Products ON ftc_Products;
END
GO

-- =============================================
-- Categories Table Indexes
-- =============================================
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Categories_ParentID')
    CREATE INDEX IX_Categories_ParentID ON Categories(ParentCategoryID);

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Categories_IsActive')
    CREATE INDEX IX_Categories_IsActive ON Categories(IsActive) WHERE IsActive = 1;

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Categories_DisplayOrder')
    CREATE INDEX IX_Categories_DisplayOrder ON Categories(DisplayOrder);

-- =============================================
-- Product_Images Table Indexes
-- =============================================
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_ProductImages_ProductID')
    CREATE INDEX IX_ProductImages_ProductID ON Product_Images(ProductID);

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_ProductImages_IsPrimary')
    CREATE INDEX IX_ProductImages_IsPrimary ON Product_Images(ProductID, IsPrimary) 
    WHERE IsPrimary = 1;

-- =============================================
-- Carts Table Indexes
-- =============================================
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Carts_UserID')
    CREATE UNIQUE INDEX IX_Carts_UserID ON Carts(UserID);

-- =============================================
-- Cart_Items Table Indexes
-- =============================================
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_CartItems_CartID')
    CREATE INDEX IX_CartItems_CartID ON Cart_Items(CartID);

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_CartItems_ProductID')
    CREATE INDEX IX_CartItems_ProductID ON Cart_Items(ProductID);

-- =============================================
-- Orders Table Indexes
-- =============================================
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Orders_OrderNumber')
    CREATE UNIQUE INDEX IX_Orders_OrderNumber ON Orders(OrderNumber);

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Orders_UserID')
    CREATE INDEX IX_Orders_UserID ON Orders(UserID);

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Orders_SellerID')
    CREATE INDEX IX_Orders_SellerID ON Orders(SellerID);

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Orders_OrderStatus')
    CREATE INDEX IX_Orders_OrderStatus ON Orders(OrderStatus);

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Orders_PaymentStatus')
    CREATE INDEX IX_Orders_PaymentStatus ON Orders(PaymentStatus);

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Orders_CreatedAt')
    CREATE INDEX IX_Orders_CreatedAt ON Orders(CreatedAt DESC);

-- =============================================
-- Order_Items Table Indexes
-- =============================================
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_OrderItems_OrderID')
    CREATE INDEX IX_OrderItems_OrderID ON Order_Items(OrderID);

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_OrderItems_ProductID')
    CREATE INDEX IX_OrderItems_ProductID ON Order_Items(ProductID);

-- =============================================
-- Payments Table Indexes
-- =============================================
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Payments_OrderID')
    CREATE INDEX IX_Payments_OrderID ON Payments(OrderID);

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Payments_TransactionReference')
    CREATE UNIQUE INDEX IX_Payments_TransactionReference ON Payments(TransactionReference) 
    WHERE TransactionReference IS NOT NULL;

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Payments_PaymentStatus')
    CREATE INDEX IX_Payments_PaymentStatus ON Payments(PaymentStatus);

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Payments_PaymentDate')
    CREATE INDEX IX_Payments_PaymentDate ON Payments(PaymentDate DESC);

-- =============================================
-- Auctions Table Indexes
-- =============================================
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Auctions_ProductID')
    CREATE UNIQUE INDEX IX_Auctions_ProductID ON Auctions(ProductID);

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Auctions_SellerID')
    CREATE INDEX IX_Auctions_SellerID ON Auctions(SellerID);

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Auctions_Status')
    CREATE INDEX IX_Auctions_Status ON Auctions(AuctionStatus);

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Auctions_StartTime')
    CREATE INDEX IX_Auctions_StartTime ON Auctions(StartTime);

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Auctions_EndTime')
    CREATE INDEX IX_Auctions_EndTime ON Auctions(EndTime);

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Auctions_WinnerUserID')
    CREATE INDEX IX_Auctions_WinnerUserID ON Auctions(WinnerUserID);

-- =============================================
-- Bids Table Indexes
-- =============================================
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Bids_AuctionID')
    CREATE INDEX IX_Bids_AuctionID ON Bids(AuctionID);

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Bids_UserID')
    CREATE INDEX IX_Bids_UserID ON Bids(UserID);

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Bids_BidStatus')
    CREATE INDEX IX_Bids_BidStatus ON Bids(BidStatus);

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Bids_BidTime')
    CREATE INDEX IX_Bids_BidTime ON Bids(BidTime DESC);

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Bids_Amount_Time')
    CREATE INDEX IX_Bids_Amount_Time ON Bids(AuctionID, BidAmount DESC, BidTime ASC);

-- =============================================
-- Live_Sessions Table Indexes
-- =============================================
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_LiveSessions_SellerID')
    CREATE INDEX IX_LiveSessions_SellerID ON Live_Sessions(SellerID);

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_LiveSessions_Status')
    CREATE INDEX IX_LiveSessions_Status ON Live_Sessions(SessionStatus);

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_LiveSessions_ScheduledStartTime')
    CREATE INDEX IX_LiveSessions_ScheduledStartTime ON Live_Sessions(ScheduledStartTime DESC);

-- =============================================
-- Live_Session_Products Table Indexes
-- =============================================
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_LiveSessionProducts_SessionID')
    CREATE INDEX IX_LiveSessionProducts_SessionID ON Live_Session_Products(SessionID);

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_LiveSessionProducts_ProductID')
    CREATE INDEX IX_LiveSessionProducts_ProductID ON Live_Session_Products(ProductID);

-- =============================================
-- Messages Table Indexes
-- =============================================
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Messages_SenderID')
    CREATE INDEX IX_Messages_SenderID ON Messages(SenderID);

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Messages_ReceiverID')
    CREATE INDEX IX_Messages_ReceiverID ON Messages(ReceiverID);

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Messages_ProductID')
    CREATE INDEX IX_Messages_ProductID ON Messages(ProductID);

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Messages_IsRead')
    CREATE INDEX IX_Messages_IsRead ON Messages(ReceiverID, IsRead) WHERE IsRead = 0;

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Messages_CreatedAt')
    CREATE INDEX IX_Messages_CreatedAt ON Messages(CreatedAt DESC);

-- =============================================
-- Deliveries Table Indexes
-- =============================================
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Deliveries_OrderID')
    CREATE UNIQUE INDEX IX_Deliveries_OrderID ON Deliveries(OrderID);

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Deliveries_TrackingNumber')
    CREATE INDEX IX_Deliveries_TrackingNumber ON Deliveries(TrackingNumber) 
    WHERE TrackingNumber IS NOT NULL;

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Deliveries_Status')
    CREATE INDEX IX_Deliveries_Status ON Deliveries(DeliveryStatus);

-- =============================================
-- Reviews Table Indexes
-- =============================================
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Reviews_ProductID')
    CREATE INDEX IX_Reviews_ProductID ON Reviews(ProductID);

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Reviews_OrderID')
    CREATE INDEX IX_Reviews_OrderID ON Reviews(OrderID);

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Reviews_UserID')
    CREATE INDEX IX_Reviews_UserID ON Reviews(UserID);

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Reviews_SellerID')
    CREATE INDEX IX_Reviews_SellerID ON Reviews(SellerID);

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Reviews_IsApproved')
    CREATE INDEX IX_Reviews_IsApproved ON Reviews(IsApproved) WHERE IsApproved = 1;

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Reviews_CreatedAt')
    CREATE INDEX IX_Reviews_CreatedAt ON Reviews(CreatedAt DESC);

-- =============================================
-- Notifications Table Indexes
-- =============================================
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Notifications_UserID')
    CREATE INDEX IX_Notifications_UserID ON Notifications(UserID);

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Notifications_IsRead')
    CREATE INDEX IX_Notifications_IsRead ON Notifications(UserID, IsRead) WHERE IsRead = 0;

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Notifications_Type')
    CREATE INDEX IX_Notifications_Type ON Notifications(NotificationType);

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Notifications_CreatedAt')
    CREATE INDEX IX_Notifications_CreatedAt ON Notifications(CreatedAt DESC);

-- =============================================
-- Reports Table Indexes
-- =============================================
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Reports_ReporterID')
    CREATE INDEX IX_Reports_ReporterID ON Reports(ReporterID);

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Reports_Status')
    CREATE INDEX IX_Reports_Status ON Reports(ReportStatus);

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Reports_Type')
    CREATE INDEX IX_Reports_Type ON Reports(ReportType);

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Reports_Entity')
    CREATE INDEX IX_Reports_Entity ON Reports(ReportedEntityType, ReportedEntityID);

-- =============================================
-- Admin_Logs Table Indexes
-- =============================================
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_AdminLogs_AdminID')
    CREATE INDEX IX_AdminLogs_AdminID ON Admin_Logs(AdminID);

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_AdminLogs_ActionType')
    CREATE INDEX IX_AdminLogs_ActionType ON Admin_Logs(ActionType);

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_AdminLogs_CreatedAt')
    CREATE INDEX IX_AdminLogs_CreatedAt ON Admin_Logs(CreatedAt DESC);

-- =============================================
-- Wishlist Table Indexes
-- =============================================
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Wishlist_UserID')
    CREATE INDEX IX_Wishlist_UserID ON Wishlist(UserID);

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Wishlist_ProductID')
    CREATE INDEX IX_Wishlist_ProductID ON Wishlist(ProductID);

-- =============================================
-- Product_Views Table Indexes
-- =============================================
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_ProductViews_ProductID')
    CREATE INDEX IX_ProductViews_ProductID ON Product_Views(ProductID);

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_ProductViews_UserID')
    CREATE INDEX IX_ProductViews_UserID ON Product_Views(UserID);

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_ProductViews_ViewedAt')
    CREATE INDEX IX_ProductViews_ViewedAt ON Product_Views(ViewedAt DESC);

-- =============================================
-- System_Settings Table Indexes
-- =============================================
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_SystemSettings_SettingKey')
    CREATE UNIQUE INDEX IX_SystemSettings_SettingKey ON System_Settings(SettingKey);

PRINT 'BIDORA Database Indexes Created Successfully';
GO
