const { sql, getPool } = require('../config/db');

const LANGUAGES = ['en', 'om', 'am'];
const CONDITIONS = ['new', 'used', 'refurbished'];

// ---------- Seller: create a product (FR-023 to FR-030) ----------
async function createProduct(req, res) {
  const body = req.body || {};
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
        .input('item_condition', sql.NVarChar(20), condition)
        .input('stock', sql.Int, stock)
        .input('lang', sql.NVarChar(5), originalLanguage)
        .query(`INSERT INTO Products
                  (seller_id, category_id, price, item_condition, stock_quantity, original_language)
                OUTPUT INSERTED.product_id
                VALUES (@seller_id, @category_id, @price, @item_condition, @stock, @lang)`);

      const productId = inserted.recordset[0].product_id;

      for (const lang of LANGUAGES) {
        const t = translations[lang];
        if (!t || !t.name || !t.name.trim()) continue;

        await new sql.Request(tx)
          .input('product_id', sql.Int, productId)
          .input('language', sql.NVarChar(5), lang)
          .input('name', sql.NVarChar(200), t.name.trim().slice(0, 200))
          .input('description', sql.NVarChar(sql.MAX), t.description ? String(t.description) : null)
          .query(`INSERT INTO Product_Translations (product_id, language, name, description)
                  VALUES (@product_id, @language, @name, @description)`);
      }

      await tx.commit();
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
  const lang = LANGUAGES.includes(req.query.lang) ? req.query.lang : 'en';
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 12, 1), 50);
  const offset = (page - 1) * limit;

  const where = ["p.status = 'active'"];
  const request = (await getPool()).request();
  request.input('lang', sql.NVarChar(5), lang);

  if (req.query.q && req.query.q.trim() !== '') {
    request.input('q', sql.NVarChar(200), `%${req.query.q.trim()}%`);
    where.push('(o.name LIKE @q OR t.name LIKE @q)');
  }
  const categoryId = parseInt(req.query.category_id, 10);
  if (Number.isInteger(categoryId)) {
    request.input('category_id', sql.Int, categoryId);
    where.push('p.category_id = @category_id');
  }
  const minPrice = Number(req.query.min_price);
  if (req.query.min_price && minPrice >= 0) {
    request.input('min_price', sql.Decimal(12, 2), minPrice);
    where.push('p.price >= @min_price');
  }
  const maxPrice = Number(req.query.max_price);
  if (req.query.max_price && maxPrice >= 0) {
    request.input('max_price', sql.Decimal(12, 2), maxPrice);
    where.push('p.price <= @max_price');
  }
  if (CONDITIONS.includes(req.query.condition)) {
    request.input('condition', sql.NVarChar(20), req.query.condition);
    where.push('p.item_condition = @condition');
  }

  const sorts = {
    price_asc: 'p.price ASC, p.product_id DESC',
    price_desc: 'p.price DESC, p.product_id DESC',
    newest: 'p.created_at DESC, p.product_id DESC',
  };
  const orderBy = sorts[req.query.sort] || sorts.newest;

  request.input('offset', sql.Int, offset);
  request.input('limit', sql.Int, limit);

  try {
    const result = await request.query(`
      SELECT p.product_id,
             COALESCE(t.name, o.name) AS name,
             CASE WHEN t.name IS NOT NULL THEN @lang ELSE p.original_language END AS shown_language,
             p.price,
             p.item_condition,
             p.stock_quantity,
             p.category_id,
             COALESCE(ct.name, ce.name) AS category_name,
             u.full_name AS seller_name,
             (SELECT TOP 1 i.image_url FROM Product_Images i
               WHERE i.product_id = p.product_id ORDER BY i.sort_order, i.image_id) AS main_image,
             COUNT(*) OVER() AS total_count
      FROM Products p
      JOIN Users u ON u.user_id = p.seller_id
      JOIN Product_Translations o
            ON o.product_id = p.product_id AND o.language = p.original_language
      LEFT JOIN Product_Translations t
            ON t.product_id = p.product_id AND t.language = @lang
      LEFT JOIN Category_Translations ct
            ON ct.category_id = p.category_id AND ct.language = @lang
      LEFT JOIN Category_Translations ce
            ON ce.category_id = p.category_id AND ce.language = 'en'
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
  const lang = LANGUAGES.includes(req.query.lang) ? req.query.lang : 'en';

  try {
    const pool = await getPool();

    const product = await pool
      .request()
      .input('id', sql.Int, id)
      .query(`SELECT p.product_id, p.price, p.item_condition, p.stock_quantity,
                     p.original_language, p.category_id, p.status,
                     u.user_id AS seller_id, u.full_name AS seller_name
              FROM Products p
              JOIN Users u ON u.user_id = p.seller_id
              WHERE p.product_id = @id AND p.status = 'active'`);

    if (product.recordset.length === 0) {
      return res.status(404).json({ error: 'Product not found' });
    }
    const p = product.recordset[0];

    const trans = await pool
      .request()
      .input('id', sql.Int, id)
      .query('SELECT language, name, description FROM Product_Translations WHERE product_id = @id');

    const images = await pool
      .request()
      .input('id', sql.Int, id)
      .query('SELECT image_url FROM Product_Images WHERE product_id = @id ORDER BY sort_order, image_id');

    // show the requested language, or the original one (FR-022)
    const wanted = trans.recordset.find((t) => t.language === lang);
    const original = trans.recordset.find((t) => t.language === p.original_language);
    const shown = wanted || original;

    res.json({
      ...p,
      name: shown.name,
      description: shown.description,
      shown_language: shown.language,
      available_languages: trans.recordset.map((t) => t.language),
      images: images.recordset.map((i) => i.image_url),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
}

module.exports = { createProduct, listProducts, getProduct };