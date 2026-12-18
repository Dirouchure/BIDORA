const { sql, getPool } = require('../config/db');

// Get user's cart
exports.getCart = async (req, res) => {
  try {
    const pool = await getPool();
    const userId = req.user.UserID;

    const result = await pool.request()
      .input('UserID', sql.Int, userId)
      .query(`
        SELECT 
          ci.CartItemID,
          ci.ProductID,
          ci.Quantity,
          p.ProductName,
          p.Description,
          p.Price,
          p.StockQuantity,
          p.ImageURL,
          (ci.Quantity * p.Price) AS Subtotal
        FROM CartItems ci
        INNER JOIN Products p ON ci.ProductID = p.ProductID
        WHERE ci.UserID = @UserID AND p.IsActive = 1
        ORDER BY ci.CreatedAt DESC
      `);

    const items = result.recordset;
    const total = items.reduce((sum, item) => sum + item.Subtotal, 0);

    res.json({
      success: true,
      cart: {
        items: items,
        total: total,
        itemCount: items.length
      }
    });
  } catch (error) {
    console.error('Get cart error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch cart',
      error: error.message 
    });
  }
};

// Add item to cart
exports.addToCart = async (req, res) => {
  try {
    const pool = await getPool();
    const userId = req.user.UserID;
    const { productId, quantity = 1 } = req.body;

    if (!productId) {
      return res.status(400).json({ 
        success: false, 
        message: 'Product ID is required' 
      });
    }

    // Check if product exists and is active
    const productCheck = await pool.request()
      .input('ProductID', sql.Int, productId)
      .query('SELECT ProductID, StockQuantity FROM Products WHERE ProductID = @ProductID AND IsActive = 1');

    if (productCheck.recordset.length === 0) {
      return res.status(404).json({ 
        success: false, 
        message: 'Product not found or not available' 
      });
    }

    const product = productCheck.recordset[0];

    // Check stock availability
    if (product.StockQuantity < quantity) {
      return res.status(400).json({ 
        success: false, 
        message: `Only ${product.StockQuantity} items available in stock` 
      });
    }

    // Check if item already in cart
    const existingItem = await pool.request()
      .input('UserID', sql.Int, userId)
      .input('ProductID', sql.Int, productId)
      .query('SELECT CartItemID, Quantity FROM CartItems WHERE UserID = @UserID AND ProductID = @ProductID');

    if (existingItem.recordset.length > 0) {
      // Update quantity
      const newQuantity = existingItem.recordset[0].Quantity + quantity;
      
      if (newQuantity > product.StockQuantity) {
        return res.status(400).json({ 
          success: false, 
          message: `Cannot add more. Only ${product.StockQuantity} items available` 
        });
      }

      await pool.request()
        .input('CartItemID', sql.Int, existingItem.recordset[0].CartItemID)
        .input('Quantity', sql.Int, newQuantity)
        .query('UPDATE CartItems SET Quantity = @Quantity, UpdatedAt = GETDATE() WHERE CartItemID = @CartItemID');
    } else {
      // Add new item
      await pool.request()
        .input('UserID', sql.Int, userId)
        .input('ProductID', sql.Int, productId)
        .input('Quantity', sql.Int, quantity)
        .query('INSERT INTO CartItems (UserID, ProductID, Quantity) VALUES (@UserID, @ProductID, @Quantity)');
    }

    res.json({
      success: true,
      message: 'Product added to cart successfully'
    });
  } catch (error) {
    console.error('Add to cart error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to add product to cart',
      error: error.message 
    });
  }
};

// Update cart item quantity
exports.updateCartItem = async (req, res) => {
  try {
    const pool = await getPool();
    const userId = req.user.UserID;
    const cartItemId = req.params.itemId;
    const { quantity } = req.body;

    if (!quantity || quantity < 1) {
      return res.status(400).json({ 
        success: false, 
        message: 'Valid quantity is required' 
      });
    }

    // Check if cart item belongs to user and get product info
    const cartItem = await pool.request()
      .input('CartItemID', sql.Int, cartItemId)
      .input('UserID', sql.Int, userId)
      .query(`
        SELECT ci.CartItemID, ci.ProductID, p.StockQuantity
        FROM CartItems ci
        INNER JOIN Products p ON ci.ProductID = p.ProductID
        WHERE ci.CartItemID = @CartItemID AND ci.UserID = @UserID
      `);

    if (cartItem.recordset.length === 0) {
      return res.status(404).json({ 
        success: false, 
        message: 'Cart item not found' 
      });
    }

    const item = cartItem.recordset[0];

    // Check stock availability
    if (quantity > item.StockQuantity) {
      return res.status(400).json({ 
        success: false, 
        message: `Only ${item.StockQuantity} items available in stock` 
      });
    }

    // Update quantity
    await pool.request()
      .input('CartItemID', sql.Int, cartItemId)
      .input('Quantity', sql.Int, quantity)
      .query('UPDATE CartItems SET Quantity = @Quantity, UpdatedAt = GETDATE() WHERE CartItemID = @CartItemID');

    res.json({
      success: true,
      message: 'Cart updated successfully'
    });
  } catch (error) {
    console.error('Update cart error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to update cart',
      error: error.message 
    });
  }
};

// Remove item from cart
exports.removeFromCart = async (req, res) => {
  try {
    const pool = await getPool();
    const userId = req.user.UserID;
    const cartItemId = req.params.itemId;

    // Delete cart item (only if it belongs to the user)
    const result = await pool.request()
      .input('CartItemID', sql.Int, cartItemId)
      .input('UserID', sql.Int, userId)
      .query('DELETE FROM CartItems WHERE CartItemID = @CartItemID AND UserID = @UserID');

    if (result.rowsAffected[0] === 0) {
      return res.status(404).json({ 
        success: false, 
        message: 'Cart item not found' 
      });
    }

    res.json({
      success: true,
      message: 'Item removed from cart'
    });
  } catch (error) {
    console.error('Remove from cart error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to remove item from cart',
      error: error.message 
    });
  }
};

// Clear entire cart
exports.clearCart = async (req, res) => {
  try {
    const pool = await getPool();
    const userId = req.user.UserID;

    await pool.request()
      .input('UserID', sql.Int, userId)
      .query('DELETE FROM CartItems WHERE UserID = @UserID');

    res.json({
      success: true,
      message: 'Cart cleared successfully'
    });
  } catch (error) {
    console.error('Clear cart error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to clear cart',
      error: error.message 
    });
  }
};