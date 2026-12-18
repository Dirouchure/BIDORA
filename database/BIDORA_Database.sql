-- =============================================
-- BIDORA Database Schema
-- Bilingual Online Marketplace System
-- Version: 1.0
-- Database: SQL Server / Azure SQL Database
-- =============================================

USE master;
GO

-- Create Database
IF NOT EXISTS (SELECT name FROM sys.databases WHERE name = 'BIDORA')
BEGIN
    CREATE DATABASE BIDORA;
END
GO

USE BIDORA;
GO

-- =============================================
-- TABLE: Roles
-- Purpose: Store user role types
-- =============================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Roles')
BEGIN
    CREATE TABLE Roles (
        RoleID INT PRIMARY KEY IDENTITY(1,1),
        RoleName NVARCHAR(50) NOT NULL UNIQUE,
        RoleNameOromoo NVARCHAR(50),
        Description NVARCHAR(255),
        CreatedAt DATETIME2 DEFAULT GETDATE()
    );
END
GO

-- =============================================
-- TABLE: Users
-- Purpose: Store user account information
-- =============================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Users')
BEGIN
    CREATE TABLE Users (
        UserID INT PRIMARY KEY IDENTITY(1,1),
        Email NVARCHAR(255) NOT NULL UNIQUE,
        PasswordHash NVARCHAR(255) NOT NULL,
        FirstName NVARCHAR(100) NOT NULL,
        LastName NVARCHAR(100) NOT NULL,
        PhoneNumber NVARCHAR(20),
        PreferredLanguage NVARCHAR(10) DEFAULT 'en', -- 'en' or 'om' (Oromoo)
        IsActive BIT DEFAULT 1,
        IsEmailVerified BIT DEFAULT 0,
        EmailVerificationToken NVARCHAR(255),
        PasswordResetToken NVARCHAR(255),
        PasswordResetExpiry DATETIME2,
        CreatedAt DATETIME2 DEFAULT GETDATE(),
        UpdatedAt DATETIME2 DEFAULT GETDATE(),
        LastLoginAt DATETIME2
    );
END
GO

-- =============================================
-- TABLE: User_Roles
-- Purpose: Many-to-many relationship between Users and Roles
-- =============================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'User_Roles')
BEGIN
    CREATE TABLE User_Roles (
        UserRoleID INT PRIMARY KEY IDENTITY(1,1),
        UserID INT NOT NULL,
        RoleID INT NOT NULL,
        AssignedAt DATETIME2 DEFAULT GETDATE(),
        AssignedBy INT,
        CONSTRAINT FK_UserRoles_User FOREIGN KEY (UserID) REFERENCES Users(UserID) ON DELETE CASCADE,
        CONSTRAINT FK_UserRoles_Role FOREIGN KEY (RoleID) REFERENCES Roles(RoleID),
        CONSTRAINT UQ_User_Role UNIQUE(UserID, RoleID)
    );
END
GO

-- =============================================
-- TABLE: Seller_Profiles
-- Purpose: Store seller-specific information
-- =============================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Seller_Profiles')
BEGIN
    CREATE TABLE Seller_Profiles (
        SellerID INT PRIMARY KEY IDENTITY(1,1),
        UserID INT NOT NULL UNIQUE,
        BusinessName NVARCHAR(255) NOT NULL,
        BusinessNameOromoo NVARCHAR(255),
        BusinessDescription NVARCHAR(MAX),
        BusinessDescriptionOromoo NVARCHAR(MAX),
        BusinessLicense NVARCHAR(100),
        TaxID NVARCHAR(50),
        Address NVARCHAR(500),
        City NVARCHAR(100),
        Region NVARCHAR(100),
        Country NVARCHAR(100) DEFAULT 'Ethiopia',
        PostalCode NVARCHAR(20),
        BankAccountName NVARCHAR(255),
        BankAccountNumber NVARCHAR(50),
        BankName NVARCHAR(100),
        IsVerified BIT DEFAULT 0,
        VerificationStatus NVARCHAR(20) DEFAULT 'Pending', -- Pending, Approved, Rejected
        VerifiedAt DATETIME2,
        VerifiedBy INT,
        Rating DECIMAL(3,2) DEFAULT 0.00,
        TotalSales INT DEFAULT 0,
        TotalRevenue DECIMAL(18,2) DEFAULT 0.00,
        CreatedAt DATETIME2 DEFAULT GETDATE(),
        UpdatedAt DATETIME2 DEFAULT GETDATE(),
        CONSTRAINT FK_SellerProfile_User FOREIGN KEY (UserID) REFERENCES Users(UserID) ON DELETE CASCADE
    );
END
GO

-- =============================================
-- TABLE: Categories
-- Purpose: Store product categories
-- =============================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Categories')
BEGIN
    CREATE TABLE Categories (
        CategoryID INT PRIMARY KEY IDENTITY(1,1),
        CategoryName NVARCHAR(100) NOT NULL,
        CategoryNameOromoo NVARCHAR(100),
        Description NVARCHAR(500),
        DescriptionOromoo NVARCHAR(500),
        ParentCategoryID INT NULL,
        IconURL NVARCHAR(500),
        IsActive BIT DEFAULT 1,
        DisplayOrder INT DEFAULT 0,
        CreatedAt DATETIME2 DEFAULT GETDATE(),
        UpdatedAt DATETIME2 DEFAULT GETDATE(),
        CONSTRAINT FK_Category_Parent FOREIGN KEY (ParentCategoryID) REFERENCES Categories(CategoryID)
    );
END
GO

-- =============================================
-- TABLE: Products
-- Purpose: Store product listings
-- =============================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Products')
BEGIN
    CREATE TABLE Products (
        ProductID INT PRIMARY KEY IDENTITY(1,1),
        SellerID INT NOT NULL,
        CategoryID INT NOT NULL,
        ProductName NVARCHAR(255) NOT NULL,
        ProductNameOromoo NVARCHAR(255),
        Description NVARCHAR(MAX),
        DescriptionOromoo NVARCHAR(MAX),
        Price DECIMAL(18,2) NOT NULL,
        Currency NVARCHAR(3) DEFAULT 'ETB',
        StockQuantity INT DEFAULT 0,
        SKU NVARCHAR(100),
        Brand NVARCHAR(100),
        Condition NVARCHAR(20) DEFAULT 'New', -- New, Used, Refurbished
        Weight DECIMAL(10,2), -- in kg
        Dimensions NVARCHAR(100), -- LxWxH in cm
        IsActive BIT DEFAULT 1,
        IsFeatured BIT DEFAULT 0,
        ViewCount INT DEFAULT 0,
        SoldCount INT DEFAULT 0,
        Rating DECIMAL(3,2) DEFAULT 0.00,
        ReviewCount INT DEFAULT 0,
        CreatedAt DATETIME2 DEFAULT GETDATE(),
        UpdatedAt DATETIME2 DEFAULT GETDATE(),
        CONSTRAINT FK_Product_Seller FOREIGN KEY (SellerID) REFERENCES Seller_Profiles(SellerID),
        CONSTRAINT FK_Product_Category FOREIGN KEY (CategoryID) REFERENCES Categories(CategoryID)
    );
END
GO

-- =============================================
-- TABLE: Product_Images
-- Purpose: Store product image references
-- =============================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Product_Images')
BEGIN
    CREATE TABLE Product_Images (
        ImageID INT PRIMARY KEY IDENTITY(1,1),
        ProductID INT NOT NULL,
        ImageURL NVARCHAR(500) NOT NULL,
        ImageOrder INT DEFAULT 0,
        IsPrimary BIT DEFAULT 0,
        AltText NVARCHAR(255),
        AltTextOromoo NVARCHAR(255),
        UploadedAt DATETIME2 DEFAULT GETDATE(),
        CONSTRAINT FK_ProductImage_Product FOREIGN KEY (ProductID) REFERENCES Products(ProductID) ON DELETE CASCADE
    );
END
GO

-- =============================================
-- TABLE: Carts
-- Purpose: Store shopping cart information
-- =============================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Carts')
BEGIN
    CREATE TABLE Carts (
        CartID INT PRIMARY KEY IDENTITY(1,1),
        UserID INT NOT NULL UNIQUE,
        CreatedAt DATETIME2 DEFAULT GETDATE(),
        UpdatedAt DATETIME2 DEFAULT GETDATE(),
        CONSTRAINT FK_Cart_User FOREIGN KEY (UserID) REFERENCES Users(UserID) ON DELETE CASCADE
    );
END
GO

-- =============================================
-- TABLE: Cart_Items
-- Purpose: Store products in shopping carts
-- =============================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Cart_Items')
BEGIN
    CREATE TABLE Cart_Items (
        CartItemID INT PRIMARY KEY IDENTITY(1,1),
        CartID INT NOT NULL,
        ProductID INT NOT NULL,
        Quantity INT NOT NULL DEFAULT 1,
        AddedAt DATETIME2 DEFAULT GETDATE(),
        CONSTRAINT FK_CartItem_Cart FOREIGN KEY (CartID) REFERENCES Carts(CartID) ON DELETE CASCADE,
        CONSTRAINT FK_CartItem_Product FOREIGN KEY (ProductID) REFERENCES Products(ProductID),
        CONSTRAINT UQ_Cart_Product UNIQUE(CartID, ProductID),
        CONSTRAINT CHK_CartItem_Quantity CHECK (Quantity > 0)
    );
END
GO

-- =============================================
-- TABLE: Orders
-- Purpose: Store purchase orders
-- =============================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Orders')
BEGIN
    CREATE TABLE Orders (
        OrderID INT PRIMARY KEY IDENTITY(1,1),
        OrderNumber NVARCHAR(50) NOT NULL UNIQUE,
        UserID INT NOT NULL,
        SellerID INT NOT NULL,
        TotalAmount DECIMAL(18,2) NOT NULL,
        Currency NVARCHAR(3) DEFAULT 'ETB',
        OrderStatus NVARCHAR(50) DEFAULT 'Pending', -- Pending, Confirmed, Processing, Shipped, Delivered, Cancelled, Refunded
        PaymentStatus NVARCHAR(50) DEFAULT 'Pending', -- Pending, Paid, Failed, Refunded
        DeliveryAddress NVARCHAR(MAX) NOT NULL,
        DeliveryCity NVARCHAR(100),
        DeliveryRegion NVARCHAR(100),
        DeliveryPhone NVARCHAR(20),
        SpecialInstructions NVARCHAR(MAX),
        OrderType NVARCHAR(20) DEFAULT 'Regular', -- Regular, Auction, Live
        CreatedAt DATETIME2 DEFAULT GETDATE(),
        UpdatedAt DATETIME2 DEFAULT GETDATE(),
        ConfirmedAt DATETIME2,
        ShippedAt DATETIME2,
        DeliveredAt DATETIME2,
        CancelledAt DATETIME2,
        CancellationReason NVARCHAR(MAX),
        CONSTRAINT FK_Order_User FOREIGN KEY (UserID) REFERENCES Users(UserID),
        CONSTRAINT FK_Order_Seller FOREIGN KEY (SellerID) REFERENCES Seller_Profiles(SellerID)
    );
END
GO

-- =============================================
-- TABLE: Order_Items
-- Purpose: Store products in orders
-- =============================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Order_Items')
BEGIN
    CREATE TABLE Order_Items (
        OrderItemID INT PRIMARY KEY IDENTITY(1,1),
        OrderID INT NOT NULL,
        ProductID INT NOT NULL,
        ProductName NVARCHAR(255) NOT NULL,
        Quantity INT NOT NULL,
        UnitPrice DECIMAL(18,2) NOT NULL,
        SubTotal DECIMAL(18,2) NOT NULL,
        CONSTRAINT FK_OrderItem_Order FOREIGN KEY (OrderID) REFERENCES Orders(OrderID) ON DELETE CASCADE,
        CONSTRAINT FK_OrderItem_Product FOREIGN KEY (ProductID) REFERENCES Products(ProductID),
        CONSTRAINT CHK_OrderItem_Quantity CHECK (Quantity > 0),
        CONSTRAINT CHK_OrderItem_Price CHECK (UnitPrice >= 0)
    );
END
GO

-- =============================================
-- TABLE: Payments
-- Purpose: Store payment transaction records
-- =============================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Payments')
BEGIN
    CREATE TABLE Payments (
        PaymentID INT PRIMARY KEY IDENTITY(1,1),
        OrderID INT NOT NULL,
        TransactionReference NVARCHAR(255) UNIQUE,
        PaymentMethod NVARCHAR(50) NOT NULL, -- Telebirr, CBE, Bank Transfer, etc.
        PaymentProvider NVARCHAR(100),
        Amount DECIMAL(18,2) NOT NULL,
        Currency NVARCHAR(3) DEFAULT 'ETB',
        PaymentStatus NVARCHAR(50) DEFAULT 'Pending', -- Pending, Completed, Failed, Refunded
        PaymentDate DATETIME2,
        ProviderResponse NVARCHAR(MAX), -- JSON response from payment provider
        ProviderTransactionID NVARCHAR(255),
        FailureReason NVARCHAR(MAX),
        RefundAmount DECIMAL(18,2),
        RefundedAt DATETIME2,
        CreatedAt DATETIME2 DEFAULT GETDATE(),
        UpdatedAt DATETIME2 DEFAULT GETDATE(),
        CONSTRAINT FK_Payment_Order FOREIGN KEY (OrderID) REFERENCES Orders(OrderID)
    );
END
GO

-- =============================================
-- TABLE: Auctions
-- Purpose: Store auction listing details
-- =============================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Auctions')
BEGIN
    CREATE TABLE Auctions (
        AuctionID INT PRIMARY KEY IDENTITY(1,1),
        ProductID INT NOT NULL UNIQUE,
        SellerID INT NOT NULL,
        StartingPrice DECIMAL(18,2) NOT NULL,
        ReservePrice DECIMAL(18,2), -- Minimum acceptable price
        CurrentBid DECIMAL(18,2),
        MinimumBidIncrement DECIMAL(18,2) DEFAULT 10.00,
        Currency NVARCHAR(3) DEFAULT 'ETB',
        StartTime DATETIME2 NOT NULL,
        EndTime DATETIME2 NOT NULL,
        AuctionStatus NVARCHAR(20) DEFAULT 'Scheduled', -- Scheduled, Active, Closed, Cancelled
        WinnerUserID INT,
        WinningBid DECIMAL(18,2),
        TotalBids INT DEFAULT 0,
        ViewCount INT DEFAULT 0,
        BuyNowPrice DECIMAL(18,2), -- Optional instant buy price
        IsReserveMet BIT DEFAULT 0,
        CreatedAt DATETIME2 DEFAULT GETDATE(),
        UpdatedAt DATETIME2 DEFAULT GETDATE(),
        ClosedAt DATETIME2,
        CONSTRAINT FK_Auction_Product FOREIGN KEY (ProductID) REFERENCES Products(ProductID),
        CONSTRAINT FK_Auction_Seller FOREIGN KEY (SellerID) REFERENCES Seller_Profiles(SellerID),
        CONSTRAINT FK_Auction_Winner FOREIGN KEY (WinnerUserID) REFERENCES Users(UserID),
        CONSTRAINT CHK_Auction_Times CHECK (EndTime > StartTime),
        CONSTRAINT CHK_Auction_Prices CHECK (StartingPrice > 0)
    );
END
GO

-- =============================================
-- TABLE: Bids
-- Purpose: Store auction bids
-- =============================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Bids')
BEGIN
    CREATE TABLE Bids (
        BidID INT PRIMARY KEY IDENTITY(1,1),
        AuctionID INT NOT NULL,
        UserID INT NOT NULL,
        BidAmount DECIMAL(18,2) NOT NULL,
        BidStatus NVARCHAR(20) DEFAULT 'Active', -- Active, Outbid, Won, Lost
        IsAutoBid BIT DEFAULT 0,
        MaxAutoBidAmount DECIMAL(18,2),
        BidTime DATETIME2 DEFAULT GETDATE(),
        IPAddress NVARCHAR(50),
        CONSTRAINT FK_Bid_Auction FOREIGN KEY (AuctionID) REFERENCES Auctions(AuctionID),
        CONSTRAINT FK_Bid_User FOREIGN KEY (UserID) REFERENCES Users(UserID),
        CONSTRAINT CHK_Bid_Amount CHECK (BidAmount > 0)
    );
END
GO

-- =============================================
-- TABLE: Live_Sessions
-- Purpose: Store live shopping session information
-- =============================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Live_Sessions')
BEGIN
    CREATE TABLE Live_Sessions (
        SessionID INT PRIMARY KEY IDENTITY(1,1),
        SellerID INT NOT NULL,
        Title NVARCHAR(255) NOT NULL,
        TitleOromoo NVARCHAR(255),
        Description NVARCHAR(MAX),
        DescriptionOromoo NVARCHAR(MAX),
        ThumbnailURL NVARCHAR(500),
        StreamURL NVARCHAR(500), -- URL for live stream
        StreamKey NVARCHAR(255), -- Streaming key for broadcasting
        ScheduledStartTime DATETIME2 NOT NULL,
        ScheduledEndTime DATETIME2,
        ActualStartTime DATETIME2,
        ActualEndTime DATETIME2,
        SessionStatus NVARCHAR(20) DEFAULT 'Scheduled', -- Scheduled, Live, Ended, Cancelled
        ViewerCount INT DEFAULT 0,
        PeakViewerCount INT DEFAULT 0,
        TotalViews INT DEFAULT 0,
        IsRecorded BIT DEFAULT 0,
        RecordingURL NVARCHAR(500),
        CreatedAt DATETIME2 DEFAULT GETDATE(),
        UpdatedAt DATETIME2 DEFAULT GETDATE(),
        CONSTRAINT FK_LiveSession_Seller FOREIGN KEY (SellerID) REFERENCES Seller_Profiles(SellerID)
    );
END
GO

-- =============================================
-- TABLE: Live_Session_Products
-- Purpose: Link products featured in live sessions
-- =============================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Live_Session_Products')
BEGIN
    CREATE TABLE Live_Session_Products (
        SessionProductID INT PRIMARY KEY IDENTITY(1,1),
        SessionID INT NOT NULL,
        ProductID INT NOT NULL,
        DisplayOrder INT DEFAULT 0,
        SpecialPrice DECIMAL(18,2), -- Special price during live session
        IsHighlighted BIT DEFAULT 0,
        AddedAt DATETIME2 DEFAULT GETDATE(),
        CONSTRAINT FK_SessionProduct_Session FOREIGN KEY (SessionID) REFERENCES Live_Sessions(SessionID) ON DELETE CASCADE,
        CONSTRAINT FK_SessionProduct_Product FOREIGN KEY (ProductID) REFERENCES Products(ProductID),
        CONSTRAINT UQ_Session_Product UNIQUE(SessionID, ProductID)
    );
END
GO

-- =============================================
-- TABLE: Messages
-- Purpose: Store buyer-seller communication
-- =============================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Messages')
BEGIN
    CREATE TABLE Messages (
        MessageID INT PRIMARY KEY IDENTITY(1,1),
        SenderID INT NOT NULL,
        ReceiverID INT NOT NULL,
        ProductID INT,
        Subject NVARCHAR(255),
        MessageText NVARCHAR(MAX) NOT NULL,
        IsRead BIT DEFAULT 0,
        ReadAt DATETIME2,
        ParentMessageID INT, -- For threading/replies
        CreatedAt DATETIME2 DEFAULT GETDATE(),
        CONSTRAINT FK_Message_Sender FOREIGN KEY (SenderID) REFERENCES Users(UserID),
        CONSTRAINT FK_Message_Receiver FOREIGN KEY (ReceiverID) REFERENCES Users(UserID),
        CONSTRAINT FK_Message_Product FOREIGN KEY (ProductID) REFERENCES Products(ProductID),
        CONSTRAINT FK_Message_Parent FOREIGN KEY (ParentMessageID) REFERENCES Messages(MessageID)
    );
END
GO

-- =============================================
-- TABLE: Deliveries
-- Purpose: Store delivery information and tracking
-- =============================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Deliveries')
BEGIN
    CREATE TABLE Deliveries (
        DeliveryID INT PRIMARY KEY IDENTITY(1,1),
        OrderID INT NOT NULL UNIQUE,
        DeliveryMethod NVARCHAR(50) NOT NULL, -- Seller Delivery, Third-Party Courier, Pickup
        DeliveryProvider NVARCHAR(100), -- Name of delivery company
        TrackingNumber NVARCHAR(100),
        EstimatedDeliveryDate DATETIME2,
        ActualDeliveryDate DATETIME2,
        DeliveryStatus NVARCHAR(50) DEFAULT 'Pending', -- Pending, Preparing, Shipped, In Transit, Out for Delivery, Delivered, Failed
        DeliveryFee DECIMAL(18,2) DEFAULT 0.00,
        DeliveryAddress NVARCHAR(MAX),
        DeliveryNotes NVARCHAR(MAX),
        CourierName NVARCHAR(100),
        CourierPhone NVARCHAR(20),
        ProofOfDelivery NVARCHAR(500), -- Image or document URL
        RecipientName NVARCHAR(255),
        RecipientSignature NVARCHAR(500), -- Signature image URL
        CreatedAt DATETIME2 DEFAULT GETDATE(),
        UpdatedAt DATETIME2 DEFAULT GETDATE(),
        CONSTRAINT FK_Delivery_Order FOREIGN KEY (OrderID) REFERENCES Orders(OrderID)
    );
END
GO

-- =============================================
-- TABLE: Reviews
-- Purpose: Store product and seller reviews
-- =============================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Reviews')
BEGIN
    CREATE TABLE Reviews (
        ReviewID INT PRIMARY KEY IDENTITY(1,1),
        ProductID INT NOT NULL,
        OrderID INT NOT NULL,
        UserID INT NOT NULL,
        SellerID INT NOT NULL,
        ProductRating INT NOT NULL, -- 1-5 stars
        SellerRating INT NOT NULL, -- 1-5 stars
        ReviewTitle NVARCHAR(255),
        ReviewText NVARCHAR(MAX),
        IsVerifiedPurchase BIT DEFAULT 1,
        IsApproved BIT DEFAULT 1,
        ApprovedBy INT,
        ApprovedAt DATETIME2,
        HelpfulCount INT DEFAULT 0,
        ReportCount INT DEFAULT 0,
        SellerResponse NVARCHAR(MAX),
        SellerResponseDate DATETIME2,
        CreatedAt DATETIME2 DEFAULT GETDATE(),
        UpdatedAt DATETIME2 DEFAULT GETDATE(),
        CONSTRAINT FK_Review_Product FOREIGN KEY (ProductID) REFERENCES Products(ProductID),
        CONSTRAINT FK_Review_Order FOREIGN KEY (OrderID) REFERENCES Orders(OrderID),
        CONSTRAINT FK_Review_User FOREIGN KEY (UserID) REFERENCES Users(UserID),
        CONSTRAINT FK_Review_Seller FOREIGN KEY (SellerID) REFERENCES Seller_Profiles(SellerID),
        CONSTRAINT CHK_Review_ProductRating CHECK (ProductRating BETWEEN 1 AND 5),
        CONSTRAINT CHK_Review_SellerRating CHECK (SellerRating BETWEEN 1 AND 5),
        CONSTRAINT UQ_User_Order_Review UNIQUE(UserID, OrderID)
    );
END
GO

-- =============================================
-- TABLE: Notifications
-- Purpose: Store user notifications
-- =============================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Notifications')
BEGIN
    CREATE TABLE Notifications (
        NotificationID INT PRIMARY KEY IDENTITY(1,1),
        UserID INT NOT NULL,
        NotificationType NVARCHAR(50) NOT NULL, -- Order, Payment, Delivery, Message, Auction, Live, System
        Title NVARCHAR(255) NOT NULL,
        TitleOromoo NVARCHAR(255),
        Message NVARCHAR(MAX) NOT NULL,
        MessageOromoo NVARCHAR(MAX),
        RelatedEntityType NVARCHAR(50), -- Order, Product, Auction, LiveSession, Message
        RelatedEntityID INT,
        IsRead BIT DEFAULT 0,
        ReadAt DATETIME2,
        ActionURL NVARCHAR(500),
        Priority NVARCHAR(20) DEFAULT 'Normal', -- Low, Normal, High, Urgent
        CreatedAt DATETIME2 DEFAULT GETDATE(),
        ExpiresAt DATETIME2,
        CONSTRAINT FK_Notification_User FOREIGN KEY (UserID) REFERENCES Users(UserID) ON DELETE CASCADE
    );
END
GO

-- =============================================
-- TABLE: Reports
-- Purpose: Store reported content and complaints
-- =============================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Reports')
BEGIN
    CREATE TABLE Reports (
        ReportID INT PRIMARY KEY IDENTITY(1,1),
        ReporterID INT NOT NULL,
        ReportType NVARCHAR(50) NOT NULL, -- Product, Review, Seller, User, Message
        ReportedEntityType NVARCHAR(50) NOT NULL,
        ReportedEntityID INT NOT NULL,
        ReportReason NVARCHAR(100) NOT NULL, -- Inappropriate Content, Fake Product, Scam, etc.
        ReportDescription NVARCHAR(MAX),
        ReportStatus NVARCHAR(20) DEFAULT 'Pending', -- Pending, UnderReview, Resolved, Dismissed
        ReviewedBy INT,
        ReviewedAt DATETIME2,
        AdminNotes NVARCHAR(MAX),
        ActionTaken NVARCHAR(MAX),
        CreatedAt DATETIME2 DEFAULT GETDATE(),
        UpdatedAt DATETIME2 DEFAULT GETDATE(),
        CONSTRAINT FK_Report_Reporter FOREIGN KEY (ReporterID) REFERENCES Users(UserID),
        CONSTRAINT FK_Report_Reviewer FOREIGN KEY (ReviewedBy) REFERENCES Users(UserID)
    );
END
GO

-- =============================================
-- TABLE: Admin_Logs
-- Purpose: Store administrative activity records
-- =============================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Admin_Logs')
BEGIN
    CREATE TABLE Admin_Logs (
        LogID INT PRIMARY KEY IDENTITY(1,1),
        AdminID INT NOT NULL,
        ActionType NVARCHAR(100) NOT NULL, -- UserManagement, ContentModeration, SystemConfig, etc.
        ActionDescription NVARCHAR(MAX) NOT NULL,
        EntityType NVARCHAR(50), -- User, Product, Category, Order, etc.
        EntityID INT,
        OldValue NVARCHAR(MAX), -- JSON of old values
        NewValue NVARCHAR(MAX), -- JSON of new values
        IPAddress NVARCHAR(50),
        UserAgent NVARCHAR(500),
        CreatedAt DATETIME2 DEFAULT GETDATE(),
        CONSTRAINT FK_AdminLog_Admin FOREIGN KEY (AdminID) REFERENCES Users(UserID)
    );
END
GO

-- =============================================
-- TABLE: Wishlist
-- Purpose: Store user wishlists
-- =============================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Wishlist')
BEGIN
    CREATE TABLE Wishlist (
        WishlistID INT PRIMARY KEY IDENTITY(1,1),
        UserID INT NOT NULL,
        ProductID INT NOT NULL,
        AddedAt DATETIME2 DEFAULT GETDATE(),
        Notes NVARCHAR(500),
        CONSTRAINT FK_Wishlist_User FOREIGN KEY (UserID) REFERENCES Users(UserID) ON DELETE CASCADE,
        CONSTRAINT FK_Wishlist_Product FOREIGN KEY (ProductID) REFERENCES Products(ProductID),
        CONSTRAINT UQ_User_Wishlist_Product UNIQUE(UserID, ProductID)
    );
END
GO

-- =============================================
-- TABLE: Product_Views
-- Purpose: Track product view history
-- =============================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Product_Views')
BEGIN
    CREATE TABLE Product_Views (
        ViewID INT PRIMARY KEY IDENTITY(1,1),
        ProductID INT NOT NULL,
        UserID INT, -- NULL for guest users
        ViewedAt DATETIME2 DEFAULT GETDATE(),
        IPAddress NVARCHAR(50),
        UserAgent NVARCHAR(500),
        CONSTRAINT FK_ProductView_Product FOREIGN KEY (ProductID) REFERENCES Products(ProductID) ON DELETE CASCADE,
        CONSTRAINT FK_ProductView_User FOREIGN KEY (UserID) REFERENCES Users(UserID)
    );
END
GO

-- =============================================
-- TABLE: System_Settings
-- Purpose: Store system configuration
-- =============================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'System_Settings')
BEGIN
    CREATE TABLE System_Settings (
        SettingID INT PRIMARY KEY IDENTITY(1,1),
        SettingKey NVARCHAR(100) NOT NULL UNIQUE,
        SettingValue NVARCHAR(MAX),
        SettingType NVARCHAR(50) DEFAULT 'String', -- String, Number, Boolean, JSON
        Description NVARCHAR(500),
        IsEditable BIT DEFAULT 1,
        UpdatedBy INT,
        UpdatedAt DATETIME2 DEFAULT GETDATE(),
        CreatedAt DATETIME2 DEFAULT GETDATE(),
        CONSTRAINT FK_SystemSetting_UpdatedBy FOREIGN KEY (UpdatedBy) REFERENCES Users(UserID)
    );
END
GO

PRINT 'BIDORA Database Schema Created Successfully';
GO
