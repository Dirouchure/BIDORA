-- =============================================
-- BIDORA Seed Data
-- Initial data for roles, categories, and settings
-- =============================================

USE BIDORA;
GO

-- =============================================
-- Seed Roles (Bilingual)
-- =============================================
SET IDENTITY_INSERT Roles ON;

IF NOT EXISTS (SELECT * FROM Roles WHERE RoleID = 1)
    INSERT INTO Roles (RoleID, RoleName, RoleNameOromoo, Description)
    VALUES (1, 'Buyer', 'Bitaa', 'Standard buyer role with purchasing capabilities');

IF NOT EXISTS (SELECT * FROM Roles WHERE RoleID = 2)
    INSERT INTO Roles (RoleID, RoleName, RoleNameOromoo, Description)
    VALUES (2, 'Seller', 'Gurgurtaa', 'Seller role with product management capabilities');

IF NOT EXISTS (SELECT * FROM Roles WHERE RoleID = 3)
    INSERT INTO Roles (RoleID, RoleName, RoleNameOromoo, Description)
    VALUES (3, 'Admin', 'Bulchaa', 'Administrator role with full system access');

IF NOT EXISTS (SELECT * FROM Roles WHERE RoleID = 4)
    INSERT INTO Roles (RoleID, RoleName, RoleNameOromoo, Description)
    VALUES (4, 'Moderator', 'To''ataa', 'Content moderator role');

SET IDENTITY_INSERT Roles OFF;
GO

-- =============================================
-- Seed Categories (Bilingual)
-- =============================================
SET IDENTITY_INSERT Categories ON;

-- Main Categories
IF NOT EXISTS (SELECT * FROM Categories WHERE CategoryID = 1)
    INSERT INTO Categories (CategoryID, CategoryName, CategoryNameOromoo, Description, DescriptionOromoo, ParentCategoryID, DisplayOrder)
    VALUES (1, 'Electronics', 'Meeshaalee Elektirooniksii', 'Electronic devices and accessories', 'Meeshaalee elektirooniksii fi itti dabalata', NULL, 1);

IF NOT EXISTS (SELECT * FROM Categories WHERE CategoryID = 2)
    INSERT INTO Categories (CategoryID, CategoryName, CategoryNameOromoo, Description, DescriptionOromoo, ParentCategoryID, DisplayOrder)
    VALUES (2, 'Fashion & Clothing', 'Uffata fi Faashinii', 'Clothing, shoes, and accessories', 'Uffata, kophee fi itti dabalata', NULL, 2);

IF NOT EXISTS (SELECT * FROM Categories WHERE CategoryID = 3)
    INSERT INTO Categories (CategoryID, CategoryName, CategoryNameOromoo, Description, DescriptionOromoo, ParentCategoryID, DisplayOrder)
    VALUES (3, 'Home & Garden', 'Mana fi Iddoo Biqiltuu', 'Home appliances and garden supplies', 'Meeshaalee manaa fi meeshaalee iddoo biqiltuu', NULL, 3);

IF NOT EXISTS (SELECT * FROM Categories WHERE CategoryID = 4)
    INSERT INTO Categories (CategoryID, CategoryName, CategoryNameOromoo, Description, DescriptionOromoo, ParentCategoryID, DisplayOrder)
    VALUES (4, 'Sports & Outdoors', 'Ispoortii fi Ala', 'Sports equipment and outdoor gear', 'Meeshaalee ispoortii fi meeshaalee ala', NULL, 4);

IF NOT EXISTS (SELECT * FROM Categories WHERE CategoryID = 5)
    INSERT INTO Categories (CategoryID, CategoryName, CategoryNameOromoo, Description, DescriptionOromoo, ParentCategoryID, DisplayOrder)
    VALUES (5, 'Books & Education', 'Kitaabota fi Barnootaa', 'Books, stationery, and educational materials', 'Kitaabota, meeshaalee barumsaa fi barnootaa', NULL, 5);

IF NOT EXISTS (SELECT * FROM Categories WHERE CategoryID = 6)
    INSERT INTO Categories (CategoryID, CategoryName, CategoryNameOromoo, Description, DescriptionOromoo, ParentCategoryID, DisplayOrder)
    VALUES (6, 'Beauty & Health', 'Bareedduu fi Fayyaa', 'Beauty products and health items', 'Meeshaalee bareedduu fi fayyaa', NULL, 6);

IF NOT EXISTS (SELECT * FROM Categories WHERE CategoryID = 7)
    INSERT INTO Categories (CategoryID, CategoryName, CategoryNameOromoo, Description, DescriptionOromoo, ParentCategoryID, DisplayOrder)
    VALUES (7, 'Automotive', 'Konkolaataa', 'Vehicle parts and accessories', 'Qaamolee konkolaataa fi itti dabalata', NULL, 7);

IF NOT EXISTS (SELECT * FROM Categories WHERE CategoryID = 8)
    INSERT INTO Categories (CategoryID, CategoryName, CategoryNameOromoo, Description, DescriptionOromoo, ParentCategoryID, DisplayOrder)
    VALUES (8, 'Toys & Games', 'Taphoota fi Taphoota', 'Toys, games, and hobby items', 'Taphoota, taphoota fi meeshaalee bohaartii', NULL, 8);

IF NOT EXISTS (SELECT * FROM Categories WHERE CategoryID = 9)
    INSERT INTO Categories (CategoryID, CategoryName, CategoryNameOromoo, Description, DescriptionOromoo, ParentCategoryID, DisplayOrder)
    VALUES (9, 'Food & Beverages', 'Nyaata fi Dhugaatii', 'Food products and beverages', 'Meeshaalee nyaataa fi dhugaatii', NULL, 9);

IF NOT EXISTS (SELECT * FROM Categories WHERE CategoryID = 10)
    INSERT INTO Categories (CategoryID, CategoryName, CategoryNameOromoo, Description, DescriptionOromoo, ParentCategoryID, DisplayOrder)
    VALUES (10, 'Furniture', 'Meeshaalee Manaa', 'Furniture and home decor', 'Meeshaalee manaa fi faaya manaa', NULL, 10);

-- Electronics Subcategories
IF NOT EXISTS (SELECT * FROM Categories WHERE CategoryID = 11)
    INSERT INTO Categories (CategoryID, CategoryName, CategoryNameOromoo, Description, DescriptionOromoo, ParentCategoryID, DisplayOrder)
    VALUES (11, 'Mobile Phones', 'Bilbila Harkaa', 'Smartphones and mobile accessories', 'Bilbila sadarkaa olaanaa fi itti dabalata', 1, 1);

IF NOT EXISTS (SELECT * FROM Categories WHERE CategoryID = 12)
    INSERT INTO Categories (CategoryID, CategoryName, CategoryNameOromoo, Description, DescriptionOromoo, ParentCategoryID, DisplayOrder)
    VALUES (12, 'Computers & Laptops', 'Kompiitara fi Laapptooppii', 'Desktop and laptop computers', 'Kompiitara minjii fi laapptooppii', 1, 2);

IF NOT EXISTS (SELECT * FROM Categories WHERE CategoryID = 13)
    INSERT INTO Categories (CategoryID, CategoryName, CategoryNameOromoo, Description, DescriptionOromoo, ParentCategoryID, DisplayOrder)
    VALUES (13, 'TV & Audio', 'Televijiinii fi Sagalee', 'Televisions and audio equipment', 'Televijiinii fi meeshaalee sagalee', 1, 3);

-- Fashion Subcategories
IF NOT EXISTS (SELECT * FROM Categories WHERE CategoryID = 14)
    INSERT INTO Categories (CategoryID, CategoryName, CategoryNameOromoo, Description, DescriptionOromoo, ParentCategoryID, DisplayOrder)
    VALUES (14, 'Men''s Clothing', 'Uffata Dhiiraa', 'Clothing for men', 'Uffata dhiiraaf', 2, 1);

IF NOT EXISTS (SELECT * FROM Categories WHERE CategoryID = 15)
    INSERT INTO Categories (CategoryID, CategoryName, CategoryNameOromoo, Description, DescriptionOromoo, ParentCategoryID, DisplayOrder)
    VALUES (15, 'Women''s Clothing', 'Uffata Dubartoota', 'Clothing for women', 'Uffata dubartootaaf', 2, 2);

IF NOT EXISTS (SELECT * FROM Categories WHERE CategoryID = 16)
    INSERT INTO Categories (CategoryID, CategoryName, CategoryNameOromoo, Description, DescriptionOromoo, ParentCategoryID, DisplayOrder)
    VALUES (16, 'Shoes', 'Kophee', 'Footwear for all', 'Kophee hundaaf', 2, 3);

SET IDENTITY_INSERT Categories OFF;
GO

-- =============================================
-- Seed System Settings
-- =============================================
IF NOT EXISTS (SELECT * FROM System_Settings WHERE SettingKey = 'site_name')
    INSERT INTO System_Settings (SettingKey, SettingValue, SettingType, Description)
    VALUES ('site_name', 'BIDORA', 'String', 'Platform name');

IF NOT EXISTS (SELECT * FROM System_Settings WHERE SettingKey = 'default_language')
    INSERT INTO System_Settings (SettingKey, SettingValue, SettingType, Description)
    VALUES ('default_language', 'en', 'String', 'Default language (en or om)');

IF NOT EXISTS (SELECT * FROM System_Settings WHERE SettingKey = 'default_currency')
    INSERT INTO System_Settings (SettingKey, SettingValue, SettingType, Description)
    VALUES ('default_currency', 'ETB', 'String', 'Default currency');

IF NOT EXISTS (SELECT * FROM System_Settings WHERE SettingKey = 'min_bid_increment')
    INSERT INTO System_Settings (SettingKey, SettingValue, SettingType, Description)
    VALUES ('min_bid_increment', '10.00', 'Number', 'Minimum bid increment for auctions');

IF NOT EXISTS (SELECT * FROM System_Settings WHERE SettingKey = 'max_product_images')
    INSERT INTO System_Settings (SettingKey, SettingValue, SettingType, Description)
    VALUES ('max_product_images', '5', 'Number', 'Maximum images per product');

IF NOT EXISTS (SELECT * FROM System_Settings WHERE SettingKey = 'seller_verification_required')
    INSERT INTO System_Settings (SettingKey, SettingValue, SettingType, Description)
    VALUES ('seller_verification_required', 'true', 'Boolean', 'Require seller verification');

IF NOT EXISTS (SELECT * FROM System_Settings WHERE SettingKey = 'enable_auctions')
    INSERT INTO System_Settings (SettingKey, SettingValue, SettingType, Description)
    VALUES ('enable_auctions', 'true', 'Boolean', 'Enable auction feature');

IF NOT EXISTS (SELECT * FROM System_Settings WHERE SettingKey = 'enable_live_shopping')
    INSERT INTO System_Settings (SettingKey, SettingValue, SettingType, Description)
    VALUES ('enable_live_shopping', 'true', 'Boolean', 'Enable live shopping feature');

IF NOT EXISTS (SELECT * FROM System_Settings WHERE SettingKey = 'commission_rate')
    INSERT INTO System_Settings (SettingKey, SettingValue, SettingType, Description)
    VALUES ('commission_rate', '5.0', 'Number', 'Platform commission percentage');

PRINT 'BIDORA Seed Data Inserted Successfully';
GO
