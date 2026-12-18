const { sql, getPool } = require('../config/db');

const LANGUAGES = ['en', 'om', 'am'];
const MAX_QTY = 999;

// Find the buyer's cart, or create it the first time
async function getOrCreateCartId(pool, buyerId) {
  const find = () =>
    pool
      .request()
      .input('buyer_id', sql.Int, buyerId)
      .query('SELECT cart_id FROM Carts WHERE buyer_id = @buyer_id');

  let r = await find();
  if (r.recordset.length > 0) return r.recordset[0].cart_id;

  try {
    const ins = await pool
      .request()
      .input('buyer_id', sql.Int, buyerId)
      .query('INSERT INTO Carts (buyer_id) OUTPUT INSERTED.cart_id VALUES (@buyer_id)');
    return ins.recordset[0].cart_id;
  } catch (err) {
    // two requests at the same time: the other one created it first
    if (err.number === 2627 || err.number === 2601) {
      r = await find();
      return r.recordset[0].cart_id;
    }
    throw err;
  }
}

async function touchCart(pool, cartId) {
  await pool
    .request()
    .input('cart_id', sql.Int, cartId)
    .query('UPDATE Carts SET updated_at = SYSUTCDATETIME() WHERE cart_id = @cart_id');
}

// View the cart with subtotal and total (FR-049, FR-050)
async function getCart(req, res) {
  const lang = LANGUAGES.includes(req.query.lang) ? req.query.lang : 'en';
  try {
    const pool = await getPool();
    const result = await pool
      .request()
      .input('buyer_id', sql.Int, req.user.user_id)
      .input('lang', sql.NVarChar(5), lang)
      .query(`
        SELECT ci.product_id, ci.quantity,
               p.price, p.stock_quantity, p.status,
               COALESCE(t.name, o.name) AS name,
               (SELECT TOP 1 i.image_url FROM Product_Images i
                 WHERE i.product_id = p.product_id
                 ORDER BY i.sort_order, i.image_id) AS main_image
        FROM Cart_Items ci
        JOIN Carts c ON c.cart_id = ci.cart_id
        JOIN Products p ON p.product_id = ci.product_id
        JOIN Product_Translations o
              ON o.product_id = p.product_id AND o.language = p.original_language
        LEFT JOIN Product_Translations t
              ON t.product_id = p.product_id AND t.language = @lang
        WHERE c.buyer_id = @buyer_id
        ORDER BY ci.added_at, ci.product_id
      `);

    let subtotalCents = 0;
    let hasIssues = false;

    const items = result.recordset.map((row) => {
      const priceCents = Math.round(Number(row.price) * 100);
      const lineCents = priceCents * row.quantity;

      let issue = null;
      if (row.status !== 'active') issue = 'unavailable';
      else if (row.stock_quantity < row.quantity) issue = 'not_enough_stock';

      if (issue) hasIssues = true;
      else subtotalCents += lineCents; // only items that can be bought

      return {
        product_id: row.product_id,
        name: row.name,
        main_image: row.main_image,
        price: priceCents / 100,
        quantity: row.quantity,
        line_total: lineCents / 100,
        in_stock: row.stock_quantity,
        issue,
      };
    });

    res.json({
      items,
      item_count: items.reduce((n, i) => n + i.quantity, 0),
      subtotal: subtotalCents / 100,
      total: subtotalCents / 100,
      currency: 'ETB',
      has_issues: hasIssues,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
}

// Add a product (FR-046). If it is already in the cart, the quantity grows.
async function addItem(req, res) {
  const body = req.body || {};
  const productId = parseInt(body.product_id, 10);
  const qty = body.quantity === undefined ? 1 : parseInt(body.quantity, 10);

  if (!Number.isInteger(productId)) {
    return res.status(400).json({ error: 'product_id is required' });
  }
  if (!Number.isInteger(qty) || qty < 1 || qty > MAX_QTY) {
    return res.status(400).json({ error: `quantity must be between 1 and ${MAX_QTY}` });
  }

  try {
    const pool = await getPool();

    const p = await pool
      .request()
      .input('id', sql.Int, productId)
      .query(`SELECT product_id, seller_id, stock_quantity
              FROM Products WHERE product_id = @id AND status = 'active'`);
    const product = p.recordset[0];
    if (!product) {
      return res.status(404).json({ error: 'Product not found or not available' });
    }
    if (product.seller_id === req.user.user_id) {
      return res.status(400).json({ error: 'You cannot buy your own product' });
    }

    const cartId = await getOrCreateCartId(pool, req.user.user_id);

    const ex = await pool
      .request()
      .input('cart_id', sql.Int, cartId)
      .input('product_id', sql.Int, productId)
      .query('SELECT quantity FROM Cart_Items WHERE cart_id = @cart_id AND product_id = @product_id');

    const inCart = ex.recordset.length > 0 ? ex.recordset[0].quantity : 0;
    const newQty = inCart + qty;

    if (newQty > product.stock_quantity) {
      return res.status(400).json({
        error: `Only ${product.stock_quantity} in stock`,
        in_stock: product.stock_quantity,
        in_cart: inCart,
      });
    }

    const request = pool
      .request()
      .input('cart_id', sql.Int, cartId)
      .input('product_id', sql.Int, productId)
      .input('quantity', sql.Int, newQty);

    if (inCart > 0) {
      await request.query(`UPDATE Cart_Items SET quantity = @quantity
                           WHERE cart_id = @cart_id AND product_id = @product_id`);
    } else {
      await request.query(`INSERT INTO Cart_Items (cart_id, product_id, quantity)
                           VALUES (@cart_id, @product_id, @quantity)`);
    }
    await touchCart(pool, cartId);

    res.status(201).json({ message: 'Added to cart', product_id: productId, quantity: newQty });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
}

// Set a new quantity (FR-048)
async function updateItem(req, res) {
  const productId = parseInt(req.params.productId, 10);
  const qty = parseInt((req.body || {}).quantity, 10);

  if (!Number.isInteger(productId)) {
    return res.status(400).json({ error: 'Invalid product id' });
  }
  if (!Number.isInteger(qty) || qty < 1 || qty > MAX_QTY) {
    return res.status(400).json({ error: `quantity must be between 1 and ${MAX_QTY}` });
  }

  try {
    const pool = await getPool();
    const r = await pool
      .request()
      .input('buyer_id', sql.Int, req.user.user_id)
      .input('product_id', sql.Int, productId)
      .query(`SELECT ci.cart_id, p.stock_quantity, p.status
              FROM Cart_Items ci
              JOIN Carts c ON c.cart_id = ci.cart_id
              JOIN Products p ON p.product_id = ci.product_id
              WHERE c.buyer_id = @buyer_id AND ci.product_id = @product_id`);

    const row = r.recordset[0];
    if (!row) return res.status(404).json({ error: 'Item is not in your cart' });
    if (row.status !== 'active') {
      return res.status(400).json({ error: 'This product is no longer available' });
    }
    if (qty > row.stock_quantity) {
      return res.status(400).json({
        error: `Only ${row.stock_quantity} in stock`,
        in_stock: row.stock_quantity,
      });
    }

    await pool
      .request()
      .input('cart_id', sql.Int, row.cart_id)
      .input('product_id', sql.Int, productId)
      .input('quantity', sql.Int, qty)
      .query(`UPDATE Cart_Items SET quantity = @quantity
              WHERE cart_id = @cart_id AND product_id = @product_id`);
    await touchCart(pool, row.cart_id);

    res.json({ message: 'Quantity updated', product_id: productId, quantity: qty });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
}

// Remove one product (FR-047)
async function removeItem(req, res) {
  const productId = parseInt(req.params.productId, 10);
  if (!Number.isInteger(productId)) {
    return res.status(400).json({ error: 'Invalid product id' });
  }

  try {
    const pool = await getPool();
    const result = await pool
      .request()
      .input('buyer_id', sql.Int, req.user.user_id)
      .input('product_id', sql.Int, productId)
      .query(`DELETE ci
              FROM Cart_Items ci
              JOIN Carts c ON c.cart_id = ci.cart_id
              WHERE c.buyer_id = @buyer_id AND ci.product_id = @product_id`);

    if (result.rowsAffected[0] === 0) {
      return res.status(404).json({ error: 'Item is not in your cart' });
    }
    res.json({ message: 'Removed from cart', product_id: productId });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
}

// Empty the whole cart
async function clearCart(req, res) {
  try {
    const pool = await getPool();
    await pool
      .request()
      .input('buyer_id', sql.Int, req.user.user_id)
      .query(`DELETE ci
              FROM Cart_Items ci
              JOIN Carts c ON c.cart_id = ci.cart_id
              WHERE c.buyer_id = @buyer_id`);
    res.json({ message: 'Cart is empty' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
}

module.exports = { getCart, addItem, updateItem, removeItem, clearCart };