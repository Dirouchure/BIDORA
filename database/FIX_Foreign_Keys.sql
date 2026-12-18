/*
==================================================
BIDORA Database - Fix Foreign Keys
==================================================
Run this script to fix foreign key constraint errors
Execute this AFTER running BIDORA_Database.sql
==================================================
*/

USE BIDORA;
GO

PRINT 'Fixing Foreign Key Constraints...';
GO

-- Drop existing foreign keys if they exist (to allow re-running)
DECLARE @SQL NVARCHAR(MAX) = '';

SELECT @SQL += 'ALTER TABLE ' + QUOTENAME(OBJECT_SCHEMA_NAME(parent_object_id)) + '.' + QUOTENAME(OBJECT_NAME(parent_object_id)) + 
               ' DROP CONSTRAINT ' + QUOTENAME(name) + ';' + CHAR(13)
FROM sys.foreign_keys
WHERE is_ms_shipped = 0;

IF LEN(@SQL) > 0
BEGIN
    PRINT 'Dropping existing foreign keys...';
    EXEC sp_executesql @SQL;
    PRINT 'Existing foreign keys dropped.';
END
ELSE
BEGIN
    PRINT 'No existing foreign keys to drop.';
END
GO

-- =============================================
-- Add Foreign Keys in Correct Order
-- =============================================

PRINT 'Adding foreign keys for Seller_Profiles...';
IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_SellerProfile_User')
    ALTER TABLE Seller_Profiles 
    ADD CONSTRAINT FK_SellerProfile_User FOREIGN KEY (UserID) REFERENCES Users(UserID) ON DELETE CASCADE;
GO

PRINT 'Adding foreign keys for Categories...';
IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_Category_Parent')
    ALTER TABLE Categories 
    ADD CONSTRAINT FK_Category_Parent FOREIGN KEY (ParentCategoryID) REFERENCES Categories(CategoryID);
GO

PRINT 'Adding foreign keys for Products...';
IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_Product_Seller')
    ALTER TABLE Products 
    ADD CONSTRAINT FK_Product_Seller FOREIGN KEY (SellerID) REFERENCES Seller_Profiles(SellerID);

IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_Product_Category')
    ALTER TABLE Products 
    ADD CONSTRAINT FK_Product_Category FOREIGN KEY (CategoryID) REFERENCES Categories(CategoryID);
GO

PRINT 'Adding foreign keys for Product_Images...';
IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_ProductImage_Product')
    ALTER TABLE Product_Images 
    ADD CONSTRAINT FK_ProductImage_Product FOREIGN KEY (ProductID) REFERENCES Products(ProductID) ON DELETE CASCADE;
GO

PRINT 'Adding foreign keys for Shopping_Cart...';
IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_Cart_User')
    ALTER TABLE Shopping_Cart 
    ADD CONSTRAINT FK_Cart_User FOREIGN KEY (UserID) REFERENCES Users(UserID) ON DELETE CASCADE;

IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_Cart_Product')
    ALTER TABLE Shopping_Cart 
    ADD CONSTRAINT FK_Cart_Product FOREIGN KEY (ProductID) REFERENCES Products(ProductID);
GO

PRINT 'Adding foreign keys for Orders...';
IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_Order_Buyer')
    ALTER TABLE Orders 
    ADD CONSTRAINT FK_Order_Buyer FOREIGN KEY (BuyerID) REFERENCES Users(UserID);
GO

PRINT 'Adding foreign keys for Order_Items...';
IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_OrderItem_Order')
    ALTER TABLE Order_Items 
    ADD CONSTRAINT FK_OrderItem_Order FOREIGN KEY (OrderID) REFERENCES Orders(OrderID) ON DELETE CASCADE;

IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_OrderItem_Product')
    ALTER TABLE Order_Items 
    ADD CONSTRAINT FK_OrderItem_Product FOREIGN KEY (ProductID) REFERENCES Products(ProductID);

IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_OrderItem_Seller')
    ALTER TABLE Order_Items 
    ADD CONSTRAINT FK_OrderItem_Seller FOREIGN KEY (SellerID) REFERENCES Seller_Profiles(SellerID);
GO

PRINT 'Adding foreign keys for Payments...';
IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_Payment_Order')
    ALTER TABLE Payments 
    ADD CONSTRAINT FK_Payment_Order FOREIGN KEY (OrderID) REFERENCES Orders(OrderID);

IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_Payment_User')
    ALTER TABLE Payments 
    ADD CONSTRAINT FK_Payment_User FOREIGN KEY (UserID) REFERENCES Users(UserID);
GO

PRINT 'Adding foreign keys for Deliveries...';
IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_Delivery_Order')
    ALTER TABLE Deliveries 
    ADD CONSTRAINT FK_Delivery_Order FOREIGN KEY (OrderID) REFERENCES Orders(OrderID);
GO

PRINT 'Adding foreign keys for Auctions...';
IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_Auction_Product')
    ALTER TABLE Auctions 
    ADD CONSTRAINT FK_Auction_Product FOREIGN KEY (ProductID) REFERENCES Products(ProductID);

IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_Auction_Seller')
    ALTER TABLE Auctions 
    ADD CONSTRAINT FK_Auction_Seller FOREIGN KEY (SellerID) REFERENCES Seller_Profiles(SellerID);

IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_Auction_Winner')
    ALTER TABLE Auctions 
    ADD CONSTRAINT FK_Auction_Winner FOREIGN KEY (WinnerUserID) REFERENCES Users(UserID);
GO

PRINT 'Adding foreign keys for Bids...';
IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_Bid_Auction')
    ALTER TABLE Bids 
    ADD CONSTRAINT FK_Bid_Auction FOREIGN KEY (AuctionID) REFERENCES Auctions(AuctionID) ON DELETE CASCADE;

IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_Bid_User')
    ALTER TABLE Bids 
    ADD CONSTRAINT FK_Bid_User FOREIGN KEY (UserID) REFERENCES Users(UserID);
GO

PRINT 'Adding foreign keys for Live_Sessions...';
IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_LiveSession_Seller')
    ALTER TABLE Live_Sessions 
    ADD CONSTRAINT FK_LiveSession_Seller FOREIGN KEY (SellerID) REFERENCES Seller_Profiles(SellerID);
GO

PRINT 'Adding foreign keys for Live_Session_Products...';
IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_SessionProduct_Session')
    ALTER TABLE Live_Session_Products 
    ADD CONSTRAINT FK_SessionProduct_Session FOREIGN KEY (SessionID) REFERENCES Live_Sessions(SessionID) ON DELETE CASCADE;

IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_SessionProduct_Product')
    ALTER TABLE Live_Session_Products 
    ADD CONSTRAINT FK_SessionProduct_Product FOREIGN KEY (ProductID) REFERENCES Products(ProductID);
GO

PRINT 'Adding foreign keys for Messages...';
IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_Message_Sender')
    ALTER TABLE Messages 
    ADD CONSTRAINT FK_Message_Sender FOREIGN KEY (SenderID) REFERENCES Users(UserID);

IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_Message_Receiver')
    ALTER TABLE Messages 
    ADD CONSTRAINT FK_Message_Receiver FOREIGN KEY (ReceiverID) REFERENCES Users(UserID);

IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_Message_Product')
    ALTER TABLE Messages 
    ADD CONSTRAINT FK_Message_Product FOREIGN KEY (ProductID) REFERENCES Products(ProductID);

IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_Message_Parent')
    ALTER TABLE Messages 
    ADD CONSTRAINT FK_Message_Parent FOREIGN KEY (ParentMessageID) REFERENCES Messages(MessageID);
GO

PRINT 'Adding foreign keys for Reviews...';
IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_Review_Product')
    ALTER TABLE Reviews 
    ADD CONSTRAINT FK_Review_Product FOREIGN KEY (ProductID) REFERENCES Products(ProductID) ON DELETE CASCADE;

IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_Review_Buyer')
    ALTER TABLE Reviews 
    ADD CONSTRAINT FK_Review_Buyer FOREIGN KEY (BuyerID) REFERENCES Users(UserID);

IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_Review_Order')
    ALTER TABLE Reviews 
    ADD CONSTRAINT FK_Review_Order FOREIGN KEY (OrderID) REFERENCES Orders(OrderID);
GO

PRINT 'Adding foreign keys for Notifications...';
IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_Notification_User')
    ALTER TABLE Notifications 
    ADD CONSTRAINT FK_Notification_User FOREIGN KEY (UserID) REFERENCES Users(UserID) ON DELETE CASCADE;
GO

PRINT 'Adding foreign keys for Reports...';
IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_Report_Reporter')
    ALTER TABLE Reports 
    ADD CONSTRAINT FK_Report_Reporter FOREIGN KEY (ReporterID) REFERENCES Users(UserID);

IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_Report_ReportedUser')
    ALTER TABLE Reports 
    ADD CONSTRAINT FK_Report_ReportedUser FOREIGN KEY (ReportedUserID) REFERENCES Users(UserID);

IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_Report_Product')
    ALTER TABLE Reports 
    ADD CONSTRAINT FK_Report_Product FOREIGN KEY (ProductID) REFERENCES Products(ProductID);
GO

PRINT 'Adding foreign keys for Admin_Logs...';
IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_AdminLog_Admin')
    ALTER TABLE Admin_Logs 
    ADD CONSTRAINT FK_AdminLog_Admin FOREIGN KEY (AdminID) REFERENCES Users(UserID);
GO

PRINT 'Adding foreign keys for Wishlist...';
IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_Wishlist_User')
    ALTER TABLE Wishlist 
    ADD CONSTRAINT FK_Wishlist_User FOREIGN KEY (UserID) REFERENCES Users(UserID) ON DELETE CASCADE;

IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_Wishlist_Product')
    ALTER TABLE Wishlist 
    ADD CONSTRAINT FK_Wishlist_Product FOREIGN KEY (ProductID) REFERENCES Products(ProductID);
GO

PRINT 'Adding foreign keys for Product_Views...';
IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_ProductView_Product')
    ALTER TABLE Product_Views 
    ADD CONSTRAINT FK_ProductView_Product FOREIGN KEY (ProductID) REFERENCES Products(ProductID) ON DELETE CASCADE;

IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_ProductView_User')
    ALTER TABLE Product_Views 
    ADD CONSTRAINT FK_ProductView_User FOREIGN KEY (UserID) REFERENCES Users(UserID);
GO

PRINT 'Adding foreign keys for System_Settings...';
IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_SystemSetting_UpdatedBy')
    ALTER TABLE System_Settings 
    ADD CONSTRAINT FK_SystemSetting_UpdatedBy FOREIGN KEY (UpdatedBy) REFERENCES Users(UserID);
GO

PRINT '';
PRINT '==============================================';
PRINT 'Foreign Key Constraints Fixed Successfully!';
PRINT '==============================================';
GO
