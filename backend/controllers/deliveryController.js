const { sql, getPool } = require('../config/db');
const { notify } = require('../services/notificationService');

const TRANSITIONS = {
  Assigned: ['PickedUp', 'Failed'],
  PickedUp: ['InTransit', 'Failed'],
  InTransit: ['Delivered', 'Failed'],
};

async function safeRollback(tx) {
  try {
    await tx.rollback();
  } catch {
    /* already rolled back */
  }
}

function addEvent(tx, deliveryId, status, note, userId) {
  return new sql.Request(tx)
    .input('DeliveryID', sql.Int, deliveryId)
    .input('Status', sql.NVarChar(30), status)
    .input('Note', sql.NVarChar(300), note || null)
    .input('CreatedBy', sql.Int, userId)
    .query(`
      INSERT INTO Delivery_Events (DeliveryID, Status, Note, CreatedBy)
      VALUES (@DeliveryID, @Status, @Note, @CreatedBy)
    `);
}

async function listProviders(req, res) {
  try {
    const pool = await getPool();
    const r = await pool.request().query(`
      SELECT ProviderID, UserID, CompanyName, Phone
      FROM Delivery_Providers
      WHERE IsActive = 1
      ORDER BY CompanyName
    `);
    res.json({ success: true, providers: r.recordset });
  } catch (err) {
    console.error('listProviders error:', err);
    res.status(500).json({ success: false, error: 'Failed to load delivery providers' });
  }
}

async function assignDelivery(req, res) {
  const b = req.body || {};
  const orderId = parseInt(b.order_id || b.orderId, 10);
  const method = String(b.method || 'seller').toLowerCase();
  const providerId = b.provider_id || b.providerId ? parseInt(b.provider_id || b.providerId, 10) : null;

  if (!Number.isInteger(orderId) || orderId <= 0) {
    return res.status(400).json({ success: false, error: 'Valid orderId is required' });
  }
  if (!['seller', 'provider'].includes(method)) {
    return res.status(400).json({ success: false, error: "method must be 'seller' or 'provider'" });
  }
  if (method === 'provider' && (!Number.isInteger(providerId) || providerId <= 0)) {
    return res.status(400).json({ success: false, error: 'providerId is required for provider delivery' });
  }

  try {
    const pool = await getPool();
    const tx = new sql.Transaction(pool);
    await tx.begin();

    try {
      const o = await new sql.Request(tx)
        .input('OrderID', sql.Int, orderId)
        .query(`
          SELECT OrderID, OrderNumber, BuyerID, SellerID, OrderStatus, PaymentStatus
          FROM Orders WITH (UPDLOCK, ROWLOCK)
          WHERE OrderID = @OrderID
        `);

      const order = o.recordset[0];
      if (!order) {
        await safeRollback(tx);
        return res.status(404).json({ success: false, error: 'Order not found' });
      }
      const isAdmin = req.user.roles?.includes('admin') || req.user.role === 'admin';
      if (!isAdmin && order.SellerID !== req.user.UserID) {
        await safeRollback(tx);
        return res.status(403).json({ success: false, error: 'Only the seller can assign delivery' });
      }
      if (order.OrderStatus === 'Cancelled') {
        await safeRollback(tx);
        return res.status(400).json({ success: false, error: 'Cannot assign delivery to a cancelled order' });
      }

      let providerUserId = null;
      if (method === 'provider') {
        const p = await new sql.Request(tx)
          .input('PID', sql.Int, providerId)
          .query('SELECT ProviderID, UserID FROM Delivery_Providers WHERE ProviderID = @PID AND IsActive = 1');
        if (p.recordset.length === 0) {
          await safeRollback(tx);
          return res.status(400).json({ success: false, error: 'Delivery provider not found' });
        }
        providerUserId = p.recordset[0].UserID;
      }

      const ex = await new sql.Request(tx)
        .input('OrderID', sql.Int, orderId)
        .query('SELECT DeliveryID, DeliveryStatus FROM Deliveries WITH (UPDLOCK, ROWLOCK) WHERE OrderID = @OrderID');
      const existing = ex.recordset[0];

      const trackingNumber = `TRK-${order.OrderNumber}`;
      let deliveryId;

      if (existing) {
        if (existing.DeliveryStatus !== 'Failed') {
          await safeRollback(tx);
          return res.status(409).json({ success: false, error: 'This order already has an active delivery' });
        }
        deliveryId = existing.DeliveryID;
        await new sql.Request(tx)
          .input('DeliveryID', sql.Int, deliveryId)
          .input('Method', sql.NVarChar(30), method)
          .input('ProviderID', sql.Int, providerId)
          .query(`
            UPDATE Deliveries
            SET Method = @Method, ProviderID = @ProviderID, DeliveryStatus = 'Assigned',
                DeliveredAt = NULL, UpdatedAt = GETDATE()
            WHERE DeliveryID = @DeliveryID
          `);
        await addEvent(tx, deliveryId, 'Assigned', 'Delivery re-assigned', req.user.UserID);
      } else {
        const ins = await new sql.Request(tx)
          .input('OrderID', sql.Int, orderId)
          .input('Method', sql.NVarChar(30), method)
          .input('ProviderID', sql.Int, providerId)
          .input('Tracking', sql.NVarChar(100), trackingNumber)
          .query(`
            INSERT INTO Deliveries (OrderID, Method, ProviderID, TrackingNumber, DeliveryStatus)
            OUTPUT INSERTED.DeliveryID
            VALUES (@OrderID, @Method, @ProviderID, @Tracking, 'Assigned')
          `);
        deliveryId = ins.recordset[0].DeliveryID;
        await addEvent(tx, deliveryId, 'Assigned', `Delivery arranged (${method})`, req.user.UserID);
      }

      // Move pending/preparing order to Preparing if still Pending
      if (order.OrderStatus === 'Pending') {
        await new sql.Request(tx)
          .input('OrderID', sql.Int, orderId)
          .query("UPDATE Orders SET OrderStatus = 'Preparing', UpdatedAt = GETDATE() WHERE OrderID = @OrderID");
      }

      await notify(
        order.BuyerID,
        'Delivery',
        'Delivery arranged',
        `Delivery for order ${order.OrderNumber} has been arranged (${trackingNumber}).`,
        { type: 'order', id: orderId },
        tx
      );
      if (providerUserId) {
        await notify(
          providerUserId,
          'Delivery',
          'New delivery request',
          `You have been assigned delivery for order ${order.OrderNumber}.`,
          { type: 'order', id: orderId },
          tx
        );
      }

      await tx.commit();
      res.status(201).json({
        success: true,
        message: 'Delivery assigned',
        deliveryId,
        trackingNumber,
      });
    } catch (err) {
      await safeRollback(tx);
      throw err;
    }
  } catch (err) {
    console.error('assignDelivery error:', err);
    res.status(500).json({ success: false, error: 'Failed to assign delivery' });
  }
}

async function assignedDeliveries(req, res) {
  try {
    const pool = await getPool();
    const isAdmin = req.user.roles?.includes('admin') || req.user.role === 'admin';

    const query = isAdmin
      ? `
        SELECT d.*, o.OrderNumber, o.ShippingName, o.ShippingPhone, o.ShippingCity, o.ShippingAddress,
               o.TotalAmount, dp.CompanyName AS ProviderName
        FROM Deliveries d
        INNER JOIN Orders o ON o.OrderID = d.OrderID
        LEFT JOIN Delivery_Providers dp ON dp.ProviderID = d.ProviderID
        ORDER BY d.UpdatedAt DESC, d.DeliveryID DESC
      `
      : `
        SELECT d.*, o.OrderNumber, o.ShippingName, o.ShippingPhone, o.ShippingCity, o.ShippingAddress,
               o.TotalAmount, dp.CompanyName AS ProviderName
        FROM Deliveries d
        INNER JOIN Orders o ON o.OrderID = d.OrderID
        LEFT JOIN Delivery_Providers dp ON dp.ProviderID = d.ProviderID
        WHERE (dp.UserID = @UserID OR (d.Method = 'seller' AND o.SellerID = @UserID))
        ORDER BY d.UpdatedAt DESC, d.DeliveryID DESC
      `;

    const r = await pool.request().input('UserID', sql.Int, req.user.UserID).query(query);
    res.json({ success: true, deliveries: r.recordset });
  } catch (err) {
    console.error('assignedDeliveries error:', err);
    res.status(500).json({ success: false, error: 'Failed to fetch assigned deliveries' });
  }
}

async function updateDeliveryStatus(req, res) {
  const id = parseInt(req.params.id, 10);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, error: 'Invalid delivery ID' });
  }

  const nextStatus = String(req.body?.status || '').trim();
  const note = req.body?.note ? String(req.body.note).trim().slice(0, 300) : null;

  try {
    const pool = await getPool();
    const tx = new sql.Transaction(pool);
    await tx.begin();

    try {
      const r = await new sql.Request(tx)
        .input('DeliveryID', sql.Int, id)
        .query(`
          SELECT d.DeliveryID, d.OrderID, d.DeliveryStatus, d.Method,
                 o.OrderNumber, o.BuyerID, o.SellerID, dp.UserID AS ProviderUserID
          FROM Deliveries d WITH (UPDLOCK, ROWLOCK)
          INNER JOIN Orders o ON o.OrderID = d.OrderID
          LEFT JOIN Delivery_Providers dp ON dp.ProviderID = d.ProviderID
          WHERE d.DeliveryID = @DeliveryID
        `);

      const d = r.recordset[0];
      if (!d) {
        await safeRollback(tx);
        return res.status(404).json({ success: false, error: 'Delivery not found' });
      }

      const uid = req.user.UserID;
      const isAdmin = req.user.roles?.includes('admin') || req.user.role === 'admin';
      const canAct =
        isAdmin ||
        (d.Method === 'seller' && d.SellerID === uid) ||
        (d.Method === 'provider' && (d.ProviderUserID === uid || d.SellerID === uid));

      if (!canAct) {
        await safeRollback(tx);
        return res.status(403).json({ success: false, error: 'Access denied' });
      }

      const allowed = TRANSITIONS[d.DeliveryStatus] || [];
      if (!allowed.includes(nextStatus)) {
        await safeRollback(tx);
        return res.status(400).json({
          success: false,
          error: `Cannot move delivery from ${d.DeliveryStatus} to ${nextStatus}`,
        });
      }

      await new sql.Request(tx)
        .input('DeliveryID', sql.Int, id)
        .input('Status', sql.NVarChar(30), nextStatus)
        .query(`
          UPDATE Deliveries
          SET DeliveryStatus = @Status,
              DeliveredAt = CASE WHEN @Status = 'Delivered' THEN GETDATE() ELSE DeliveredAt END,
              UpdatedAt = GETDATE()
          WHERE DeliveryID = @DeliveryID
        `);

      await addEvent(tx, id, nextStatus, note || `Status updated to ${nextStatus}`, uid);

      if (nextStatus === 'InTransit' || nextStatus === 'PickedUp') {
        await new sql.Request(tx)
          .input('OrderID', sql.Int, d.OrderID)
          .query("UPDATE Orders SET OrderStatus = 'Shipped', UpdatedAt = GETDATE() WHERE OrderID = @OrderID AND OrderStatus IN ('Pending', 'Preparing')");
      } else if (nextStatus === 'Delivered') {
        await new sql.Request(tx)
          .input('OrderID', sql.Int, d.OrderID)
          .query("UPDATE Orders SET OrderStatus = 'Delivered', UpdatedAt = GETDATE() WHERE OrderID = @OrderID");
      }

      await notify(
        d.BuyerID,
        'Delivery',
        `Delivery ${nextStatus}`,
        `Delivery for order ${d.OrderNumber} is now ${nextStatus}.`,
        { type: 'order', id: d.OrderID },
        tx
      );

      await tx.commit();
      res.json({ success: true, message: `Delivery updated to ${nextStatus}`, DeliveryStatus: nextStatus });
    } catch (err) {
      await safeRollback(tx);
      throw err;
    }
  } catch (err) {
    console.error('updateDeliveryStatus error:', err);
    res.status(500).json({ success: false, error: 'Failed to update delivery status' });
  }
}

async function trackByOrder(req, res) {
  const orderId = parseInt(req.params.orderId, 10);
  if (!Number.isInteger(orderId) || orderId <= 0) {
    return res.status(400).json({ success: false, error: 'Invalid order ID' });
  }

  try {
    const pool = await getPool();
    const r = await pool
      .request()
      .input('OrderID', sql.Int, orderId)
      .query(`
        SELECT d.*, o.OrderNumber, o.BuyerID, o.SellerID, dp.CompanyName AS ProviderName, dp.Phone AS ProviderPhone
        FROM Deliveries d
        INNER JOIN Orders o ON o.OrderID = d.OrderID
        LEFT JOIN Delivery_Providers dp ON dp.ProviderID = d.ProviderID
        WHERE d.OrderID = @OrderID
      `);

    const delivery = r.recordset[0];
    if (!delivery) {
      return res.json({ success: true, delivery: null, events: [] });
    }

    const events = await pool
      .request()
      .input('DeliveryID', sql.Int, delivery.DeliveryID)
      .query('SELECT * FROM Delivery_Events WHERE DeliveryID = @DeliveryID ORDER BY CreatedAt ASC, EventID ASC');

    res.json({ success: true, delivery, events: events.recordset });
  } catch (err) {
    console.error('trackByOrder error:', err);
    res.status(500).json({ success: false, error: 'Failed to load tracking info' });
  }
}

async function confirmReceipt(req, res) {
  const id = parseInt(req.params.id, 10);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, error: 'Invalid delivery ID' });
  }

  try {
    const pool = await getPool();
    const tx = new sql.Transaction(pool);
    await tx.begin();

    try {
      const r = await new sql.Request(tx)
        .input('DeliveryID', sql.Int, id)
        .query(`
          SELECT d.DeliveryID, d.OrderID, d.DeliveryStatus, o.BuyerID, o.SellerID, o.OrderNumber
          FROM Deliveries d WITH (UPDLOCK, ROWLOCK)
          INNER JOIN Orders o ON o.OrderID = d.OrderID
          WHERE d.DeliveryID = @DeliveryID
        `);

      const d = r.recordset[0];
      if (!d) {
        await safeRollback(tx);
        return res.status(404).json({ success: false, error: 'Delivery not found' });
      }
      if (d.BuyerID !== req.user.UserID) {
        await safeRollback(tx);
        return res.status(403).json({ success: false, error: 'Only the buyer can confirm receipt' });
      }

      await new sql.Request(tx)
        .input('DeliveryID', sql.Int, id)
        .query("UPDATE Deliveries SET DeliveryStatus = 'Delivered', DeliveredAt = ISNULL(DeliveredAt, GETDATE()), UpdatedAt = GETDATE() WHERE DeliveryID = @DeliveryID");

      await new sql.Request(tx)
        .input('OrderID', sql.Int, d.OrderID)
        .query("UPDATE Orders SET OrderStatus = 'Delivered', UpdatedAt = GETDATE() WHERE OrderID = @OrderID");

      await addEvent(tx, id, 'Delivered', 'Buyer confirmed receipt', req.user.UserID);

      await notify(
        d.SellerID,
        'Delivery',
        'Delivery confirmed by buyer',
        `Buyer confirmed receipt of order ${d.OrderNumber}.`,
        { type: 'order', id: d.OrderID },
        tx
      );

      await tx.commit();
      res.json({ success: true, message: 'Delivery confirmed' });
    } catch (err) {
      await safeRollback(tx);
      throw err;
    }
  } catch (err) {
    console.error('confirmReceipt error:', err);
    res.status(500).json({ success: false, error: 'Failed to confirm receipt' });
  }
}

module.exports = {
  listProviders,
  assignDelivery,
  assignedDeliveries,
  updateDeliveryStatus,
  trackByOrder,
  confirmReceipt,
};
