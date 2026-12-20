const { sql, getPool } = require('../config/db');

async function listWishlist(req, res) {
  try {
    const pool = await getPool();
    const result = await pool.request()
      .input('user_id', sql.Int, req.user.user_id)
      .query(`SELECT w.ProductID, w.AddedAt
              FROM Wishlist w
              WHERE w.UserID = @user_id
              ORDER BY w.AddedAt DESC`);
    res.json({ products: result.recordset });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to load wishlist' });
  }
}

async function addWishlist(req, res) {
  const productId = parseInt(req.body.productId, 10);
  if (!Number.isInteger(productId)) {
    return res.status(400).json({ error: 'Valid productId is required' });
  }

  try {
    const pool = await getPool();
    await pool.request()
      .input('user_id', sql.Int, req.user.user_id)
      .input('product_id', sql.Int, productId)
      .query(`IF NOT EXISTS (
                SELECT 1 FROM Wishlist WHERE UserID = @user_id AND ProductID = @product_id
              )
              INSERT INTO Wishlist (UserID, ProductID) VALUES (@user_id, @product_id)`);
    res.status(201).json({ message: 'Added to wishlist', productId });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to add to wishlist' });
  }
}

async function removeWishlist(req, res) {
  const productId = parseInt(req.params.productId, 10);
  if (!Number.isInteger(productId)) {
    return res.status(400).json({ error: 'Invalid product id' });
  }

  try {
    const pool = await getPool();
    await pool.request()
      .input('user_id', sql.Int, req.user.user_id)
      .input('product_id', sql.Int, productId)
      .query('DELETE FROM Wishlist WHERE UserID = @user_id AND ProductID = @product_id');
    res.json({ message: 'Removed from wishlist', productId });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to remove from wishlist' });
  }
}

module.exports = { listWishlist, addWishlist, removeWishlist };
