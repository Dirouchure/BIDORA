-- =============================================
-- Create Default Admin User for BIDORA
-- Email: admin@bidora.com
-- Password: admin123
-- =============================================

USE BIDORA;
GO

-- Check if admin user already exists
IF NOT EXISTS (SELECT * FROM Users WHERE Email = 'admin@bidora.com')
BEGIN
    -- Insert Admin User
    -- Password: admin123 (hashed with bcrypt)
    -- This is the bcrypt hash for "admin123"
    INSERT INTO Users (
        FullName,
        Email,
        Phone,
        PasswordHash,
        RoleID,
        PreferredLanguage,
        IsActive,
        EmailVerified,
        PhoneVerified,
        CreatedAt,
        UpdatedAt
    )
    VALUES (
        'System Administrator',
        'admin@bidora.com',
        '+251911000000',
        '$2b$10$rZ5qhY3KGXxJvL0p8X8HUeK7iXJ0RQxYjZ4P5xM2wN8vT6yL1mO7G', -- admin123
        3, -- Admin RoleID
        'en',
        1,
        1,
        1,
        GETDATE(),
        GETDATE()
    );

    PRINT 'Admin user created successfully!';
    PRINT 'Email: admin@bidora.com';
    PRINT 'Password: admin123';
    PRINT '';
    PRINT '⚠️  IMPORTANT: Change this password after first login!';
END
ELSE
BEGIN
    PRINT 'Admin user already exists!';
END
GO

-- Create some test users as well
-- =============================================

-- Test Buyer User
IF NOT EXISTS (SELECT * FROM Users WHERE Email = 'buyer@test.com')
BEGIN
    DECLARE @BuyerUserID INT;
    
    INSERT INTO Users (
        FullName,
        Email,
        Phone,
        PasswordHash,
        RoleID,
        PreferredLanguage,
        IsActive,
        EmailVerified,
        PhoneVerified,
        CreatedAt,
        UpdatedAt
    )
    VALUES (
        'Test Buyer',
        'buyer@test.com',
        '+251911111111',
        '$2b$10$rZ5qhY3KGXxJvL0p8X8HUeK7iXJ0RQxYjZ4P5xM2wN8vT6yL1mO7G', -- admin123
        1, -- Buyer RoleID
        'en',
        1,
        1,
        1,
        GETDATE(),
        GETDATE()
    );
    
    SET @BuyerUserID = SCOPE_IDENTITY();
    
    -- Create Buyer Profile
    INSERT INTO Buyer_Profiles (UserID, ShippingAddress, CreatedAt, UpdatedAt)
    VALUES (@BuyerUserID, 'Addis Ababa, Ethiopia', GETDATE(), GETDATE());
    
    PRINT 'Test Buyer created successfully!';
    PRINT 'Email: buyer@test.com';
    PRINT 'Password: admin123';
END
GO

-- Test Seller User
IF NOT EXISTS (SELECT * FROM Users WHERE Email = 'seller@test.com')
BEGIN
    DECLARE @SellerUserID INT;
    
    INSERT INTO Users (
        FullName,
        Email,
        Phone,
        PasswordHash,
        RoleID,
        PreferredLanguage,
        IsActive,
        EmailVerified,
        PhoneVerified,
        CreatedAt,
        UpdatedAt
    )
    VALUES (
        'Test Seller',
        'seller@test.com',
        '+251922222222',
        '$2b$10$rZ5qhY3KGXxJvL0p8X8HUeK7iXJ0RQxYjZ4P5xM2wN8vT6yL1mO7G', -- admin123
        2, -- Seller RoleID
        'en',
        1,
        1,
        1,
        GETDATE(),
        GETDATE()
    );
    
    SET @SellerUserID = SCOPE_IDENTITY();
    
    -- Create Seller Profile
    INSERT INTO Seller_Profiles (
        UserID,
        BusinessName,
        BusinessNameOromoo,
        BusinessDescription,
        BusinessDescriptionOromoo,
        BusinessAddress,
        BusinessPhone,
        IsVerified,
        Rating,
        TotalSales,
        CreatedAt,
        UpdatedAt
    )
    VALUES (
        @SellerUserID,
        'Test Shop',
        'Suuqii Yaalii',
        'A test seller shop for BIDORA marketplace',
        'Suuqii yaalii BIDORA marketplace',
        'Addis Ababa, Ethiopia',
        '+251922222222',
        1,
        4.5,
        0,
        GETDATE(),
        GETDATE()
    );
    
    PRINT 'Test Seller created successfully!';
    PRINT 'Email: seller@test.com';
    PRINT 'Password: admin123';
END
GO

-- =============================================
-- Display Summary
-- =============================================
PRINT '';
PRINT '=============================================';
PRINT 'Default Users Created Successfully!';
PRINT '=============================================';
PRINT '';
PRINT '1. ADMIN USER:';
PRINT '   Email: admin@bidora.com';
PRINT '   Password: admin123';
PRINT '   Role: Administrator';
PRINT '';
PRINT '2. TEST BUYER:';
PRINT '   Email: buyer@test.com';
PRINT '   Password: admin123';
PRINT '   Role: Buyer';
PRINT '';
PRINT '3. TEST SELLER:';
PRINT '   Email: seller@test.com';
PRINT '   Password: admin123';
PRINT '   Role: Seller';
PRINT '';
PRINT '⚠️  SECURITY WARNING:';
PRINT '   These are DEFAULT CREDENTIALS for testing only!';
PRINT '   Change all passwords immediately in production!';
PRINT '';
PRINT '=============================================';
GO
