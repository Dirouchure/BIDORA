const fs = require('fs');
const { sql, getPool } = require('../config/db');

const LANGUAGES = ['en', 'om', 'am'];
const CONDITIONS = ['new', 'used', 'refurbished'];
const MAX_IMAGES = 8;

// Middleware: the product must exist and belong to the logged-in seller
async function ownProduct(req, res, next) {
  const id = parseInt(req.params.id, 10);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ error: 'Invalid product id' });
  }
  try {
    const pool = await getPool();
    const r = await pool
      .request()
      .input('id', sql.Int, id)
      .query(`SELECT product_id, seller_id, original_language, status
              FROM Products
              WHERE product_id = @id AND status <> 'removed'`);
    const product = r.recordset[0];
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }
    if (product.seller_id !== req.user.user_id) {
      return res.status(403).json({ error: 'You can only change your own products' });
    }
    req.product = product;
    next();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
}

// Seller: list my own products (all statuses except removed)
async function myProducts(req, res) {
  const lang = LANGUAGES.includes(req.query.lang) ? req.query.lang : 'en';
  try {
    const pool = await getPool();
    const result = await pool
      .request()
      .input('seller_id', sql.Int, req.user.user_id)
      .input('lang', sql.NVarChar(5), lang)
      .query(`
        SELECT p.product_id,
               COALESCE(t.name, o.name) AS name,
               p.price, p.item_condition, p.stock_quantity,
               p.status, p.category_id, p.created_at,
               (SELECT TOP 1 i.image_url FROM Product_Images i
                 WHERE i.product_id = p.product_id
                 ORDER BY i.sort_order, i.image_id) AS main_image
        FROM Products p
        JOIN Product_Translations o
              ON o.product_id = p.product_id AND o.language = p.original_language
        LEFT JOIN Product_Translations t
              ON t.product_id = p.product_id AND t.language = @lang
        WHERE p.seller_id = @seller_id AND p.status <> 'removed'
        ORDER BY p.created_at DESC, p.product_id DESC
      `);
    res.json({ products: result.recordset });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
}

// Seller: update a product (only the fields that are sent)
async function updateProduct(req, res) {
  const body = req.body || {};
  const id = req.product.product_id;

  const sets = [];
  const inputs = [];

  if (body.price !== undefined) {
    const price = Number(body.price);
    if (!(price > 0) || price > 9999999999) {
      return res.status(400).json({ error: 'price must be a number greater than 0 (ETB)' });
    }
    inputs.push(['price', sql.Decimal(12, 2), price]);
    sets.push('price = @price');
  }
  if (body.stock_quantity !== undefined) {
    const stock = parseInt(body.stock_quantity, 10);
    if (!Number.isInteger(stock) || stock < 0) {
      return res.status(400).json({ error: 'stock_quantity must be 0 or more' });
    }
    inputs.push(['stock', sql.Int, stock]);
    sets.push('stock_quantity = @stock');
  }
  if (body.item_condition !== undefined) {
    if (!CONDITIONS.includes(body.item_condition)) {
      return res.status(400).json({ error: 'item_condition must be new, used or refurbished' });
    }
    inputs.push(['condition', sql.NVarChar(20), body.item_condition]);
    sets.push('item_condition = @condition');
  }
  if (body.status !== undefined) {
    if (!['active', 'inactive'].includes(body.status)) {
      return res.status(400).json({ error: 'status must be active or inactive' });
    }
    inputs.push(['status', sql.NVarChar(20), body.status]);
    sets.push('status = @status');
  }
  let categoryId = null;
  if (body.category_id !== undefined) {
    categoryId = parseInt(body.category_id, 10);
    if (!Number.isInteger(categoryId)) {
      return res.status(400).json({ error: 'category_id is not valid' });
    }
    inputs.push(['category_id', sql.Int, categoryId]);
    sets.push('category_id = @category_id');
  }

  const translations = body.translations || {};
  const changedLangs = LANGUAGES.filter(
    (l) => translations[l] && translations[l].name && translations[l].name.trim()
  );

  if (sets.length === 0 && changedLangs.length === 0) {
    return res.status(400).json({ error: 'Nothing to update' });
  }

  try {
    const pool = await getPool();

    if (categoryId !== null) {
      const cat = await pool
        .request()
        .input('cid', sql.Int, categoryId)
        .query('SELECT 1 AS ok FROM Categories WHERE category_id = @cid AND is_active = 1');
      if (cat.recordset.length === 0) {
        return res.status(400).json({ error: 'Category does not exist' });
      }
    }

    const tx = new sql.Transaction(pool);
    await tx.begin();
    try {
      if (sets.length > 0) {
        const r = new sql.Request(tx).input('id', sql.Int, id);
        inputs.forEach(([name, type, value]) => r.input(name, type, value));
        await r.query(`UPDATE Products SET ${sets.join(', ')} WHERE product_id = @id`);
      }

      for (const lang of changedLangs) {
        const t = translations[lang];
        await new sql.Request(tx)
          .input('product_id', sql.Int, id)
          .input('language', sql.NVarChar(5), lang)
          .input('name', sql.NVarChar(200), t.name.trim().slice(0, 200))
          .input('description', sql.NVarChar(sql.MAX), t.description ? String(t.description) : null)
          .query(`
            UPDATE Product_Translations
               SET name = @name, description = @description
             WHERE product_id = @product_id AND language = @language;
            IF @@ROWCOUNT = 0
              INSERT INTO Product_Translations (product_id, language, name, description)
              VALUES (@product_id, @language, @name, @description);
          `);
      }

      await tx.commit();
      res.json({ message: 'Product updated', product_id: id });
    } catch (err) {
      await tx.rollback();
      throw err;
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
}

// Seller: deactivate a listing (the data is kept, buyers no longer see it)
async function deactivateProduct(req, res) {
  try {
    const pool = await getPool();
    await pool
      .request()
      .input('id', sql.Int, req.product.product_id)
      .query("UPDATE Products SET status = 'inactive' WHERE product_id = @id");
    res.json({ message: 'Product deactivated', product_id: req.product.product_id });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
}

// Seller: upload images (field name: images)
async function addImages(req, res) {
  const files = req.files || [];
  if (files.length === 0) {
    return res.status(400).json({ error: 'Please attach at least one image (field name: images)' });
  }
  const cleanup = () => files.forEach((f) => fs.unlink(f.path, () => {}));

  try {
    const pool = await getPool();
    const id = req.product.product_id;

    const count = await pool
      .request()
      .input('id', sql.Int, id)
      .query(`SELECT COUNT(*) AS n, ISNULL(MAX(sort_order), -1) AS max_order
              FROM Product_Images WHERE product_id = @id`);
    const { n, max_order } = count.recordset[0];

    if (n + files.length > MAX_IMAGES) {
      cleanup();
      return res.status(400).json({ error: `A product can have at most ${MAX_IMAGES} images` });
    }

    const urls = [];
    let order = max_order + 1;
    for (const f of files) {
      const url = `/uploads/${f.filename}`;
      await pool
        .request()
        .input('product_id', sql.Int, id)
        .input('image_url', sql.NVarChar(500), url)
        .input('sort_order', sql.Int, order++)
        .query(`INSERT INTO Product_Images (product_id, image_url, sort_order)
                VALUES (@product_id, @image_url, @sort_order)`);
      urls.push(url);
    }
    res.status(201).json({ message: 'Images added', images: urls });
  } catch (err) {
    cleanup();
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
}

module.exports = { ownProduct, myProducts, updateProduct, deactivateProduct, addImages };