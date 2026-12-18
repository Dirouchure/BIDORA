/*
==================================================
BIDORA Database - COMPLETE SETUP SCRIPT
==================================================
This script sets up the entire database from scratch
Run this ONE script to do everything!
==================================================
*/

-- Step 1: Create Database
PRINT '========================================';
PRINT 'Step 1: Creating BIDORA Database';
PRINT '========================================';
PRINT '';

IF NOT EXISTS (SELECT * FROM sys.databases WHERE name = 'BIDORA')
BEGIN
    CREATE DATABASE BIDORA;
    PRINT '✓ BIDORA database created';
END
ELSE
BEGIN
    PRINT '✓ BIDORA database already exists';
END
GO

USE BIDORA;
GO

PRINT '';
PRINT '========================================';
PRINT 'Step 2: Creating Tables';
PRINT '========================================';
PRINT '';

-- Create Roles table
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
    PRINT '  ✓ Roles';
END

-- Create Users table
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
    PRINT '  ✓ Users';
END

-- Create Seller_Profiles table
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
    PRINT '  ✓ Seller_Profiles';
END

-- Create Categories table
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
    PRINT '  ✓ Categories';
END

-- Create Products table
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
    PRINT '  ✓ Products';
END

-- Create Product_Images table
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
    PRINT '  ✓ Product_Images';
END

-- Create Shopping_Cart table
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
    PRINT '  ✓ Shopping_Cart';
END

-- Create Orders table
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
    PRINT '  ✓ Orders';
END

-- Create Order_Items table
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
    PRINT '  ✓ Order_Items';
END

-- Create Payments table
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
    PRINT '  ✓ Payments';
END

-- Create Deliveries table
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
    PRINT '  ✓ Deliveries';
END

-- Create Auctions table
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
    PRINT '  ✓ Auctions';
END

-- Create Bids table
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
    PRINT '  ✓ Bids';
END

-- Create Live_Sessions table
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
    PRINT '  ✓ Live_Sessions';
END

-- Create Live_Session_Viewers table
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
    PRINT '  ✓ Live_Session_Viewers';
END

-- Create Live_Session_Products table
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
    PRINT '  ✓ Live_Session_Products';
END

-- Create Messages table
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
    PRINT '  ✓ Messages';
END

-- Create Reviews table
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
    PRINT '  ✓ Reviews';
END

-- Create Notifications table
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
    PRINT '  ✓ Notifications';
END

-- Create Reports table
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
    PRINT '  ✓ Reports';
END

-- Create Admin_Logs table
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
    PRINT '  ✓ Admin_Logs';
END

-- Create Wishlist table
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Wishlist')
BEGIN
    CREATE TABLE Wishlist (
        WishlistID INT PRIMARY KEY IDENTITY(1,1),
        UserID INT NOT NULL,
        ProductID INT NOT NULL,
        AddedAt DATETIME2 DEFAULT GETDATE()
    );
    PRINT '  ✓ Wishlist';
END

-- Create Product_Views table
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Product_Views')
BEGIN
    CREATE TABLE Product_Views (
        ViewID INT PRIMARY KEY IDENTITY(1,1),
        ProductID INT NOT NULL,
        UserID INT,
        IPAddress NVARCHAR(45),
        ViewedAt DATETIME2 DEFAULT GETDATE()
    );
    PRINT '  ✓ Product_Views';
END

-- Create System_Settings table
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
    PRINT '  ✓ System_Settings';
END
GO

PRINT '';
PRINT '========================================';
PRINT 'Step 3: Adding Foreign Keys';
PRINT '========================================';
PRINT '';

-- Add Foreign Keys (only if they don't exist)

-- Users
IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_User_Role')
    ALTER TABLE Users ADD CONSTRAINT FK_User_Role FOREIGN KEY (RoleID) REFERENCES Roles(RoleID);

-- Seller_Profiles
IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_SellerProfile_User')
    ALTER TABLE Seller_Profiles ADD CONSTRAINT FK_SellerProfile_User FOREIGN KEY (UserID) REFERENCES Users(UserID) ON DELETE CASCADE;

-- Categories
IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_Category_Parent')
    ALTER TABLE Categories ADD CONSTRAINT FK_Category_Parent FOREIGN KEY (ParentCategoryID) REFERENCES Categories(CategoryID);

-- Products
IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_Product_Seller')
    ALTER TABLE Products ADD CONSTRAINT FK_Product_Seller FOREIGN KEY (SellerID) REFERENCES Seller_Profiles(SellerID);

IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_Product_Category')
    ALTER TABLE Products ADD CONSTRAINT FK_Product_Category FOREIGN KEY (CategoryID) REFERENCES Categories(CategoryID);

-- Product_Images
IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_ProductImage_Product')
    ALTER TABLE Product_Images ADD CONSTRAINT FK_ProductImage_Product FOREIGN KEY (ProductID) REFERENCES Products(ProductID) ON DELETE CASCADE;

-- Shopping_Cart
IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_Cart_User')
    ALTER TABLE Shopping_Cart ADD CONSTRAINT FK_Cart_User FOREIGN KEY (UserID) REFERENCES Users(UserID) ON DELETE CASCADE;

IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_Cart_Product')
    ALTER TABLE Shopping_Cart ADD CONSTRAINT FK_Cart_Product FOREIGN KEY (ProductID) REFERENCES Products(ProductID);

-- Orders
IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_Order_Buyer')
    ALTER TABLE Orders ADD CONSTRAINT FK_Order_Buyer FOREIGN KEY (BuyerID) REFERENCES Users(UserID);

-- Order_Items
IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_OrderItem_Order')
    ALTER TABLE Order_Items ADD CONSTRAINT FK_OrderItem_Order FOREIGN KEY (OrderID) REFERENCES Orders(OrderID) ON DELETE CASCADE;

IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_OrderItem_Product')
    ALTER TABLE Order_Items ADD CONSTRAINT FK_OrderItem_Product FOREIGN KEY (ProductID) REFERENCES Products(ProductID);

IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_OrderItem_Seller')
    ALTER TABLE Order_Items ADD CONSTRAINT FK_OrderItem_Seller FOREIGN KEY (SellerID) REFERENCES Seller_Profiles(SellerID);

-- Payments
IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_Payment_Order')
    ALTER TABLE Payments ADD CONSTRAINT FK_Payment_Order FOREIGN KEY (OrderID) REFERENCES Orders(OrderID);

IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_Payment_User')
    ALTER TABLE Payments ADD CONSTRAINT FK_Payment_User FOREIGN KEY (UserID) REFERENCES Users(UserID);

-- Deliveries
IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_Delivery_Order')
    ALTER TABLE Deliveries ADD CONSTRAINT FK_Delivery_Order FOREIGN KEY (OrderID) REFERENCES Orders(OrderID);

-- Auctions
IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_Auction_Product')
    ALTER TABLE Auctions ADD CONSTRAINT FK_Auction_Product FOREIGN KEY (ProductID) REFERENCES Products(ProductID);

IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_Auction_Seller')
    ALTER TABLE Auctions ADD CONSTRAINT FK_Auction_Seller FOREIGN KEY (SellerID) REFERENCES Seller_Profiles(SellerID);

IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_Auction_Winner')
    ALTER TABLE Auctions ADD CONSTRAINT FK_Auction_Winner FOREIGN KEY (WinnerUserID) REFERENCES Users(UserID);

-- Bids
IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_Bid_Auction')
    ALTER TABLE Bids ADD CONSTRAINT FK_Bid_Auction FOREIGN KEY (AuctionID) REFERENCES Auctions(AuctionID) ON DELETE CASCADE;

IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_Bid_User')
    ALTER TABLE Bids ADD CONSTRAINT FK_Bid_User FOREIGN KEY (UserID) REFERENCES Users(UserID);

-- Live_Sessions
IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_LiveSession_Seller')
    ALTER TABLE Live_Sessions ADD CONSTRAINT FK_LiveSession_Seller FOREIGN KEY (SellerID) REFERENCES Seller_Profiles(SellerID);

-- Live_Session_Products
IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_SessionProduct_Session')
    ALTER TABLE Live_Session_Products ADD CONSTRAINT FK_SessionProduct_Session FOREIGN KEY (SessionID) REFERENCES Live_Sessions(SessionID) ON DELETE CASCADE;

IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_SessionProduct_Product')
    ALTER TABLE Live_Session_Products ADD CONSTRAINT FK_SessionProduct_Product FOREIGN KEY (ProductID) REFERENCES Products(ProductID);

-- Messages
IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_Message_Sender')
    ALTER TABLE Messages ADD CONSTRAINT FK_Message_Sender FOREIGN KEY (SenderID) REFERENCES Users(UserID);

IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_Message_Receiver')
    ALTER TABLE Messages ADD CONSTRAINT FK_Message_Receiver FOREIGN KEY (ReceiverID) REFERENCES Users(UserID);

IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_Message_Product')
    ALTER TABLE Messages ADD CONSTRAINT FK_Message_Product FOREIGN KEY (ProductID) REFERENCES Products(ProductID);

IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_Message_Parent')
    ALTER TABLE Messages ADD CONSTRAINT FK_Message_Parent FOREIGN KEY (ParentMessageID) REFERENCES Messages(MessageID);

-- Reviews
IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_Review_Product')
    ALTER TABLE Reviews ADD CONSTRAINT FK_Review_Product FOREIGN KEY (ProductID) REFERENCES Products(ProductID) ON DELETE CASCADE;

IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_Review_Buyer')
    ALTER TABLE Reviews ADD CONSTRAINT FK_Review_Buyer FOREIGN KEY (BuyerID) REFERENCES Users(UserID);

IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_Review_Order')
    ALTER TABLE Reviews ADD CONSTRAINT FK_Review_Order FOREIGN KEY (OrderID) REFERENCES Orders(OrderID);

-- Notifications
IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_Notification_User')
    ALTER TABLE Notifications ADD CONSTRAINT FK_Notification_User FOREIGN KEY (UserID) REFERENCES Users(UserID) ON DELETE CASCADE;

-- Reports
IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_Report_Reporter')
    ALTER TABLE Reports ADD CONSTRAINT FK_Report_Reporter FOREIGN KEY (ReporterID) REFERENCES Users(UserID);

IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_Report_ReportedUser')
    ALTER TABLE Reports ADD CONSTRAINT FK_Report_ReportedUser FOREIGN KEY (ReportedUserID) REFERENCES Users(UserID);

IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_Report_Product')
    ALTER TABLE Reports ADD CONSTRAINT FK_Report_Product FOREIGN KEY (ProductID) REFERENCES Products(ProductID);

-- Admin_Logs
IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_AdminLog_Admin')
    ALTER TABLE Admin_Logs ADD CONSTRAINT FK_AdminLog_Admin FOREIGN KEY (AdminID) REFERENCES Users(UserID);

-- Wishlist
IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_Wishlist_User')
    ALTER TABLE Wishlist ADD CONSTRAINT FK_Wishlist_User FOREIGN KEY (UserID) REFERENCES Users(UserID) ON DELETE CASCADE;

IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_Wishlist_Product')
    ALTER TABLE Wishlist ADD CONSTRAINT FK_Wishlist_Product FOREIGN KEY (ProductID) REFERENCES Products(ProductID);

-- Product_Views
IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_ProductView_Product')
    ALTER TABLE Product_Views ADD CONSTRAINT FK_ProductView_Product FOREIGN KEY (ProductID) REFERENCES Products(ProductID) ON DELETE CASCADE;

IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_ProductView_User')
    ALTER TABLE Product_Views ADD CONSTRAINT FK_ProductView_User FOREIGN KEY (UserID) REFERENCES Users(UserID);

-- System_Settings
IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_SystemSetting_UpdatedBy')
    ALTER TABLE System_Settings ADD CONSTRAINT FK_SystemSetting_UpdatedBy FOREIGN KEY (UpdatedBy) REFERENCES Users(UserID);

PRINT '  ✓ All foreign keys added';
GO

PRINT '';
PRINT '========================================';
PRINT 'BIDORA Database Setup Complete!';
PRINT '========================================';
PRINT '';

-- Show summary
SELECT COUNT(*) AS TotalTables FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_TYPE = 'BASE TABLE';
SELECT COUNT(*) AS TotalForeignKeys FROM sys.foreign_keys;

PRINT '';
PRINT 'Next steps:';
PRINT '1. Run Indexes.sql';
PRINT '2. Run StoredProcedures.sql';
PRINT '3. Run Views.sql';
PRINT '4. Run SeedData.sql';
PRINT '';
