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
      .query(`SELECT ProductID AS product_id, SellerID AS seller_id, ProductName, IsActive AS status
              FROM Products
              WHERE ProductID = @id AND IsActive = 1`);
    const product = r.recordset[0];
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }
    if (!req.user.roles.includes('admin') && product.seller_id !== req.user.user_id) {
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
        SELECT p.ProductID,
               p.ProductID AS ProductID,
               p.ProductName AS name,
               p.ProductName AS ProductName,
               p.ProductNameOromoo,
               p.Description,
               p.DescriptionOromoo,
               p.Price,
               p.Condition,
               p.StockQuantity,
               ISNULL(p.DiscountPercentage, 0) AS DiscountPercentage,
               ISNULL(p.LowStockThreshold, 5) AS LowStockThreshold,
               p.IsActive AS status, p.CategoryID, p.CreatedAt,
               p.SoldCount,
               p.Rating,
               p.ImageURL
        FROM Products p
        WHERE p.SellerID = @seller_id AND p.IsActive = 1
        ORDER BY p.CreatedAt DESC, p.ProductID DESC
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

  if (body.ProductName !== undefined) {
    body.translations = body.translations || {};
    body.translations.en = {
      name: body.ProductName,
      description: body.Description,
    };
    if (body.ProductNameOromoo !== undefined) {
      body.translations.om = {
        name: body.ProductNameOromoo,
        description: body.DescriptionOromoo,
      };
    }
  }
  if (body.Price !== undefined) body.price = body.Price;
  if (body.StockQuantity !== undefined) body.stock_quantity = body.StockQuantity;
  if (body.CategoryID !== undefined) body.category_id = body.CategoryID;
  if (body.DiscountPercentage !== undefined) body.DiscountPercentage = body.DiscountPercentage;
  if (body.Condition !== undefined) {
    const condition = String(body.Condition).toLower();
    body.item_condition = condition.includes('used') ? 'used' : condition.includes('refurb') ? 'refurbished' : 'new';
  }

  const sets = [];
  const inputs = [];

  if (body.ProductName !== undefined) {
    inputs.push(['name', sql.NVarChar(255), body.ProductName.trim()]);
    sets.push('ProductName = @name');
  }
  if (body.ProductNameOromoo !== undefined) {
    inputs.push(['name_om', sql.NVarChar(255), body.ProductNameOromoo.trim()]);
    sets.push('ProductNameOromoo = @name_om');
  }
  if (body.Description !== undefined) {
    inputs.push(['description', sql.NVarChar(sql.MAX), body.Description]);
    sets.push('Description = @description');
  }
  if (body.DescriptionOromoo !== undefined) {
    inputs.push(['description_om', sql.NVarChar(sql.MAX), body.DescriptionOromoo]);
    sets.push('DescriptionOromoo = @description_om');
  }

  if (body.price !== undefined) {
    const price = Number(body.price);
    if (!(price > 0) || price > 9999999999) {
      return res.status(400).json({ error: 'price must be a number greater than 0 (ETB)' });
    }
    inputs.push(['price', sql.Decimal(12, 2), price]);
    sets.push('Price = @price');
  }
  if (body.stock_quantity !== undefined) {
    const stock = parseInt(body.stock_quantity, 10);
    if (!Number.isInteger(stock) || stock < 0) {
      return res.status(400).json({ error: 'stock_quantity must be 0 or more' });
    }
    inputs.push(['stock', sql.Int, stock]);
    sets.push('StockQuantity = @stock');
  }
  if (body.DiscountPercentage !== undefined) {
    const discount = Math.min(100, Math.max(0, Number(body.DiscountPercentage)));
    if (!Number.isFinite(discount)) {
      return res.status(400).json({ error: 'DiscountPercentage must be a number between 0 and 100' });
    }
    inputs.push(['discount', sql.Decimal(5, 2), discount]);
    sets.push('DiscountPercentage = @discount');
  }
  if (body.LowStockThreshold !== undefined) {
    const threshold = parseInt(body.LowStockThreshold, 10);
    if (!Number.isInteger(threshold) || threshold < 0) {
      return res.status(400).json({ error: 'LowStockThreshold must be 0 or more' });
    }
    inputs.push(['low_stock', sql.Int, threshold]);
    sets.push('LowStockThreshold = @low_stock');
  }
  if (body.item_condition !== undefined) {
    if (!CONDITIONS.includes(body.item_condition)) {
      return res.status(400).json({ error: 'item_condition must be new, used or refurbished' });
    }
    inputs.push(['condition', sql.NVarChar(20), body.item_condition]);
    sets.push('Condition = @condition');
  }
  if (body.status !== undefined) {
    if (!['active', 'inactive'].includes(body.status)) {
      return res.status(400).json({ error: 'status must be active or inactive' });
    }
    inputs.push(['status', sql.Bit, body.status === 'active']);
    sets.push('IsActive = @status');
  }
  let categoryId = null;
  if (body.category_id !== undefined) {
    categoryId = parseInt(body.category_id, 10);
    if (!Number.isInteger(categoryId)) {
      return res.status(400).json({ error: 'category_id is not valid' });
    }
    inputs.push(['category_id', sql.Int, categoryId]);
    sets.push('CategoryID = @category_id');
  }

  const translations = body.translations || {};
  const changedLangs = [];

  if (sets.length === 0 && changedLangs.length === 0) {
    return res.status(400).json({ error: 'Nothing to update' });
  }

  try {
    const pool = await getPool();

    if (categoryId !== null) {
      const cat = await pool
        .request()
        .input('cid', sql.Int, categoryId)
        .query('SELECT 1 AS ok FROM Categories WHERE CategoryID = @cid AND IsActive = 1');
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
        await r.query(`UPDATE Products SET ${sets.join(', ')} WHERE ProductID = @id`);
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

      if (req.file) {
        await pool
          .request()
          .input('product_id', sql.Int, id)
          .input('image_url', sql.NVarChar(500), `/uploads/${req.file.filename}`)
          .input('sort_order', sql.Int, 0)
          .query(`DELETE FROM Product_Images WHERE ProductID = @product_id;
                  INSERT INTO Product_Images (ProductID, ImageURL, sort_order)
                  VALUES (@product_id, @image_url, @sort_order)`);
      }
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
      .query("UPDATE Products SET IsActive = 0 WHERE ProductID = @id");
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
              FROM Product_Images WHERE ProductID = @id`);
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
        .query(`INSERT INTO Product_Images (ProductID, ImageURL, sort_order)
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