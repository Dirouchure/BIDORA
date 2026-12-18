const crypto = require('crypto');
const { sql, getPool } = require('../config/db');
const { notify } = require('../services/notificationService');

const SELLER_TRANSITIONS = {
  Pending: ['Preparing'],
  Preparing: ['Shipped'],
  Shipped: ['Delivered'],
};

function makeOrderNumber() {
  const d = new Date();
  const date =
    String(d.getUTCFullYear()) +
    String(d.getUTCMonth() + 1).padStart(2, '0') +
    String(d.getUTCDate()).padStart(2, '0');
  return `BD-${date}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
}

async function safeRollback(tx) {
  try {
    await tx.rollback();
  } catch {
    /* already rolled back */
  }
}

function clean(value, max) {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

/**
 * Buyer: place order(s) from CartItems (FR-051..FR-054, FR-064, FR-065)
 * Groups cart items per seller so each seller manages their own fulfillment.
 */
async function placeOrder(req, res) {
  const b = req.body || {};
  const shippingName = clean(b.shipping_name || b.shippingName || b.fullName, 150);
  const shippingPhone = clean(b.shipping_phone || b.shippingPhone || b.phone, 30);
  const shippingCity = clean(b.shipping_city || b.shippingCity || b.city, 100);
  const shippingRegion = clean(b.shipping_region || b.shippingRegion || b.region, 100) || null;
  const shippingAddress = clean(b.shipping_address || b.shippingAddress || b.address, 500);
  const paymentMethod = clean(b.payment_method || b.paymentMethod, 50) || 'telebirr';
  const deliveryMethod = clean(b.delivery_method || b.deliveryMethod, 30) || 'standard';
  const notes = clean(b.notes, 500) || null;

  if (!shippingName || !shippingPhone || !shippingCity || !shippingAddress) {
    return res.status(400).json({
      success: false,
      error: 'Full name, phone number, city, and delivery address are required',
    });
  }

  const deliveryFeePerOrder = deliveryMethod === 'express' ? 150 : 50;

  try {
    const pool = await getPool();
    const tx = new sql.Transaction(pool);
    await tx.begin();

    try {
      const buyerId = req.user.UserID;
      const cartRes = await new sql.Request(tx)
        .input('UserID', sql.Int, buyerId)
        .query(`
          SELECT ci.ProductID, ci.Quantity,
                 p.SellerID, p.Price, p.IsActive, p.StockQuantity, p.ProductName
          FROM CartItems ci
          INNER JOIN Products p WITH (UPDLOCK, ROWLOCK) ON p.ProductID = ci.ProductID
          WHERE ci.UserID = @UserID
          ORDER BY p.SellerID, ci.ProductID
        `);

      const rows = cartRes.recordset;
      if (rows.length === 0) {
        await safeRollback(tx);
        return res.status(400).json({ success: false, error: 'Your cart is empty' });
      }

      const problems = [];
      for (const r of rows) {
        if (!r.IsActive) {
          problems.push({ productId: r.ProductID, name: r.ProductName, issue: 'unavailable' });
        } else if (r.StockQuantity < r.Quantity) {
          problems.push({
            productId: r.ProductID,
            name: r.ProductName,
            issue: 'not_enough_stock',
            inStock: r.StockQuantity,
          });
        }
      }

      if (problems.length > 0) {
        await safeRollback(tx);
        return res.status(409).json({
          success: false,
          error: 'Some items in your cart are unavailable or exceed stock.',
          problems,
        });
      }

      const bySeller = new Map();
      for (const r of rows) {
        const sid = r.SellerID || 1;
        if (!bySeller.has(sid)) bySeller.set(sid, []);
        bySeller.get(sid).push(r);
      }

      const created = [];
      let grandTotal = 0;

      for (const [sellerId, items] of bySeller) {
        let subtotal = 0;
        const lines = items.map((item) => {
          const unitPrice = Number(item.Price);
          const totalPrice = Number((unitPrice * item.Quantity).toFixed(2));
          subtotal = Number((subtotal + totalPrice).toFixed(2));
          return { ...item, unitPrice, totalPrice };
        });

        const totalAmount = Number((subtotal + deliveryFeePerOrder).toFixed(2));
        grandTotal = Number((grandTotal + totalAmount).toFixed(2));
        const orderNumber = makeOrderNumber();

        const orderIns = await new sql.Request(tx)
          .input('OrderNumber', sql.NVarChar(50), orderNumber)
          .input('BuyerID', sql.Int, buyerId)
          .input('seller_id', sql.Int, sellerId)
          .input('SellerID', sql.Int, sellerId)
          .input('Subtotal', sql.Decimal(12, 2), subtotal)
          .input('DeliveryFee', sql.Decimal(12, 2), deliveryFeePerOrder)
          .input('TotalAmount', sql.Decimal(12, 2), totalAmount)
          .input('PaymentMethod', sql.NVarChar(50), paymentMethod)
          .input('shipping_name', sql.NVarChar(150), shippingName)
          .input('shipping_phone', sql.NVarChar(30), shippingPhone)
          .input('ShippingName', sql.NVarChar(150), shippingName)
          .input('ShippingPhone', sql.NVarChar(30), shippingPhone)
          .input('ShippingCity', sql.NVarChar(100), shippingCity)
          .input('ShippingRegion', sql.NVarChar(100), shippingRegion)
          .input('ShippingAddress', sql.NVarChar(500), shippingAddress)
          .input('Notes', sql.NVarChar(500), notes)
          .query(`
            INSERT INTO Orders (
              OrderNumber, BuyerID, seller_id, SellerID, Subtotal, DeliveryFee, TotalAmount,
              Currency, OrderStatus, PaymentStatus, PaymentMethod,
              shipping_name, shipping_phone, ShippingName, ShippingPhone,
              ShippingCity, ShippingRegion, ShippingAddress, Notes
            )
            OUTPUT INSERTED.OrderID
            VALUES (
              @OrderNumber, @BuyerID, @seller_id, @SellerID, @Subtotal, @DeliveryFee, @TotalAmount,
              'ETB', 'Pending', 'Pending', @PaymentMethod,
              @shipping_name, @shipping_phone, @ShippingName, @ShippingPhone,
              @ShippingCity, @ShippingRegion, @ShippingAddress, @Notes
            )
          `);

        const orderId = orderIns.recordset[0].OrderID;

        for (const line of lines) {
          await new sql.Request(tx)
            .input('OrderID', sql.Int, orderId)
            .input('ProductID', sql.Int, line.ProductID)
            .input('product_name', sql.NVarChar(200), line.ProductName)
            .input('SellerID', sql.Int, sellerId)
            .input('Quantity', sql.Int, line.Quantity)
            .input('UnitPrice', sql.Decimal(12, 2), line.unitPrice)
            .input('TotalPrice', sql.Decimal(12, 2), line.totalPrice)
            .query(`
              INSERT INTO Order_Items (OrderID, ProductID, product_name, SellerID, Quantity, UnitPrice, TotalPrice)
              VALUES (@OrderID, @ProductID, @product_name, @SellerID, @Quantity, @UnitPrice, @TotalPrice)
            `);

          await new sql.Request(tx)
            .input('ProductID', sql.Int, line.ProductID)
            .input('Quantity', sql.Int, line.Quantity)
            .query(`
              UPDATE Products
              SET StockQuantity = StockQuantity - @Quantity,
                  SoldCount = ISNULL(SoldCount, 0) + @Quantity,
                  UpdatedAt = GETDATE()
              WHERE ProductID = @ProductID
            `);
        }

        await notify(
          sellerId,
          'Order',
          'New order received',
          `Order ${orderNumber} has been placed for ${totalAmount} ETB.`,
          { type: 'order', id: orderId },
          tx
        );

        created.push({
          OrderID: orderId,
          OrderNumber: orderNumber,
          SellerID: sellerId,
          Subtotal: subtotal,
          DeliveryFee: deliveryFeePerOrder,
          TotalAmount: totalAmount,
          Currency: 'ETB',
          OrderStatus: 'Pending',
          PaymentStatus: 'Pending',
        });
      }

      // Clear buyer cart
      await new sql.Request(tx)
        .input('UserID', sql.Int, buyerId)
        .query('DELETE FROM CartItems WHERE UserID = @UserID');

      await tx.commit();

      res.status(201).json({
        success: true,
        message: 'Order placed successfully',
        currency: 'ETB',
        grandTotal,
        orders: created,
      });
    } catch (err) {
      await safeRollback(tx);
      throw err;
    }
  } catch (err) {
    console.error('placeOrder error:', err);
    res.status(500).json({ success: false, error: 'Failed to place order', message: err.message });
  }
}

/**
 * Buyer: view own orders (FR-055, FR-059)
 */
async function myOrders(req, res) {
  try {
    const pool = await getPool();
    const ordersRes = await pool
      .request()
      .input('BuyerID', sql.Int, req.user.UserID)
      .query(`
        SELECT o.*, u.FullName AS SellerName,
               d.DeliveryID, d.DeliveryStatus, d.TrackingNumber, d.Method AS DeliveryMethod
        FROM Orders o
        LEFT JOIN Users u ON o.SellerID = u.UserID
        LEFT JOIN Deliveries d ON d.OrderID = o.OrderID
        WHERE o.BuyerID = @BuyerID
        ORDER BY o.CreatedAt DESC, o.OrderID DESC
      `);

    const orders = ordersRes.recordset;
    if (orders.length > 0) {
      const orderIds = orders.map((o) => o.OrderID);
      const itemsRes = await pool.request().query(`
        SELECT oi.*, p.ProductName, p.ImageURL
        FROM Order_Items oi
        INNER JOIN Products p ON oi.ProductID = p.ProductID
        WHERE oi.OrderID IN (${orderIds.join(',')})
      `);
      const itemsByOrder = new Map();
      for (const item of itemsRes.recordset) {
        if (!itemsByOrder.has(item.OrderID)) itemsByOrder.set(item.OrderID, []);
        itemsByOrder.get(item.OrderID).push(item);
      }
      orders.forEach((o) => {
        o.items = itemsByOrder.get(o.OrderID) || [];
      });
    }

    res.json({ success: true, orders });
  } catch (err) {
    console.error('myOrders error:', err);
    res.status(500).json({ success: false, error: 'Failed to fetch orders' });
  }
}

/**
 * Seller: view orders containing seller's products (FR-056)
 */
async function sellerOrders(req, res) {
  try {
    const pool = await getPool();
    const ordersRes = await pool
      .request()
      .input('SellerID', sql.Int, req.user.UserID)
      .query(`
        SELECT o.*, u.FullName AS BuyerName, u.Email AS BuyerEmail, u.PhoneNumber AS BuyerPhone,
               d.DeliveryID, d.DeliveryStatus, d.TrackingNumber, d.Method AS DeliveryMethod
        FROM Orders o
        LEFT JOIN Users u ON o.BuyerID = u.UserID
        LEFT JOIN Deliveries d ON d.OrderID = o.OrderID
        WHERE o.SellerID = @SellerID
        ORDER BY o.CreatedAt DESC, o.OrderID DESC
      `);

    const orders = ordersRes.recordset;
    if (orders.length > 0) {
      const orderIds = orders.map((o) => o.OrderID);
      const itemsRes = await pool.request().query(`
        SELECT oi.*, p.ProductName, p.ImageURL
        FROM Order_Items oi
        INNER JOIN Products p ON oi.ProductID = p.ProductID
        WHERE oi.OrderID IN (${orderIds.join(',')})
      `);
      const itemsByOrder = new Map();
      for (const item of itemsRes.recordset) {
        if (!itemsByOrder.has(item.OrderID)) itemsByOrder.set(item.OrderID, []);
        itemsByOrder.get(item.OrderID).push(item);
      }
      orders.forEach((o) => {
        o.items = itemsByOrder.get(o.OrderID) || [];
      });
    }

    res.json({ success: true, orders });
  } catch (err) {
    console.error('sellerOrders error:', err);
    res.status(500).json({ success: false, error: 'Failed to fetch seller orders' });
  }
}

/**
 * Get single order details (buyer, seller, or admin)
 */
async function getOrder(req, res) {
  const id = parseInt(req.params.id, 10);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, error: 'Invalid order ID' });
  }

  try {
    const pool = await getPool();
    const r = await pool
      .request()
      .input('OrderID', sql.Int, id)
      .query(`
        SELECT o.*, b.FullName AS BuyerName, s.FullName AS SellerName,
               d.DeliveryID, d.DeliveryStatus, d.TrackingNumber, d.Method AS DeliveryMethod
        FROM Orders o
        LEFT JOIN Users b ON o.BuyerID = b.UserID
        LEFT JOIN Users s ON o.SellerID = s.UserID
        LEFT JOIN Deliveries d ON d.OrderID = o.OrderID
        WHERE o.OrderID = @OrderID
      `);

    const order = r.recordset[0];
    if (!order) return res.status(404).json({ success: false, error: 'Order not found' });

    const uid = req.user.UserID;
    const isAdmin = req.user.roles?.includes('admin') || req.user.role === 'admin';
    if (!isAdmin && order.BuyerID !== uid && order.SellerID !== uid) {
      return res.status(403).json({ success: false, error: 'Access denied' });
    }

    const items = await pool
      .request()
      .input('OrderID', sql.Int, id)
      .query(`
        SELECT oi.*, p.ProductName, p.ImageURL
        FROM Order_Items oi
        INNER JOIN Products p ON oi.ProductID = p.ProductID
        WHERE oi.OrderID = @OrderID
      `);

    order.items = items.recordset;
    res.json({ success: true, order });
  } catch (err) {
    console.error('getOrder error:', err);
    res.status(500).json({ success: false, error: 'Failed to load order' });
  }
}

/**
 * Seller: update order preparation/shipping status (FR-057, FR-060)
 */
async function updateStatus(req, res) {
  const id = parseInt(req.params.id, 10);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, error: 'Invalid order ID' });
  }

  const rawStatus = String(req.body?.status || '').trim();
  const nextStatus = rawStatus.charAt(0).toUpperCase() + rawStatus.slice(1).toLowerCase();

  try {
    const pool = await getPool();
    const oRes = await pool
      .request()
      .input('OrderID', sql.Int, id)
      .query('SELECT OrderID, OrderNumber, BuyerID, SellerID, OrderStatus FROM Orders WHERE OrderID = @OrderID');

    const order = oRes.recordset[0];
    if (!order) return res.status(404).json({ success: false, error: 'Order not found' });

    const isAdmin = req.user.roles?.includes('admin') || req.user.role === 'admin';
    if (!isAdmin && order.SellerID !== req.user.UserID) {
      return res.status(403).json({ success: false, error: 'Only the seller can update this order' });
    }

    const allowed = SELLER_TRANSITIONS[order.OrderStatus] || [];
    if (!allowed.includes(nextStatus)) {
      return res.status(400).json({
        success: false,
        error: `Cannot change order from ${order.OrderStatus} to ${nextStatus}`,
      });
    }

    await pool
      .request()
      .input('OrderID', sql.Int, id)
      .input('OrderStatus', sql.NVarChar(30), nextStatus)
      .query('UPDATE Orders SET OrderStatus = @OrderStatus, UpdatedAt = GETDATE() WHERE OrderID = @OrderID');

    await notify(
      order.BuyerID,
      'Order',
      `Order ${order.OrderNumber} is now ${nextStatus}`,
      `Your order ${order.OrderNumber} status changed to ${nextStatus}.`,
      { type: 'order', id }
    );

    res.json({ success: true, message: `Order updated to ${nextStatus}`, OrderStatus: nextStatus });
  } catch (err) {
    console.error('updateStatus error:', err);
    res.status(500).json({ success: false, error: 'Failed to update order status' });
  }
}

/**
 * Buyer: cancel a pending order & restore product stock (FR-058, FR-060)
 */
async function cancelOrder(req, res) {
  const id = parseInt(req.params.id, 10);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, error: 'Invalid order ID' });
  }

  try {
    const pool = await getPool();
    const tx = new sql.Transaction(pool);
    await tx.begin();

    try {
      const oRes = await new sql.Request(tx)
        .input('OrderID', sql.Int, id)
        .query(`
          SELECT OrderID, OrderNumber, BuyerID, SellerID, OrderStatus
          FROM Orders WITH (UPDLOCK, ROWLOCK)
          WHERE OrderID = @OrderID
        `);

      const order = oRes.recordset[0];
      if (!order) {
        await safeRollback(tx);
        return res.status(404).json({ success: false, error: 'Order not found' });
      }
      if (order.BuyerID !== req.user.UserID) {
        await safeRollback(tx);
        return res.status(403).json({ success: false, error: 'Access denied' });
      }
      if (order.OrderStatus !== 'Pending') {
        await safeRollback(tx);
        return res.status(400).json({ success: false, error: 'Only pending orders can be cancelled' });
      }

      const items = await new sql.Request(tx)
        .input('OrderID', sql.Int, id)
        .query('SELECT ProductID, Quantity FROM Order_Items WHERE OrderID = @OrderID');

      for (const item of items.recordset) {
        await new sql.Request(tx)
          .input('ProductID', sql.Int, item.ProductID)
          .input('Qty', sql.Int, item.Quantity)
          .query(`
            UPDATE Products
            SET StockQuantity = StockQuantity + @Qty,
                SoldCount = CASE WHEN ISNULL(SoldCount, 0) >= @Qty THEN SoldCount - @Qty ELSE 0 END,
                UpdatedAt = GETDATE()
            WHERE ProductID = @ProductID
          `);
      }

      await new sql.Request(tx)
        .input('OrderID', sql.Int, id)
        .query("UPDATE Orders SET OrderStatus = 'Cancelled', UpdatedAt = GETDATE() WHERE OrderID = @OrderID");

      await notify(
        order.SellerID,
        'Order',
        `Order ${order.OrderNumber} cancelled`,
        `Buyer cancelled pending order ${order.OrderNumber}.`,
        { type: 'order', id },
        tx
      );

      await tx.commit();
      res.json({ success: true, message: 'Order cancelled and stock restored' });
    } catch (err) {
      await safeRollback(tx);
      throw err;
    }
  } catch (err) {
    console.error('cancelOrder error:', err);
    res.status(500).json({ success: false, error: 'Failed to cancel order' });
  }
}

module.exports = {
  placeOrder,
  myOrders,
  sellerOrders,
  getOrder,
  updateStatus,
  cancelOrder,
};
