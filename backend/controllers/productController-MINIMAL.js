/**
 * Product Controller - MINIMAL VERSION (No JOINs)
 * This version works even if Categories/Users tables don't exist
 */

const { sql, getPool } = require('../config/db');

/**
 * Get all products - MINIMAL (no joins, guaranteed to work)
 */
async function getAllProducts(req, res) {
  try {
    console.log('📦 getAllProducts called');
    
    const pool = await getPool();
    console.log('✅ Database connected');
    
    // Simple query - ONLY Products table, NO JOINS
    const query = `
      SELECT 
        ProductID,
        ProductName,
        Description,
        Price,
        StockQuantity,
        CategoryID,
        Condition,
        ImageURL,
        Rating,
        ReviewCount,
        SoldCount,
        IsActive,
        CreatedAt
      FROM Products
      WHERE IsActive = 1
      ORDER BY CreatedAt DESC
    `;
    
    console.log('🔍 Executing query...');
    const result = await pool.request().query(query);
    
    console.log(`✅ Success! Found ${result.recordset.length} products`);
    
    res.json({
      success: true,
      products: result.recordset,
      count: result.recordset.length,
      total: result.recordset.length
    });
    
  } catch (err) {
    console.error('❌ ERROR in getAllProducts:');
    console.error('Message:', err.message);
    console.error('Full error:', err);
    
    res.status(500).json({ 
      success: false,
      error: 'Failed to fetch products',
      message: err.message,
      details: process.env.NODE_ENV === 'development' ? err.stack : undefined
    });
  }
}

/**
 * Get single product by ID
 */
async function getProductById(req, res) {
  try {
    const pool = await getPool();
    const { id } = req.params;
    
    const result = await pool
      .request()
      .input('id', sql.Int, parseInt(id))
      .query(`
        SELECT 
          ProductID,
          ProductName,
          Description,
          Price,
          StockQuantity,
          CategoryID,
          Condition,
          ImageURL,
          Rating,
          ReviewCount,
          SoldCount,
          IsActive,
          CreatedAt
        FROM Products
        WHERE ProductID = @id AND IsActive = 1
      `);
    
    if (result.recordset.length === 0) {
      return res.status(404).json({ 
        success: false,
        error: 'Product not found' 
      });
    }
    
    res.json({
      success: true,
      product: result.recordset[0]
    });
    
  } catch (err) {
    console.error('Error fetching product:', err);
    res.status(500).json({ 
      success: false,
      error: 'Failed to fetch product details',
      message: err.message
    });
  }
}

/**
 * Create new product
 */
async function createProduct(req, res) {
  try {
    const pool = await getPool();
    const { 
      productName,
      description, 
      price, 
      stockQuantity, 
      categoryId,
      condition 
    } = req.body;
    
    if (!productName || !price) {
      return res.status(400).json({ 
        success: false,
        error: 'Product name and price are required' 
      });
    }
    
    const sellerId = req.user?.userId || req.user?.UserID || 1;
    
    let imageURL = '/uploads/default-product.jpg';
    if (req.file) {
      imageURL = `/uploads/${req.file.filename}`;
    }
    
    const result = await pool
      .request()
      .input('productName', sql.NVarChar(255), productName)
      .input('description', sql.NVarChar(sql.MAX), description || '')
      .input('price', sql.Decimal(10, 2), parseFloat(price))
      .input('stockQuantity', sql.Int, parseInt(stockQuantity) || 0)
      .input('categoryId', sql.Int, categoryId ? parseInt(categoryId) : null)
      .input('sellerId', sql.Int, sellerId)
      .input('condition', sql.NVarChar(50), condition || 'New')
      .input('imageURL', sql.NVarChar(500), imageURL)
      .query(`
        INSERT INTO Products (
          ProductName, Description, Price, StockQuantity, 
          CategoryID, SellerID, Condition, ImageURL, IsActive
        )
        OUTPUT INSERTED.ProductID
        VALUES (
          @productName, @description, @price, @stockQuantity,
          @categoryId, @sellerId, @condition, @imageURL, 1
        )
      `);
    
    const productId = result.recordset[0].ProductID;
    
    res.status(201).json({
      success: true,
      message: 'Product created successfully',
      productId
    });
    
  } catch (err) {
    console.error('Error creating product:', err);
    res.status(500).json({ 
      success: false,
      error: 'Failed to create product',
      message: err.message
    });
  }
}

/**
 * Update product
 */
async function updateProduct(req, res) {
  try {
    const pool = await getPool();
    const { id } = req.params;
    const { 
      productName,
      description, 
      price, 
      stockQuantity, 
      categoryId,
      condition 
    } = req.body;
    
    await pool
      .request()
      .input('id', sql.Int, parseInt(id))
      .input('productName', sql.NVarChar(255), productName)
      .input('description', sql.NVarChar(sql.MAX), description)
      .input('price', sql.Decimal(10, 2), parseFloat(price))
      .input('stockQuantity', sql.Int, parseInt(stockQuantity))
      .input('categoryId', sql.Int, categoryId ? parseInt(categoryId) : null)
      .input('condition', sql.NVarChar(50), condition)
      .query(`
        UPDATE Products
        SET 
          ProductName = @productName,
          Description = @description,
          Price = @price,
          StockQuantity = @stockQuantity,
          CategoryID = @categoryId,
          Condition = @condition,
          UpdatedAt = GETDATE()
        WHERE ProductID = @id
      `);
    
    res.json({
      success: true,
      message: 'Product updated successfully'
    });
    
  } catch (err) {
    console.error('Error updating product:', err);
    res.status(500).json({ 
      success: false,
      error: 'Failed to update product',
      message: err.message
    });
  }
}

/**
 * Delete product (soft delete)
 */
async function deleteProduct(req, res) {
  try {
    const pool = await getPool();
    const { id } = req.params;
    
    await pool
      .request()
      .input('id', sql.Int, parseInt(id))
      .query(`
        UPDATE Products
        SET IsActive = 0, UpdatedAt = GETDATE()
        WHERE ProductID = @id
      `);
    
    res.json({
      success: true,
      message: 'Product deleted successfully'
    });
    
  } catch (err) {
    console.error('Error deleting product:', err);
    res.status(500).json({ 
      success: false,
      error: 'Failed to delete product',
      message: err.message
    });
  }
}

/**
 * Search products
 */
async function searchProducts(req, res) {
  try {
    const pool = await getPool();
    const { q } = req.query;
    
    if (!q || q.trim() === '') {
      return res.status(400).json({ 
        success: false,
        error: 'Search query is required' 
      });
    }
    
    const result = await pool
      .request()
      .input('search', sql.NVarChar, `%${q.trim()}%`)
      .query(`
        SELECT 
          ProductID,
          ProductName,
          Description,
          Price,
          StockQuantity,
          Rating,
          ReviewCount,
          ImageURL
        FROM Products
        WHERE IsActive = 1
          AND (ProductName LIKE @search OR Description LIKE @search)
        ORDER BY CreatedAt DESC
      `);
    
    res.json({
      success: true,
      products: result.recordset,
      count: result.recordset.length
    });
    
  } catch (err) {
    console.error('Error searching products:', err);
    res.status(500).json({ 
      success: false,
      error: 'Failed to search products',
      message: err.message
    });
  }
}

/**
 * Get products by category
 */
async function getProductsByCategory(req, res) {
  try {
    const pool = await getPool();
    const { categoryId } = req.params;
    
    const result = await pool
      .request()
      .input('categoryId', sql.Int, parseInt(categoryId))
      .query(`
        SELECT 
          ProductID,
          ProductName,
          Description,
          Price,
          StockQuantity,
          Rating,
          ReviewCount,
          ImageURL
        FROM Products
        WHERE IsActive = 1 AND CategoryID = @categoryId
        ORDER BY CreatedAt DESC
      `);
    
    res.json({
      success: true,
      products: result.recordset,
      count: result.recordset.length
    });
    
  } catch (err) {
    console.error('Error fetching category products:', err);
    res.status(500).json({ 
      success: false,
      error: 'Failed to fetch products',
      message: err.message
    });
  }
}

/**
 * Get seller's products
 */
async function getSellerProducts(req, res) {
  try {
    const pool = await getPool();
    const { sellerId } = req.params;
    
    const result = await pool
      .request()
      .input('sellerId', sql.Int, parseInt(sellerId))
      .query(`
        SELECT 
          ProductID,
          ProductName,
          Description,
          Price,
          StockQuantity,
          Rating,
          ReviewCount,
          IsActive,
          ImageURL,
          CreatedAt
        FROM Products
        WHERE SellerID = @sellerId
        ORDER BY CreatedAt DESC
      `);
    
    res.json({
      success: true,
      products: result.recordset,
      count: result.recordset.length
    });
    
  } catch (err) {
    console.error('Error fetching seller products:', err);
    res.status(500).json({ 
      success: false,
      error: 'Failed to fetch products',
      message: err.message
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
  getSellerProducts
};
