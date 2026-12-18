/*
==================================================
BIDORA Database - Create Tables WITHOUT Foreign Keys
==================================================
Run this FIRST to create all tables
Then run FIX_Foreign_Keys.sql to add relationships
==================================================
*/

USE BIDORA;
GO

PRINT 'Creating tables without foreign keys...';
GO

-- =============================================
-- TABLE: Roles
-- =============================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Roles')
BEGIN
    CREATE TABLE Roles (
        RoleID INT PRIMARY KEY IDENTITY(1,1),
        RoleName NVARCHAR(50) NOT NULL UNIQUE,
        RoleNameOromoo NVARCHAR(50),
        Description NVARCHAR(255),
        DescriptionOromoo NVARCHAR(255),
        CreatedAt DATETIME2 DEFAULT GETDATE()
    );
    PRINT '✓ Created Roles table';
END
GO

-- =============================================
-- TABLE: Users
-- =============================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Users')
BEGIN
    CREATE TABLE Users (
        UserID INT PRIMARY KEY IDENTITY(1,1),
        Email NVARCHAR(255) NOT NULL UNIQUE,
        PasswordHash NVARCHAR(255) NOT NULL,
        FullName NVARCHAR(255) NOT NULL,
        PhoneNumber NVARCHAR(20),
        RoleID INT NOT NULL,
        PreferredLanguage NVARCHAR(5) DEFAULT 'en',
        ProfilePicture NVARCHAR(500),
        IsActive BIT DEFAULT 1,
        IsVerified BIT DEFAULT 0,
        EmailVerifiedAt DATETIME2,
        LastLoginAt DATETIME2,
        CreatedAt DATETIME2 DEFAULT GETDATE(),
        UpdatedAt DATETIME2 DEFAULT GETDATE()
    );
    PRINT '✓ Created Users table';
END
GO

-- =============================================
-- TABLE: Seller_Profiles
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
        VerificationStatus NVARCHAR(20) DEFAULT 'Pending',
        VerifiedAt DATETIME2,
        VerifiedBy INT,
        Rating DECIMAL(3,2) DEFAULT 0.00,
        TotalSales INT DEFAULT 0,
        TotalRevenue DECIMAL(18,2) DEFAULT 0.00,
        CreatedAt DATETIME2 DEFAULT GETDATE(),
        UpdatedAt DATETIME2 DEFAULT GETDATE()
    );
    PRINT '✓ Created Seller_Profiles table';
END
GO

-- =============================================
-- TABLE: Categories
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
        UpdatedAt DATETIME2 DEFAULT GETDATE()
    );
    PRINT '✓ Created Categories table';
END
GO

-- =============================================
-- TABLE: Products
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
        Condition NVARCHAR(20) DEFAULT 'New',
        Weight DECIMAL(10,2),
        Dimensions NVARCHAR(100),
        IsActive BIT DEFAULT 1,
        IsFeatured BIT DEFAULT 0,
        ViewCount INT DEFAULT 0,
        SoldCount INT DEFAULT 0,
        Rating DECIMAL(3,2) DEFAULT 0.00,
        ReviewCount INT DEFAULT 0,
        CreatedAt DATETIME2 DEFAULT GETDATE(),
        UpdatedAt DATETIME2 DEFAULT GETDATE()
    );
    PRINT '✓ Created Products table';
END
GO

-- =============================================
-- TABLE: Product_Images
-- =============================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Product_Images')
BEGIN
    CREATE TABLE Product_Images (
        ImageID INT PRIMARY KEY IDENTITY(1,1),
        ProductID INT NOT NULL,
        ImageURL NVARCHAR(500) NOT NULL,
        IsPrimary BIT DEFAULT 0,
        DisplayOrder INT DEFAULT 0,
        CreatedAt DATETIME2 DEFAULT GETDATE()
    );
    PRINT '✓ Created Product_Images table';
END
GO

-- =============================================
-- TABLE: Shopping_Cart
-- =============================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Shopping_Cart')
BEGIN
    CREATE TABLE Shopping_Cart (
        CartID INT PRIMARY KEY IDENTITY(1,1),
        UserID INT NOT NULL,
        ProductID INT NOT NULL,
        Quantity INT NOT NULL DEFAULT 1,
        AddedAt DATETIME2 DEFAULT GETDATE(),
        UpdatedAt DATETIME2 DEFAULT GETDATE()
    );
    PRINT '✓ Created Shopping_Cart table';
END
GO

-- =============================================
-- TABLE: Orders
-- =============================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Orders')
BEGIN
    CREATE TABLE Orders (
        OrderID INT PRIMARY KEY IDENTITY(1,1),
        BuyerID INT NOT NULL,
        OrderNumber NVARCHAR(50) NOT NULL UNIQUE,
        TotalAmount DECIMAL(18,2) NOT NULL,
        Currency NVARCHAR(3) DEFAULT 'ETB',
        OrderStatus NVARCHAR(20) DEFAULT 'Pending',
        PaymentStatus NVARCHAR(20) DEFAULT 'Pending',
        PaymentMethod NVARCHAR(50),
        ShippingAddress NVARCHAR(MAX),
        ShippingCity NVARCHAR(100),
        ShippingRegion NVARCHAR(100),
        ShippingPostalCode NVARCHAR(20),
        BillingAddress NVARCHAR(MAX),
        Notes NVARCHAR(MAX),
        CreatedAt DATETIME2 DEFAULT GETDATE(),
        UpdatedAt DATETIME2 DEFAULT GETDATE()
    );
    PRINT '✓ Created Orders table';
END
GO

-- =============================================
-- TABLE: Order_Items
-- =============================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Order_Items')
BEGIN
    CREATE TABLE Order_Items (
        OrderItemID INT PRIMARY KEY IDENTITY(1,1),
        OrderID INT NOT NULL,
        ProductID INT NOT NULL,
        SellerID INT NOT NULL,
        Quantity INT NOT NULL,
        UnitPrice DECIMAL(18,2) NOT NULL,
        TotalPrice DECIMAL(18,2) NOT NULL,
        ItemStatus NVARCHAR(20) DEFAULT 'Pending',
        CreatedAt DATETIME2 DEFAULT GETDATE(),
        UpdatedAt DATETIME2 DEFAULT GETDATE()
    );
    PRINT '✓ Created Order_Items table';
END
GO

-- =============================================
-- TABLE: Payments
-- =============================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Payments')
BEGIN
    CREATE TABLE Payments (
        PaymentID INT PRIMARY KEY IDENTITY(1,1),
        OrderID INT NOT NULL,
        UserID INT NOT NULL,
        Amount DECIMAL(18,2) NOT NULL,
        Currency NVARCHAR(3) DEFAULT 'ETB',
        PaymentMethod NVARCHAR(50) NOT NULL,
        PaymentStatus NVARCHAR(20) DEFAULT 'Pending',
        TransactionID NVARCHAR(255),
        PaymentGateway NVARCHAR(50),
        PaymentDate DATETIME2,
        CreatedAt DATETIME2 DEFAULT GETDATE(),
        UpdatedAt DATETIME2 DEFAULT GETDATE()
    );
    PRINT '✓ Created Payments table';
END
GO

-- =============================================
-- TABLE: Deliveries
-- =============================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Deliveries')
BEGIN
    CREATE TABLE Deliveries (
        DeliveryID INT PRIMARY KEY IDENTITY(1,1),
        OrderID INT NOT NULL,
        TrackingNumber NVARCHAR(100),
        DeliveryStatus NVARCHAR(20) DEFAULT 'Pending',
        EstimatedDeliveryDate DATETIME2,
        ActualDeliveryDate DATETIME2,
        DeliveryNotes NVARCHAR(MAX),
        CreatedAt DATETIME2 DEFAULT GETDATE(),
        UpdatedAt DATETIME2 DEFAULT GETDATE()
    );
    PRINT '✓ Created Deliveries table';
END
GO

-- =============================================
-- TABLE: Auctions
-- =============================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Auctions')
BEGIN
    CREATE TABLE Auctions (
        AuctionID INT PRIMARY KEY IDENTITY(1,1),
        ProductID INT NOT NULL UNIQUE,
        SellerID INT NOT NULL,
        StartingPrice DECIMAL(18,2) NOT NULL,
        ReservePrice DECIMAL(18,2),
        CurrentBid DECIMAL(18,2),
        MinimumBidIncrement DECIMAL(18,2) DEFAULT 10.00,
        Currency NVARCHAR(3) DEFAULT 'ETB',
        StartTime DATETIME2 NOT NULL,
        EndTime DATETIME2 NOT NULL,
        AuctionStatus NVARCHAR(20) DEFAULT 'Scheduled',
        WinnerUserID INT,
        WinningBid DECIMAL(18,2),
        TotalBids INT DEFAULT 0,
        ViewCount INT DEFAULT 0,
        BuyNowPrice DECIMAL(18,2),
        IsReserveMet BIT DEFAULT 0,
        CreatedAt DATETIME2 DEFAULT GETDATE(),
        UpdatedAt DATETIME2 DEFAULT GETDATE(),
        ClosedAt DATETIME2,
        CONSTRAINT CHK_Auction_Times CHECK (EndTime > StartTime),
        CONSTRAINT CHK_Auction_Prices CHECK (StartingPrice > 0)
    );
    PRINT '✓ Created Auctions table';
END
GO

-- =============================================
-- TABLE: Bids
-- =============================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Bids')
BEGIN
    CREATE TABLE Bids (
        BidID INT PRIMARY KEY IDENTITY(1,1),
        AuctionID INT NOT NULL,
        UserID INT NOT NULL,
        BidAmount DECIMAL(18,2) NOT NULL,
        BidStatus NVARCHAR(20) DEFAULT 'Active',
        IsAutoBid BIT DEFAULT 0,
        MaxAutoBidAmount DECIMAL(18,2),
        CreatedAt DATETIME2 DEFAULT GETDATE()
    );
    PRINT '✓ Created Bids table';
END
GO

-- =============================================
-- TABLE: Live_Sessions
-- =============================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Live_Sessions')
BEGIN
    CREATE TABLE Live_Sessions (
        SessionID INT PRIMARY KEY IDENTITY(1,1),
        SellerID INT NOT NULL,
        SessionTitle NVARCHAR(255) NOT NULL,
        SessionTitleOromoo NVARCHAR(255),
        Description NVARCHAR(MAX),
        DescriptionOromoo NVARCHAR(MAX),
        SessionStatus NVARCHAR(20) DEFAULT 'Scheduled',
        ScheduledStartTime DATETIME2 NOT NULL,
        ActualStartTime DATETIME2,
        EndTime DATETIME2,
        StreamURL NVARCHAR(500),
        ThumbnailURL NVARCHAR(500),
        CurrentViewers INT DEFAULT 0,
        PeakViewers INT DEFAULT 0,
        TotalViews INT DEFAULT 0,
        CreatedAt DATETIME2 DEFAULT GETDATE(),
        UpdatedAt DATETIME2 DEFAULT GETDATE()
    );
    PRINT '✓ Created Live_Sessions table';
END
GO

-- =============================================
-- TABLE: Live_Session_Viewers
-- =============================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Live_Session_Viewers')
BEGIN
    CREATE TABLE Live_Session_Viewers (
        SessionID INT NOT NULL,
        ViewerID UNIQUEIDENTIFIER NOT NULL,
        JoinedAt DATETIME2 NOT NULL DEFAULT GETDATE(),
        LastSeenAt DATETIME2 NOT NULL DEFAULT GETDATE(),
        CONSTRAINT PK_Live_Session_Viewers PRIMARY KEY (SessionID, ViewerID),
        CONSTRAINT FK_Live_Session_Viewers_Session FOREIGN KEY (SessionID)
            REFERENCES Live_Sessions(SessionID) ON DELETE CASCADE
    );
    PRINT '✓ Created Live_Session_Viewers table';
END
GO

-- =============================================
-- TABLE: Live_Session_Products
-- =============================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Live_Session_Products')
BEGIN
    CREATE TABLE Live_Session_Products (
        SessionProductID INT PRIMARY KEY IDENTITY(1,1),
        SessionID INT NOT NULL,
        ProductID INT NOT NULL,
        SpecialPrice DECIMAL(18,2),
        StockForSession INT,
        DisplayOrder INT DEFAULT 0,
        IsCurrentlyShowcased BIT DEFAULT 0,
        AddedAt DATETIME2 DEFAULT GETDATE()
    );
    PRINT '✓ Created Live_Session_Products table';
END
GO

-- =============================================
-- TABLE: Messages
-- =============================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Messages')
BEGIN
    CREATE TABLE Messages (
        MessageID INT PRIMARY KEY IDENTITY(1,1),
        SenderID INT NOT NULL,
        ReceiverID INT NOT NULL,
        ProductID INT,
        Subject NVARCHAR(255),
        MessageBody NVARCHAR(MAX) NOT NULL,
        IsRead BIT DEFAULT 0,
        ReadAt DATETIME2,
        ParentMessageID INT,
        IsDeleted BIT DEFAULT 0,
        CreatedAt DATETIME2 DEFAULT GETDATE()
    );
    PRINT '✓ Created Messages table';
END
GO

-- =============================================
-- TABLE: Reviews
-- =============================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Reviews')
BEGIN
    CREATE TABLE Reviews (
        ReviewID INT PRIMARY KEY IDENTITY(1,1),
        ProductID INT NOT NULL,
        BuyerID INT NOT NULL,
        OrderID INT NOT NULL,
        Rating INT NOT NULL CHECK (Rating BETWEEN 1 AND 5),
        ReviewText NVARCHAR(MAX),
        ReviewStatus NVARCHAR(20) DEFAULT 'Pending',
        IsVerifiedPurchase BIT DEFAULT 1,
        HelpfulCount INT DEFAULT 0,
        SellerResponse NVARCHAR(MAX),
        SellerResponseDate DATETIME2,
        CreatedAt DATETIME2 DEFAULT GETDATE(),
        UpdatedAt DATETIME2 DEFAULT GETDATE()
    );
    PRINT '✓ Created Reviews table';
END
GO

-- =============================================
-- TABLE: Notifications
-- =============================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Notifications')
BEGIN
    CREATE TABLE Notifications (
        NotificationID INT PRIMARY KEY IDENTITY(1,1),
        UserID INT NOT NULL,
        NotificationType NVARCHAR(50) NOT NULL,
        Title NVARCHAR(255) NOT NULL,
        TitleOromoo NVARCHAR(255),
        Message NVARCHAR(MAX) NOT NULL,
        MessageOromoo NVARCHAR(MAX),
        IsRead BIT DEFAULT 0,
        ReadAt DATETIME2,
        RelatedEntityType NVARCHAR(50),
        RelatedEntityID INT,
        Priority NVARCHAR(20) DEFAULT 'Normal',
        CreatedAt DATETIME2 DEFAULT GETDATE()
    );
    PRINT '✓ Created Notifications table';
END
GO

-- =============================================
-- TABLE: Reports
-- =============================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Reports')
BEGIN
    CREATE TABLE Reports (
        ReportID INT PRIMARY KEY IDENTITY(1,1),
        ReporterID INT NOT NULL,
        ReportedUserID INT,
        ProductID INT,
        ReportType NVARCHAR(50) NOT NULL,
        ReportReason NVARCHAR(MAX) NOT NULL,
        ReportStatus NVARCHAR(20) DEFAULT 'Pending',
        AdminNotes NVARCHAR(MAX),
        ResolvedBy INT,
        ResolvedAt DATETIME2,
        CreatedAt DATETIME2 DEFAULT GETDATE()
    );
    PRINT '✓ Created Reports table';
END
GO

-- =============================================
-- TABLE: Admin_Logs
-- =============================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Admin_Logs')
BEGIN
    CREATE TABLE Admin_Logs (
        LogID INT PRIMARY KEY IDENTITY(1,1),
        AdminID INT NOT NULL,
        ActionType NVARCHAR(50) NOT NULL,
        EntityType NVARCHAR(50),
        EntityID INT,
        Description NVARCHAR(MAX),
        IPAddress NVARCHAR(45),
        CreatedAt DATETIME2 DEFAULT GETDATE()
    );
    PRINT '✓ Created Admin_Logs table';
END
GO

-- =============================================
-- TABLE: Wishlist
-- =============================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Wishlist')
BEGIN
    CREATE TABLE Wishlist (
        WishlistID INT PRIMARY KEY IDENTITY(1,1),
        UserID INT NOT NULL,
        ProductID INT NOT NULL,
        AddedAt DATETIME2 DEFAULT GETDATE()
    );
    PRINT '✓ Created Wishlist table';
END
GO

-- =============================================
-- TABLE: Product_Views
-- =============================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Product_Views')
BEGIN
    CREATE TABLE Product_Views (
        ViewID INT PRIMARY KEY IDENTITY(1,1),
        ProductID INT NOT NULL,
        UserID INT,
        IPAddress NVARCHAR(45),
        ViewedAt DATETIME2 DEFAULT GETDATE()
    );
    PRINT '✓ Created Product_Views table';
END
GO

-- =============================================
-- TABLE: System_Settings
-- =============================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'System_Settings')
BEGIN
    CREATE TABLE System_Settings (
        SettingID INT PRIMARY KEY IDENTITY(1,1),
        SettingKey NVARCHAR(100) NOT NULL UNIQUE,
        SettingValue NVARCHAR(MAX),
        Description NVARCHAR(500),
        UpdatedBy INT,
        UpdatedAt DATETIME2 DEFAULT GETDATE()
    );
    PRINT '✓ Created System_Settings table';
END
GO

PRINT '';
PRINT '==============================================';
PRINT 'All Tables Created Successfully!';
PRINT '==============================================';
PRINT '';
PRINT 'Next step: Run FIX_Foreign_Keys.sql to add foreign key constraints';
GO
