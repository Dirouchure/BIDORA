const { sql, getPool } = require('../config/db');

const LANGUAGES = ['en', 'om', 'am'];
const CONDITIONS = ['new', 'used', 'refurbished'];

// ---------- Seller: create a product (FR-023 to FR-030) ----------
async function createProduct(req, res) {
  const body = req.body || {};
  if (body.ProductName !== undefined) {
    body.category_id = body.CategoryID;
    body.price = body.Price;
    body.stock_quantity = body.StockQuantity;
    const conditionText = String(body.Condition || 'New').toLowerCase();
    body.item_condition = conditionText.includes('used')
      ? 'used'
      : conditionText.includes('refurb')
        ? 'refurbished'
        : 'new';
    body.original_language = 'en';
    body.discount_percentage = Math.min(100, Math.max(0, Number(body.DiscountPercentage || 0)));
    body.low_stock_threshold = Math.max(0, parseInt(body.LowStockThreshold || 5, 10));
    body.translations = {
      en: { name: body.ProductName, description: body.Description },
      om: { name: body.ProductNameOromoo || body.ProductName, description: body.DescriptionOromoo || body.Description },
    };
  }

  const categoryId = parseInt(body.category_id, 10);
  const price = Number(body.price);
  const stock = parseInt(body.stock_quantity, 10);
  const condition = body.item_condition;
  const originalLanguage = body.original_language || 'en';
  const translations = body.translations || {};

  if (!Number.isInteger(categoryId)) {
    return res.status(400).json({ error: 'category_id is required' });
  }
  if (!(price > 0) || price > 9999999999) {
    return res.status(400).json({ error: 'price must be a number greater than 0 (ETB)' });
  }
  if (!Number.isInteger(stock) || stock < 0) {
    return res.status(400).json({ error: 'stock_quantity must be 0 or more' });
  }
  if (!CONDITIONS.includes(condition)) {
    return res.status(400).json({ error: 'item_condition must be new, used or refurbished' });
  }
  if (!LANGUAGES.includes(originalLanguage)) {
    return res.status(400).json({ error: 'original_language must be en, om or am' });
  }
  const original = translations[originalLanguage];
  if (!original || !original.name || !original.name.trim()) {
    return res.status(400).json({ error: 'A product name in the original language is required' });
  }

  try {
    const pool = await getPool();

    const cat = await pool
      .request()
      .input('id', sql.Int, categoryId)
      .query('SELECT 1 AS ok FROM Categories WHERE category_id = @id AND is_active = 1');
    if (cat.recordset.length === 0) {
      return res.status(400).json({ error: 'Category does not exist' });
    }

    const tx = new sql.Transaction(pool);
    await tx.begin();
    try {
      const inserted = await new sql.Request(tx)
        .input('seller_id', sql.Int, req.user.user_id)
        .input('category_id', sql.Int, categoryId)
        .input('price', sql.Decimal(12, 2), price)
        .input('condition', sql.NVarChar(20), body.Condition || 'New')
        .input('stock', sql.Int, stock)
        .input('name', sql.NVarChar(255), original.name.trim())
        .input('name_om', sql.NVarChar(255), body.translations.om.name.trim())
        .input('description', sql.NVarChar(sql.MAX), original.description || null)
        .input('description_om', sql.NVarChar(sql.MAX), body.translations.om.description || null)
        .input('discount', sql.Decimal(5, 2), body.discount_percentage || 0)
        .input('low_stock', sql.Int, body.low_stock_threshold || 5)
        .query(`INSERT INTO Products
                  (SellerID, CategoryID, Price, Condition, StockQuantity, ProductName,
                   ProductNameOromoo, Description, DescriptionOromoo, DiscountPercentage,
                   LowStockThreshold, IsActive)
                OUTPUT INSERTED.ProductID
                VALUES (@seller_id, @category_id, @price, @condition, @stock, @name,
                        @name_om, @description, @description_om, @discount, @low_stock, 1)`);

      const productId = inserted.recordset[0].ProductID;

      await tx.commit();

      if (req.file) {
        await pool
          .request()
          .input('product_id', sql.Int, productId)
          .input('image_url', sql.NVarChar(500), `/uploads/${req.file.filename}`)
          .input('sort_order', sql.Int, 0)
          .query(`INSERT INTO Product_Images (product_id, image_url, sort_order)
                  VALUES (@product_id, @image_url, @sort_order)`);
      }
      res.status(201).json({ message: 'Product created', product_id: productId });
    } catch (err) {
      await tx.rollback();
      throw err;
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
}

// ---------- Public: list and search products (FR-039 to FR-045) ----------
async function listProducts(req, res) {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 12, 1), 50);
  const offset = (page - 1) * limit;

  const where = ["p.IsActive = 1"];
  const request = (await getPool()).request();

  if (req.query.q && req.query.q.trim() !== '') {
    request.input('q', sql.NVarChar(200), `%${req.query.q.trim()}%`);
    where.push('(p.ProductName LIKE @q OR p.ProductNameOromoo LIKE @q OR p.Description LIKE @q)');
  }
  const categoryId = parseInt(req.query.category_id, 10);
  if (Number.isInteger(categoryId)) {
    request.input('category_id', sql.Int, categoryId);
    where.push('p.CategoryID = @category_id');
  } else if (req.query.category_name && req.query.category_name.trim()) {
    request.input('category_name', sql.NVarChar(100), req.query.category_name.trim());
    where.push(`p.CategoryID = (
      SELECT TOP 1 c.CategoryID FROM Categories c
      WHERE c.IsActive = 1
        AND (c.CategoryName = @category_name OR c.CategoryNameOromoo = @category_name)
    )`);
  }
  const minPrice = Number(req.query.min_price);
  if (req.query.min_price && minPrice >= 0) {
    request.input('min_price', sql.Decimal(12, 2), minPrice);
    where.push('p.Price >= @min_price');
  }
  const maxPrice = Number(req.query.max_price);
  if (req.query.max_price && maxPrice >= 0) {
    request.input('max_price', sql.Decimal(12, 2), maxPrice);
    where.push('p.Price <= @max_price');
  }
  if (req.query.condition) {
    request.input('condition', sql.NVarChar(20), req.query.condition);
    where.push('p.Condition = @condition');
  }
  if (req.query.in_stock === 'true') {
    where.push('p.StockQuantity > 0');
  }
  if (req.query.sale_only === 'true') {
    where.push('ISNULL(p.DiscountPercentage, 0) > 0');
  }

  const sorts = {
    price_asc: 'p.Price ASC, p.ProductID DESC',
    price_desc: 'p.Price DESC, p.ProductID DESC',
    newest: 'p.CreatedAt DESC, p.ProductID DESC',
  };
  const orderBy = sorts[req.query.sort] || sorts.newest;

  request.input('offset', sql.Int, offset);
  request.input('limit', sql.Int, limit);

  try {
    const result = await request.query(`
      SELECT p.ProductID,
             p.ProductName,
             p.ProductNameOromoo,
             p.Description,
             p.DescriptionOromoo,
             p.Price,
             p.Condition,
             p.StockQuantity,
             ISNULL(p.DiscountPercentage, 0) AS DiscountPercentage,
             ISNULL(p.LowStockThreshold, 5) AS LowStockThreshold,
             p.CategoryID,
             p.Rating,
             p.ReviewCount,
             p.SoldCount,
             p.ImageURL,
             u.FullName AS SellerName,
             COUNT(*) OVER() AS total_count
      FROM Products p
      JOIN Users u ON u.UserID = p.SellerID
      WHERE ${where.join(' AND ')}
      ORDER BY ${orderBy}
      OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY
    `);

    const rows = result.recordset;
    const total = rows.length > 0 ? rows[0].total_count : 0;
    res.json({
      page,
      limit,
      total,
      products: rows.map(({ total_count, ...rest }) => rest),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
}

// ---------- Public: one product ----------
async function getProduct(req, res) {
  const id = parseInt(req.params.id, 10);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ error: 'Invalid product id' });
  }
  try {
    const pool = await getPool();

    const product = await pool
      .request()
      .input('id', sql.Int, id)
      .query(`SELECT p.*, u.FullName AS SellerName
              FROM Products p
              JOIN Users u ON u.UserID = p.SellerID
              WHERE p.ProductID = @id AND p.IsActive = 1`);

    if (product.recordset.length === 0) {
      return res.status(404).json({ error: 'Product not found' });
    }
    const p = product.recordset[0];
    res.json({ product: p });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
}

module.exports = { createProduct, listProducts, getProduct };