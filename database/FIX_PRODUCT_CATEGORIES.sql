-- Normalize the product catalog to the five marketplace categories.
UPDATE Categories SET CategoryName = 'Electronics', IsActive = 1 WHERE CategoryID = 1;
UPDATE Categories SET CategoryName = 'Clothing', IsActive = 1 WHERE CategoryID = 2;
UPDATE Categories SET CategoryName = 'Books', IsActive = 1 WHERE CategoryID = 3;
UPDATE Categories SET CategoryName = 'Home & Garden', IsActive = 1 WHERE CategoryID = 4;
UPDATE Categories SET CategoryName = 'Sports', IsActive = 1 WHERE CategoryID = 5;

UPDATE Categories
SET IsActive = 0
WHERE CategoryID > 5;

-- Assign products according to their names.
UPDATE Products
SET CategoryID = 1
WHERE IsActive = 1
  AND LOWER(ProductName) LIKE '%phone%'
   OR IsActive = 1 AND LOWER(ProductName) LIKE '%laptop%'
   OR IsActive = 1 AND LOWER(ProductName) LIKE '%headphone%'
   OR IsActive = 1 AND LOWER(ProductName) LIKE '%speaker%'
   OR IsActive = 1 AND LOWER(ProductName) LIKE '%mouse%'
   OR IsActive = 1 AND LOWER(ProductName) LIKE '%hub%'
   OR IsActive = 1 AND LOWER(ProductName) LIKE '%watch%'
   OR IsActive = 1 AND LOWER(ProductName) LIKE '%bluetooth%'
   OR IsActive = 1 AND LOWER(ProductName) LIKE '%camera%';

UPDATE Products
SET CategoryID = 2
WHERE IsActive = 1
  AND (
    LOWER(ProductName) LIKE '%shirt%'
    OR LOWER(ProductName) LIKE '%jacket%'
    OR LOWER(ProductName) LIKE '%shoe%'
    OR LOWER(ProductName) LIKE '%sneaker%'
    OR LOWER(ProductName) LIKE '%backpack%'
    OR LOWER(ProductName) LIKE '%clothing%'
  );

UPDATE Products
SET CategoryID = 3
WHERE IsActive = 1
  AND (
    LOWER(ProductName) LIKE '%book%'
    OR LOWER(ProductName) LIKE '%notebook%'
    OR LOWER(ProductName) LIKE '%pen%'
    OR LOWER(ProductName) LIKE '%bookmark%'
  );

UPDATE Products
SET CategoryID = 4
WHERE IsActive = 1
  AND (
    LOWER(ProductName) LIKE '%desk%'
    OR LOWER(ProductName) LIKE '%lamp%'
    OR LOWER(ProductName) LIKE '%pillow%'
    OR LOWER(ProductName) LIKE '%clock%'
    OR LOWER(ProductName) LIKE '%plant%'
    OR LOWER(ProductName) LIKE '%diffuser%'
    OR LOWER(ProductName) LIKE '%table%'
  );

UPDATE Products
SET CategoryID = 5
WHERE IsActive = 1
  AND (
    LOWER(ProductName) LIKE '%gym%'
    OR LOWER(ProductName) LIKE '%yoga%'
    OR LOWER(ProductName) LIKE '%rope%'
    OR LOWER(ProductName) LIKE '%water bottle%'
    OR LOWER(ProductName) LIKE '%resistance%'
  );

-- Exact-name corrections for products whose names match multiple broad keywords.
UPDATE Products SET CategoryID = 1
WHERE IsActive = 1
  AND LOWER(ProductName) LIKE '%portable bluetooth speaker%';

UPDATE Products SET CategoryID = 3
WHERE IsActive = 1
  AND LOWER(ProductName) LIKE '%coffee table book%';
GO
