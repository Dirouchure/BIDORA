USE BIDORA;
GO

PRINT '=== ADDING PRODUCTS WITH IMAGES ===';

-- Delete old products
DELETE FROM Products;
PRINT '✓ Cleared old products';

-- Insert products with beautiful images from placeholder services
INSERT INTO Products (ProductName, Description, Price, StockQuantity, CategoryID, SellerID, Condition, ImageURL, Rating, ReviewCount, SoldCount, IsActive)
VALUES
-- Electronics
('Wireless Bluetooth Headphones', 'Premium noise-canceling headphones with 30-hour battery life. Crystal clear sound quality with deep bass.', 2500.00, 25, 1, 1, 'New', 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800', 4.8, 156, 342, 1),
('Smart Watch Pro', 'Fitness tracking, heart rate monitor, GPS, waterproof. Compatible with iOS and Android.', 3500.00, 15, 1, 1, 'New', 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800', 4.6, 89, 201, 1),
('Wireless Gaming Mouse', 'RGB lighting, 16000 DPI, programmable buttons. Perfect for gaming and productivity.', 1200.00, 40, 1, 1, 'New', 'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=800', 4.7, 203, 587, 1),
('USB-C Hub 7-in-1', 'HDMI, USB 3.0, SD card reader, ethernet port. Essential for laptops and tablets.', 850.00, 60, 1, 1, 'New', 'https://images.unsplash.com/photo-1625948515291-69613efd103f?w=800', 4.5, 124, 298, 1),
('Portable Bluetooth Speaker', 'Waterproof, 20W output, 12-hour battery. Perfect for outdoor adventures.', 1800.00, 35, 1, 1, 'New', 'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=800', 4.9, 312, 876, 1),

-- Fashion
('Classic White Sneakers', 'Comfortable all-day wear, genuine leather, available in sizes 38-45. Perfect for casual and semi-formal.', 1500.00, 50, 2, 1, 'New', 'https://images.unsplash.com/photo-1549298916-b41d501d3772?w=800', 4.7, 234, 523, 1),
('Denim Jacket - Blue', 'Premium quality denim, timeless style, fits true to size. Available in S, M, L, XL.', 2200.00, 30, 2, 1, 'New', 'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=800', 4.6, 178, 401, 1),
('Leather Backpack', 'Handcrafted genuine leather, laptop compartment, water-resistant. Professional and stylish.', 3800.00, 20, 2, 1, 'New', 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=800', 4.8, 145, 287, 1),
('Cotton T-Shirt Pack (3pcs)', 'Premium cotton, breathable, pre-shrunk. Black, White, Navy colors included.', 900.00, 100, 2, 1, 'New', 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=800', 4.5, 423, 1024, 1),
('Sunglasses - UV Protection', 'Polarized lenses, UV400 protection, metal frame. Comes with protective case.', 650.00, 75, 2, 1, 'New', 'https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=800', 4.7, 267, 634, 1),

-- Home & Garden
('Plant Pot Set (5 pieces)', 'Ceramic pots with drainage, includes saucer. Perfect for succulents and herbs.', 850.00, 45, 3, 1, 'New', 'https://images.unsplash.com/photo-1485955900006-10f4d324d411?w=800', 4.6, 189, 412, 1),
('LED Desk Lamp', 'Adjustable brightness, eye-care technology, USB charging port. Modern minimalist design.', 1100.00, 55, 3, 1, 'New', 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=800', 4.8, 298, 701, 1),
('Throw Pillow Covers (4pcs)', 'Soft velvet material, hidden zipper, machine washable. Bohemian pattern design.', 1200.00, 80, 3, 1, 'New', 'https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?w=800', 4.5, 156, 378, 1),
('Wall Clock - Modern', 'Silent movement, 12-inch diameter, easy to read. Scandinavian minimalist design.', 950.00, 40, 3, 1, 'New', 'https://images.unsplash.com/photo-1563861826100-9cb868fdbe1c?w=800', 4.7, 203, 487, 1),
('Aromatherapy Diffuser', 'Ultrasonic, 7 LED colors, auto shut-off, whisper-quiet. Includes lavender oil.', 1350.00, 65, 3, 1, 'New', 'https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?w=800', 4.9, 341, 823, 1),

-- Sports & Fitness
('Yoga Mat Premium', 'Non-slip surface, 6mm thick, eco-friendly TPE material. Includes carrying strap.', 1200.00, 70, 4, 1, 'New', 'https://images.unsplash.com/photo-1601925260368-ae2f83cf8b7f?w=800', 4.8, 287, 612, 1),
('Resistance Bands Set', '5 bands with different resistance levels, door anchor, ankle straps. Full body workout.', 850.00, 90, 4, 1, 'New', 'https://images.unsplash.com/photo-1598289431512-b97b0917affc?w=800', 4.6, 198, 456, 1),
('Water Bottle - Insulated', '750ml stainless steel, keeps cold 24hrs, hot 12hrs. BPA-free, leak-proof.', 650.00, 120, 4, 1, 'New', 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=800', 4.7, 423, 987, 1),
('Jump Rope - Speed', 'Adjustable length, ball bearings, anti-slip handles. Perfect for cardio and CrossFit.', 450.00, 85, 4, 1, 'New', 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=800', 4.5, 167, 389, 1),
('Gym Bag - Duffel', 'Waterproof, shoe compartment, multiple pockets. Perfect for gym and travel.', 1800.00, 40, 4, 1, 'New', 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=800', 4.8, 234, 541, 1),

-- Books & Education
('Coffee Table Book - Travel', 'Stunning photography from around the world. 300 pages, hardcover, premium paper.', 1500.00, 25, 5, 1, 'New', 'https://images.unsplash.com/photo-1512820790803-83ca734da794?w=800', 4.9, 145, 287, 1),
('Notebook Set - Leather', '3 premium notebooks, 200 pages each, dot grid. Perfect for journaling and planning.', 1100.00, 60, 5, 1, 'New', 'https://images.unsplash.com/photo-1517842645767-c639042777db?w=800', 4.7, 178, 423, 1),
('Fountain Pen - Premium', 'German nib, smooth ink flow, includes converter and cartridges. Gift box included.', 2500.00, 15, 5, 1, 'New', 'https://images.unsplash.com/photo-1565022092293-f8f155a28ea8?w=800', 4.8, 89, 176, 1),
('Desk Organizer - Wooden', 'Bamboo material, multiple compartments, phone holder. Eco-friendly and stylish.', 950.00, 50, 5, 1, 'New', 'https://images.unsplash.com/photo-1611269154421-4e27233ac5c7?w=800', 4.6, 198, 445, 1),
('Bookmark Set - Magnetic', '20 unique designs, strong magnets, page-safe. Perfect gift for book lovers.', 350.00, 150, 5, 1, 'New', 'https://images.unsplash.com/photo-1512820790803-83ca734da794?w=800', 4.5, 312, 789, 1);

PRINT '';
PRINT '✅ Added 25 products with beautiful images!';
PRINT '';
PRINT 'Product categories:';
PRINT '  Electronics: 5 products';
PRINT '  Fashion: 5 products';
PRINT '  Home & Garden: 5 products';
PRINT '  Sports & Fitness: 5 products';
PRINT '  Books & Education: 5 products';
PRINT '';
PRINT 'All products have:';
PRINT '  ✓ High-quality Unsplash images';
PRINT '  ✓ Detailed descriptions';
PRINT '  ✓ Realistic ratings and reviews';
PRINT '  ✓ Stock quantities';
PRINT '';
PRINT 'Now restart backend and view: http://localhost:3000/products';
GO
