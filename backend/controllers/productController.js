/**
 * Product Controller
 * Handles listing, filtering, searching, details, creation, updating, and deletion of products.
 */

const { sql, getPool } = require('../config/db');

let schemaCache = null;

/**
 * Inspect database columns once so queries remain compatible across schema versions
 * (e.g., URGENT_FIX_PRODUCTS_TABLE.sql vs FINAL_COMPLETE_FIX.sql).
 */
async function getSchemaInfo(pool) {
  if (schemaCache) return schemaCache;

  const result = await pool.request().query(`
    SELECT TABLE_NAME, COLUMN_NAME
    FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_NAME IN ('Products', 'Categories', 'Users')
  `);

  const byTable = {
    Products: new Set(),
    Categories: new Set(),
    Users: new Set(),
  };

  for (const row of result.recordset) {
    if (byTable[row.TABLE_NAME]) {
      byTable[row.TABLE_NAME].add(row.COLUMN_NAME);
    }
  }

  schemaCache = {
    products: byTable.Products,
    categories: byTable.Categories,
    users: byTable.Users,
  };

  return schemaCache;
}

function pickField(body, pascalKey, camelKey) {
  if (body[pascalKey] !== undefined) return body[pascalKey];
  return body[camelKey];
}

function buildProductSelect(schema, alias = 'p') {
  const p = schema.products;
  const cols = [
    `${alias}.ProductID`,
    `${alias}.ProductName`,
    `${alias}.Description`,
    `${alias}.Price`,
    `${alias}.StockQuantity`,
    `${alias}.CategoryID`,
    `${alias}.Condition`,
    `${alias}.ImageURL`,
    p.has('Rating') ? `${alias}.Rating` : 'CAST(0.0 AS DECIMAL(3,2)) AS Rating',
    p.has('ReviewCount') ? `${alias}.ReviewCount` : '0 AS ReviewCount',
    p.has('SoldCount') ? `${alias}.SoldCount` : '0 AS SoldCount',
    `${alias}.IsActive`,
    `${alias}.CreatedAt`,
  ];

  if (p.has('SellerID')) cols.push(`${alias}.SellerID`);
  if (p.has('ProductNameOromoo')) cols.push(`${alias}.ProductNameOromoo`);
  if (p.has('ProductNameAmharic')) cols.push(`${alias}.ProductNameAmharic`);
  if (p.has('DescriptionOromoo')) cols.push(`${alias}.DescriptionOromoo`);
  if (p.has('DescriptionAmharic')) cols.push(`${alias}.DescriptionAmharic`);
  if (p.has('OriginalLanguage')) cols.push(`${alias}.OriginalLanguage`);

  return cols;
}

/**
 * Get all active products with optional search, category, price range, sorting, and pagination
 */
async function getAllProducts(req, res) {
  try {
    const pool = await getPool();
    const schema = await getSchemaInfo(pool);

    const cols = buildProductSelect(schema, 'p');
    let joins = '';

    if (schema.categories.has('CategoryID') && schema.categories.has('CategoryName')) {
      cols.push('c.CategoryName');
      if (schema.categories.has('CategoryNameOromoo')) {
        cols.push('c.CategoryNameOromoo');
      }
      if (schema.categories.has('CategoryNameAmharic')) {
        cols.push('c.CategoryNameAmharic');
      }
      joins += ' LEFT JOIN Categories c ON p.CategoryID = c.CategoryID';
    }

    if (schema.products.has('SellerID') && schema.users.has('UserID') && schema.users.has('FullName')) {
      cols.push('u.FullName AS SellerName');
      joins += ' LEFT JOIN Users u ON p.SellerID = u.UserID';
    }

    let query = `
      SELECT
        ${cols.join(',\n        ')}
      FROM Products p
      ${joins}
      WHERE p.IsActive = 1
    `;

    const request = pool.request();

    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    if (search) {
      const searchClauses = ['p.ProductName LIKE @search', 'p.Description LIKE @search'];
      if (schema.products.has('ProductNameOromoo')) {
        searchClauses.push('p.ProductNameOromoo LIKE @search');
      }
      if (schema.products.has('DescriptionOromoo')) {
        searchClauses.push('p.DescriptionOromoo LIKE @search');
      }
      query += ` AND (${searchClauses.join(' OR ')})`;
      request.input('search', sql.NVarChar, `%${search}%`);
    }

    const rawCategory = req.query.category ?? req.query.categoryId;
    if (rawCategory !== undefined && rawCategory !== '') {
      const categoryId = parseInt(rawCategory, 10);
      if (Number.isInteger(categoryId) && categoryId > 0) {
        query += ' AND p.CategoryID = @category';
        request.input('category', sql.Int, categoryId);
      }
    }

    if (req.query.minPrice !== undefined && req.query.minPrice !== '') {
      const minPrice = Number(req.query.minPrice);
      if (Number.isFinite(minPrice) && minPrice >= 0) {
        query += ' AND p.Price >= @minPrice';
        request.input('minPrice', sql.Decimal(12, 2), minPrice);
      }
    }

    if (req.query.maxPrice !== undefined && req.query.maxPrice !== '') {
      const maxPrice = Number(req.query.maxPrice);
      if (Number.isFinite(maxPrice) && maxPrice >= 0) {
        query += ' AND p.Price <= @maxPrice';
        request.input('maxPrice', sql.Decimal(12, 2), maxPrice);
      }
    }

    const rawCondition = typeof req.query.condition === 'string' ? req.query.condition.trim() : '';
    if (rawCondition) {
      query += ' AND p.Condition = @condition';
      request.input('condition', sql.NVarChar(50), rawCondition);
    }

    const sortBy = req.query.sortBy || 'newest';
    switch (sortBy) {
      case 'price-low':
      case 'price_asc':
        query += ' ORDER BY p.Price ASC, p.ProductID DESC';
        break;
      case 'price-high':
      case 'price_desc':
        query += ' ORDER BY p.Price DESC, p.ProductID DESC';
        break;
      case 'popular':
        query += schema.products.has('SoldCount')
          ? ' ORDER BY p.SoldCount DESC, p.ProductID DESC'
          : ' ORDER BY p.CreatedAt DESC, p.ProductID DESC';
        break;
      case 'rating':
        query += schema.products.has('Rating')
          ? ' ORDER BY p.Rating DESC, p.ProductID DESC'
          : ' ORDER BY p.CreatedAt DESC, p.ProductID DESC';
        break;
      case 'newest':
      default:
        query += ' ORDER BY p.CreatedAt DESC, p.ProductID DESC';
        break;
    }

    const result = await request.query(query);
    const allProducts = result.recordset;
    const total = allProducts.length;

    const hasPageParam = req.query.page !== undefined || req.query.limit !== undefined;
    if (hasPageParam) {
      const page = Math.max(1, parseInt(req.query.page, 10) || 1);
      const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 12));
      const start = (page - 1) * limit;
      const paged = allProducts.slice(start, start + limit);

      return res.json({
        success: true,
        products: paged,
        count: paged.length,
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      });
    }

    res.json({
      success: true,
      products: allProducts,
      count: total,
      total,
    });
  } catch (err) {
    if (err.number === 207) schemaCache = null;
    console.error('Error in getAllProducts:', err);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch products',
      message: err.message,
      details: process.env.NODE_ENV === 'development' ? err.stack : undefined,
    });
  }
}

/**
 * Get single product by ID
 */
async function getProductById(req, res) {
  const id = parseInt(req.params.id, 10);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({
      success: false,
      error: 'Invalid product ID',
      message: 'Invalid product ID',
    });
  }

  try {
    const pool = await getPool();
    const schema = await getSchemaInfo(pool);

    const cols = buildProductSelect(schema, 'p');
    let joins = '';

    if (schema.categories.has('CategoryID') && schema.categories.has('CategoryName')) {
      cols.push('c.CategoryName');
      if (schema.categories.has('CategoryNameOromoo')) {
        cols.push('c.CategoryNameOromoo');
      }
      if (schema.categories.has('CategoryNameAmharic')) {
        cols.push('c.CategoryNameAmharic');
      }
      joins += ' LEFT JOIN Categories c ON p.CategoryID = c.CategoryID';
    }

    if (schema.products.has('SellerID') && schema.users.has('UserID') && schema.users.has('FullName')) {
      cols.push('u.FullName AS SellerName');
      joins += ' LEFT JOIN Users u ON p.SellerID = u.UserID';
    }

    const result = await pool
      .request()
      .input('id', sql.Int, id)
      .query(`
        SELECT
          ${cols.join(',\n          ')}
        FROM Products p
        ${joins}
        WHERE p.ProductID = @id AND p.IsActive = 1
      `);

    if (result.recordset.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Product not found',
        message: 'Product not found',
      });
    }

    res.json({
      success: true,
      product: result.recordset[0],
    });
  } catch (err) {
    if (err.number === 207) schemaCache = null;
    console.error('Error fetching product:', err);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch product details',
      message: err.message,
    });
  }
}

/**
 * Create new product (Seller/Admin)
 * Supports both PascalCase and camelCase request fields and multipart image uploads.
 */
async function createProduct(req, res) {
  try {
    const pool = await getPool();
    const schema = await getSchemaInfo(pool);
    const body = req.body || {};

    const rawName = pickField(body, 'ProductName', 'productName');
    const rawNameOromoo = pickField(body, 'ProductNameOromoo', 'productNameOromoo');
    const rawDescription = pickField(body, 'Description', 'description');
    const rawDescriptionOromoo = pickField(body, 'DescriptionOromoo', 'descriptionOromoo');
    const rawPrice = pickField(body, 'Price', 'price');
    const rawStock = pickField(body, 'StockQuantity', 'stockQuantity');
    const rawCategoryId = pickField(body, 'CategoryID', 'categoryId');
    const rawCondition = pickField(body, 'Condition', 'condition');

    const productName = typeof rawName === 'string' ? rawName.trim() : '';
    const price = Number(rawPrice);
    const stockQuantity = rawStock !== undefined && rawStock !== '' ? parseInt(rawStock, 10) : 0;
    const categoryId = rawCategoryId !== undefined && rawCategoryId !== '' ? parseInt(rawCategoryId, 10) : null;

    if (!productName) {
      return res.status(400).json({
        success: false,
        error: 'Product name is required',
        message: 'Product name is required',
      });
    }

    if (!Number.isFinite(price) || price <= 0) {
      return res.status(400).json({
        success: false,
        error: 'Price must be a valid number greater than 0',
        message: 'Price must be a valid number greater than 0',
      });
    }

    if (!Number.isInteger(stockQuantity) || stockQuantity < 0) {
      return res.status(400).json({
        success: false,
        error: 'Stock quantity must be a whole number of 0 or more',
        message: 'Stock quantity must be a whole number of 0 or more',
      });
    }

    if (categoryId !== null && (!Number.isInteger(categoryId) || categoryId <= 0)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid category ID',
        message: 'Invalid category ID',
      });
    }

    if (categoryId !== null && schema.categories.has('CategoryID')) {
      const catCheck = await pool
        .request()
        .input('catId', sql.Int, categoryId)
        .query('SELECT CategoryID FROM Categories WHERE CategoryID = @catId');
      if (catCheck.recordset.length === 0) {
        return res.status(400).json({
          success: false,
          error: 'Selected category does not exist',
          message: 'Selected category does not exist',
        });
      }
    }

    const sellerId = req.user?.UserID || req.user?.userId || 1;
    const imageURL = req.file
      ? `/uploads/${req.file.filename}`
      : (typeof body.ImageURL === 'string' && body.ImageURL.trim()) ||
        (typeof body.imageUrl === 'string' && body.imageUrl.trim()) ||
        null;

    const insertCols = [
      'ProductName',
      'Description',
      'Price',
      'StockQuantity',
      'CategoryID',
      'SellerID',
      'Condition',
      'ImageURL',
      'IsActive',
    ];
    const insertVals = [
      '@productName',
      '@description',
      '@price',
      '@stockQuantity',
      '@categoryId',
      '@sellerId',
      '@condition',
      '@imageURL',
      '1',
    ];

    const request = pool
      .request()
      .input('productName', sql.NVarChar(255), productName)
      .input('description', sql.NVarChar(sql.MAX), rawDescription ? String(rawDescription).trim() : '')
      .input('price', sql.Decimal(12, 2), price)
      .input('stockQuantity', sql.Int, stockQuantity)
      .input('categoryId', sql.Int, categoryId)
      .input('sellerId', sql.Int, sellerId)
      .input('condition', sql.NVarChar(50), rawCondition ? String(rawCondition).trim() : 'New')
      .input('imageURL', sql.NVarChar(500), imageURL);

    if (schema.products.has('ProductNameOromoo')) {
      insertCols.push('ProductNameOromoo');
      insertVals.push('@productNameOromoo');
      request.input(
        'productNameOromoo',
        sql.NVarChar(255),
        rawNameOromoo ? String(rawNameOromoo).trim() : productName
      );
    }

    if (schema.products.has('DescriptionOromoo')) {
      insertCols.push('DescriptionOromoo');
      insertVals.push('@descriptionOromoo');
      const descFallback = rawDescription ? String(rawDescription).trim() : '';
      request.input(
        'descriptionOromoo',
        sql.NVarChar(sql.MAX),
        rawDescriptionOromoo ? String(rawDescriptionOromoo).trim() : descFallback
      );
    }

    const result = await request.query(`
      INSERT INTO Products (${insertCols.join(', ')})
      OUTPUT INSERTED.*
      VALUES (${insertVals.join(', ')})
    `);

    const createdProduct = result.recordset[0];

    res.status(201).json({
      success: true,
      message: 'Product created successfully',
      productId: createdProduct.ProductID,
      product: createdProduct,
    });
  } catch (err) {
    console.error('Error creating product:', err);
    res.status(500).json({
      success: false,
      error: 'Failed to create product',
      message: err.message,
    });
  }
}

/**
 * Update product (partial updates supported, owner or admin only)
 */
async function updateProduct(req, res) {
  const id = parseInt(req.params.id, 10);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({
      success: false,
      error: 'Invalid product ID',
      message: 'Invalid product ID',
    });
  }

  try {
    const pool = await getPool();
    const schema = await getSchemaInfo(pool);

    const existingResult = await pool
      .request()
      .input('id', sql.Int, id)
      .query('SELECT ProductID, SellerID, IsActive FROM Products WHERE ProductID = @id');

    if (existingResult.recordset.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Product not found',
        message: 'Product not found',
      });
    }

    const existing = existingResult.recordset[0];
    const userId = req.user?.UserID || req.user?.userId;
    const isAdmin = req.user?.roles?.includes('admin') || req.user?.role === 'admin';
    if (!isAdmin && existing.SellerID && userId && existing.SellerID !== userId) {
      return res.status(403).json({
        success: false,
        error: 'You can only update your own products',
        message: 'You can only update your own products',
      });
    }

    const body = req.body || {};
    const sets = [];
    const request = pool.request().input('id', sql.Int, id);

    const rawName = pickField(body, 'ProductName', 'productName');
    if (rawName !== undefined) {
      const trimmed = String(rawName).trim();
      if (!trimmed) {
        return res.status(400).json({
          success: false,
          error: 'Product name cannot be empty',
          message: 'Product name cannot be empty',
        });
      }
      request.input('productName', sql.NVarChar(255), trimmed);
      sets.push('ProductName = @productName');
    }

    const rawNameOromoo = pickField(body, 'ProductNameOromoo', 'productNameOromoo');
    if (rawNameOromoo !== undefined && schema.products.has('ProductNameOromoo')) {
      request.input('productNameOromoo', sql.NVarChar(255), String(rawNameOromoo).trim());
      sets.push('ProductNameOromoo = @productNameOromoo');
    }

    const rawDescription = pickField(body, 'Description', 'description');
    if (rawDescription !== undefined) {
      request.input('description', sql.NVarChar(sql.MAX), String(rawDescription));
      sets.push('Description = @description');
    }

    const rawDescriptionOromoo = pickField(body, 'DescriptionOromoo', 'descriptionOromoo');
    if (rawDescriptionOromoo !== undefined && schema.products.has('DescriptionOromoo')) {
      request.input('descriptionOromoo', sql.NVarChar(sql.MAX), String(rawDescriptionOromoo));
      sets.push('DescriptionOromoo = @descriptionOromoo');
    }

    const rawPrice = pickField(body, 'Price', 'price');
    if (rawPrice !== undefined) {
      const price = Number(rawPrice);
      if (!Number.isFinite(price) || price <= 0) {
        return res.status(400).json({
          success: false,
          error: 'Price must be greater than 0',
          message: 'Price must be greater than 0',
        });
      }
      request.input('price', sql.Decimal(12, 2), price);
      sets.push('Price = @price');
    }

    const rawStock = pickField(body, 'StockQuantity', 'stockQuantity');
    if (rawStock !== undefined) {
      const stock = parseInt(rawStock, 10);
      if (!Number.isInteger(stock) || stock < 0) {
        return res.status(400).json({
          success: false,
          error: 'Stock quantity must be 0 or more',
          message: 'Stock quantity must be 0 or more',
        });
      }
      request.input('stockQuantity', sql.Int, stock);
      sets.push('StockQuantity = @stockQuantity');
    }

    const rawCategoryId = pickField(body, 'CategoryID', 'categoryId');
    if (rawCategoryId !== undefined) {
      const categoryId = rawCategoryId === '' || rawCategoryId === null ? null : parseInt(rawCategoryId, 10);
      if (categoryId !== null && (!Number.isInteger(categoryId) || categoryId <= 0)) {
        return res.status(400).json({
          success: false,
          error: 'Invalid category ID',
          message: 'Invalid category ID',
        });
      }
      request.input('categoryId', sql.Int, categoryId);
      sets.push('CategoryID = @categoryId');
    }

    const rawCondition = pickField(body, 'Condition', 'condition');
    if (rawCondition !== undefined) {
      request.input('condition', sql.NVarChar(50), String(rawCondition).trim());
      sets.push('Condition = @condition');
    }

    if (req.file) {
      request.input('imageURL', sql.NVarChar(500), `/uploads/${req.file.filename}`);
      sets.push('ImageURL = @imageURL');
    }

    if (sets.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'No fields provided to update',
        message: 'No fields provided to update',
      });
    }

    if (schema.products.has('UpdatedAt')) {
      sets.push('UpdatedAt = GETDATE()');
    }

    await request.query(`
      UPDATE Products
      SET ${sets.join(', ')}
      WHERE ProductID = @id
    `);

    const updatedResult = await pool
      .request()
      .input('id', sql.Int, id)
      .query(`SELECT ${buildProductSelect(schema, 'p').join(', ')} FROM Products p WHERE p.ProductID = @id`);

    res.json({
      success: true,
      message: 'Product updated successfully',
      product: updatedResult.recordset[0] || null,
    });
  } catch (err) {
    console.error('Error updating product:', err);
    res.status(500).json({
      success: false,
      error: 'Failed to update product',
      message: err.message,
    });
  }
}

/**
 * Delete product (soft delete, owner or admin only)
 */
async function deleteProduct(req, res) {
  const id = parseInt(req.params.id, 10);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({
      success: false,
      error: 'Invalid product ID',
      message: 'Invalid product ID',
    });
  }

  try {
    const pool = await getPool();
    const schema = await getSchemaInfo(pool);

    const existingResult = await pool
      .request()
      .input('id', sql.Int, id)
      .query('SELECT ProductID, SellerID FROM Products WHERE ProductID = @id AND IsActive = 1');

    if (existingResult.recordset.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Product not found',
        message: 'Product not found',
      });
    }

    const existing = existingResult.recordset[0];
    const userId = req.user?.UserID || req.user?.userId;
    const isAdmin = req.user?.roles?.includes('admin') || req.user?.role === 'admin';
    if (!isAdmin && existing.SellerID && userId && existing.SellerID !== userId) {
      return res.status(403).json({
        success: false,
        error: 'You can only delete your own products',
        message: 'You can only delete your own products',
      });
    }

    const updatedAtSql = schema.products.has('UpdatedAt') ? ', UpdatedAt = GETDATE()' : '';
    await pool
      .request()
      .input('id', sql.Int, id)
      .query(`
        UPDATE Products
        SET IsActive = 0${updatedAtSql}
        WHERE ProductID = @id
      `);

    res.json({
      success: true,
      message: 'Product deleted successfully',
    });
  } catch (err) {
    console.error('Error deleting product:', err);
    res.status(500).json({
      success: false,
      error: 'Failed to delete product',
      message: err.message,
    });
  }
}

/**
 * Search products
 */
async function searchProducts(req, res) {
  try {
    const pool = await getPool();
    const schema = await getSchemaInfo(pool);
    const { q } = req.query;

    if (!q || q.trim() === '') {
      return res.status(400).json({
        success: false,
        error: 'Search query is required',
        message: 'Search query is required',
      });
    }

    const cols = buildProductSelect(schema, 'p');
    const searchClauses = ['p.ProductName LIKE @search', 'p.Description LIKE @search'];
    if (schema.products.has('ProductNameOromoo')) {
      searchClauses.push('p.ProductNameOromoo LIKE @search');
    }
    if (schema.products.has('DescriptionOromoo')) {
      searchClauses.push('p.DescriptionOromoo LIKE @search');
    }

    const result = await pool
      .request()
      .input('search', sql.NVarChar, `%${q.trim()}%`)
      .query(`
        SELECT ${cols.join(', ')}
        FROM Products p
        WHERE p.IsActive = 1
          AND (${searchClauses.join(' OR ')})
        ORDER BY p.CreatedAt DESC, p.ProductID DESC
      `);

    res.json({
      success: true,
      products: result.recordset,
      count: result.recordset.length,
    });
  } catch (err) {
    console.error('Error searching products:', err);
    res.status(500).json({
      success: false,
      error: 'Failed to search products',
      message: err.message,
    });
  }
}

/**
 * Get products by category
 */
async function getProductsByCategory(req, res) {
  const categoryId = parseInt(req.params.categoryId, 10);
  if (!Number.isInteger(categoryId) || categoryId <= 0) {
    return res.status(400).json({
      success: false,
      error: 'Invalid category ID',
      message: 'Invalid category ID',
    });
  }

  try {
    const pool = await getPool();
    const schema = await getSchemaInfo(pool);
    const cols = buildProductSelect(schema, 'p');

    const result = await pool
      .request()
      .input('categoryId', sql.Int, categoryId)
      .query(`
        SELECT ${cols.join(', ')}
        FROM Products p
        WHERE p.IsActive = 1 AND p.CategoryID = @categoryId
        ORDER BY p.CreatedAt DESC, p.ProductID DESC
      `);

    res.json({
      success: true,
      products: result.recordset,
      count: result.recordset.length,
    });
  } catch (err) {
    console.error('Error fetching category products:', err);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch products',
      message: err.message,
    });
  }
}

/**
 * Get seller's products
 */
async function getSellerProducts(req, res) {
  const sellerId = parseInt(req.params.sellerId, 10);
  if (!Number.isInteger(sellerId) || sellerId <= 0) {
    return res.status(400).json({
      success: false,
      error: 'Invalid seller ID',
      message: 'Invalid seller ID',
    });
  }

  try {
    const pool = await getPool();
    const schema = await getSchemaInfo(pool);
    const cols = buildProductSelect(schema, 'p');
    let joins = '';

    if (schema.categories.has('CategoryID') && schema.categories.has('CategoryName')) {
      cols.push('c.CategoryName');
      if (schema.categories.has('CategoryNameOromoo')) {
        cols.push('c.CategoryNameOromoo');
      }
      if (schema.categories.has('CategoryNameAmharic')) {
        cols.push('c.CategoryNameAmharic');
      }
      joins += ' LEFT JOIN Categories c ON p.CategoryID = c.CategoryID';
    }

    if (schema.products.has('SellerID') && schema.users.has('UserID') && schema.users.has('FullName')) {
      cols.push('u.FullName AS SellerName');
      joins += ' LEFT JOIN Users u ON p.SellerID = u.UserID';
    }

    const result = await pool
      .request()
      .input('sellerId', sql.Int, sellerId)
      .query(`
        SELECT ${cols.join(', ')}
        FROM Products p
        ${joins}
        WHERE p.SellerID = @sellerId AND p.IsActive = 1
        ORDER BY p.CreatedAt DESC, p.ProductID DESC
      `);

    res.json({
      success: true,
      products: result.recordset,
      count: result.recordset.length,
    });
  } catch (err) {
    console.error('Error fetching seller products:', err);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch products',
      message: err.message,
    });
  }
}

module.exports = {
  getAllProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  searchProducts,
  getProductsByCategory,
  getSellerProducts,
};
