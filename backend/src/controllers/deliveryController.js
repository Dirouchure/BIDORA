const { sql, getPool } = require('../config/db');
const { notify } = require('../services/notificationService');

const DELIVERY_STATUSES = ['assigned', 'picked_up', 'in_transit', 'delivered', 'failed'];

// who can move a delivery to which status (FR-097)
const TRANSITIONS = {
  assigned: ['picked_up', 'failed'],
  picked_up: ['in_transit', 'failed'],
  in_transit: ['delivered', 'failed'],
};

async function safeRollback(tx) {
  try {
    await tx.rollback();
  } catch (e) {
    /* already rolled back */
  }
}

function addEvent(tx, deliveryId, status, note, userId) {
  return new sql.Request(tx)
    .input('delivery_id', sql.Int, deliveryId)
    .input('status', sql.NVarChar(20), status)
    .input('note', sql.NVarChar(300), note || null)
    .input('user_id', sql.Int, userId)
    .query(`INSERT INTO Delivery_Events (delivery_id, status, note, created_by)
            VALUES (@delivery_id, @status, @note, @user_id)`);
}

// Seller: the active delivery providers to choose from (FR-094)
async function listProviders(req, res) {
  try {
    const pool = await getPool();
    const r = await pool.request().query(
      `SELECT provider_id, company_name, phone
       FROM Delivery_Providers WHERE is_active = 1
       ORDER BY company_name`
    );
    res.json({ providers: r.recordset });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
}

// Seller: choose how an order is delivered (FR-091, FR-092, FR-094)
async function assignDelivery(req, res) {
  const b = req.body || {};
  const orderId = parseInt(b.order_id, 10);
  const method = b.method;
  const providerId = b.provider_id === undefined ? null : parseInt(b.provider_id, 10);

  if (!Number.isInteger(orderId)) {
    return res.status(400).json({ error: 'order_id is required' });
  }
  if (!['seller', 'provider'].includes(method)) {
    return res.status(400).json({ error: "method must be 'seller' or 'provider'" });
  }
  if (method === 'provider' && !Number.isInteger(providerId)) {
    return res.status(400).json({ error: 'provider_id is required for provider delivery' });
  }

  try {
    const pool = await getPool();
    const tx = new sql.Transaction(pool);
    await tx.begin();

    try {
      const o = await new sql.Request(tx)
        .input('id', sql.Int, orderId)
        .input('seller_id', sql.Int, req.user.user_id)
        .query(`SELECT status, payment_status, order_number, buyer_id
                FROM Orders WITH (UPDLOCK, ROWLOCK)
                WHERE order_id = @id AND seller_id = @seller_id`);
      const order = o.recordset[0];
      if (!order) {
        await safeRollback(tx);
        return res.status(404).json({ error: 'Order not found' });
      }
      if (order.payment_status !== 'paid' || !['preparing', 'shipped'].includes(order.status)) {
        await safeRollback(tx);
        return res.status(400).json({
          error: 'The order must be paid and in preparation before it can be delivered',
        });
      }

      let finalProviderId = null;
      let providerUserId = null;
      if (method === 'provider') {
        const p = await new sql.Request(tx)
          .input('pid', sql.Int, providerId)
          .query(`SELECT provider_id, user_id
                  FROM Delivery_Providers
                  WHERE provider_id = @pid AND is_active = 1`);
        if (p.recordset.length === 0) {
          await safeRollback(tx);
          return res.status(400).json({ error: 'Delivery provider not found' });
        }
        finalProviderId = providerId;
        providerUserId = p.recordset[0].user_id;
      }

      const ex = await new sql.Request(tx)
        .input('order_id', sql.Int, orderId)
        .query(`SELECT delivery_id, status
                FROM Deliveries WITH (UPDLOCK, ROWLOCK)
                WHERE order_id = @order_id`);
      const existing = ex.recordset[0];

      let deliveryId;
      if (existing) {
        // only a failed delivery can be assigned again
        if (existing.status !== 'failed') {
          await safeRollback(tx);
          return res.status(409).json({ error: 'This order already has a delivery' });
        }
        deliveryId = existing.delivery_id;
        await new sql.Request(tx)
          .input('id', sql.Int, deliveryId)
          .input('method', sql.NVarChar(20), method)
          .input('provider_id', sql.Int, finalProviderId)
          .query(`UPDATE Deliveries
                  SET method = @method, provider_id = @provider_id, status = 'assigned',
                      delivered_at = NULL, updated_at = SYSUTCDATETIME()
                  WHERE delivery_id = @id`);
        await addEvent(tx, deliveryId, 'assigned', 'Delivery assigned again', req.user.user_id);
      } else {
        const ins = await new sql.Request(tx)
          .input('order_id', sql.Int, orderId)
          .input('method', sql.NVarChar(20), method)
          .input('provider_id', sql.Int, finalProviderId)
          .query(`INSERT INTO Deliveries (order_id, method, provider_id)
                  OUTPUT INSERTED.delivery_id
                  VALUES (@order_id, @method, @provider_id)`);
        deliveryId = ins.recordset[0].delivery_id;
        await addEvent(tx, deliveryId, 'assigned', 'Delivery assigned', req.user.user_id);
      }

      // notifications: the buyer, and the provider when there is one
      const related = { type: 'order', id: orderId };
      await notify(
        order.buyer_id,
        'delivery',
        'Delivery arranged',
        `The delivery of your order ${order.order_number} has been arranged.`,
        related,
        tx
      );
      if (providerUserId) {
        await notify(
          providerUserId,
          'delivery',
          'New delivery request',
          `You have a new delivery for order ${order.order_number}.`,
          related,
          tx
        );
      }

      await tx.commit();
      res.status(201).json({
        message: 'Delivery assigned',
        delivery_id: deliveryId,
        order_id: orderId,
        method,
        provider_id: finalProviderId,
        status: 'assigned',
      });
    } catch (err) {
      await safeRollback(tx);
      throw err;
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
}

// Delivery provider: the deliveries assigned to me, with history (FR-095, FR-096)
async function assignedDeliveries(req, res) {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 50);

  try {
    const pool = await getPool();
    const request = pool
      .request()
      .input('uid', sql.Int, req.user.user_id)
      .input('offset', sql.Int, (page - 1) * limit)
      .input('limit', sql.Int, limit);

    let statusFilter = '';
    if (DELIVERY_STATUSES.includes(req.query.status)) {
      request.input('status', sql.NVarChar(20), req.query.status);
      statusFilter = 'AND d.status = @status';
    }

    // only the information needed to deliver (BR-015)
    const r = await request.query(`
      SELECT d.delivery_id, d.status, d.created_at, d.updated_at, d.delivered_at,
             o.order_number, o.shipping_name, o.shipping_phone,
             o.shipping_city, o.shipping_address, o.notes,
             (SELECT COUNT(*) FROM Order_Items oi WHERE oi.order_id = o.order_id) AS item_lines,
             COUNT(*) OVER() AS total_count
      FROM Deliveries d
      JOIN Orders o ON o.order_id = d.order_id
      JOIN Delivery_Providers dp ON dp.provider_id = d.provider_id
      WHERE dp.user_id = @uid ${statusFilter}
      ORDER BY d.updated_at DESC, d.delivery_id DESC
      OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY
    `);

    const rows = r.recordset;
    res.json({
      page,
      limit,
      total: rows.length > 0 ? rows[0].total_count : 0,
      deliveries: rows.map(({ total_count, ...rest }) => rest),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
}

// Update the delivery progress (FR-097, FR-099)
async function updateDeliveryStatus(req, res) {
  const id = parseInt(req.params.id, 10);
  const next = (req.body || {}).status;
  const note = typeof (req.body || {}).note === 'string' ? req.body.note.trim().slice(0, 300) : '';

  if (!Number.isInteger(id)) {
    return res.status(400).json({ error: 'Invalid delivery id' });
  }
  if (!DELIVERY_STATUSES.includes(next) || next === 'assigned') {
    return res.status(400).json({ error: 'status must be picked_up, in_transit, delivered or failed' });
  }
  if (next === 'failed' && !note) {
    return res.status(400).json({ error: 'Please write the reason in note when a delivery failed' });
  }

  try {
    const pool = await getPool();
    const tx = new sql.Transaction(pool);
    await tx.begin();

    try {
      const r = await new sql.Request(tx)
        .input('id', sql.Int, id)
        .query(`SELECT d.delivery_id, d.order_id, d.method, d.status,
                       o.seller_id, o.buyer_id, o.order_number,
                       dp.user_id AS provider_user_id
                FROM Deliveries d WITH (UPDLOCK, ROWLOCK)
                JOIN Orders o ON o.order_id = d.order_id
                LEFT JOIN Delivery_Providers dp ON dp.provider_id = d.provider_id
                WHERE d.delivery_id = @id`);
      const d = r.recordset[0];

      // seller delivery: the seller updates it. Provider delivery: only that provider.
      const allowedUser = d && (d.method === 'seller' ? d.seller_id : d.provider_user_id);
      if (!d || allowedUser !== req.user.user_id) {
        await safeRollback(tx);
        return res.status(404).json({ error: 'Delivery not found' });
      }

      const allowed = TRANSITIONS[d.status] || [];
      if (!allowed.includes(next)) {
        await safeRollback(tx);
        return res.status(400).json({ error: `Cannot change a delivery from ${d.status} to ${next}` });
      }

      await new sql.Request(tx)
        .input('id', sql.Int, id)
        .input('status', sql.NVarChar(20), next)
        .query(`UPDATE Deliveries
                SET status = @status,
                    delivered_at = CASE WHEN @status = 'delivered' THEN SYSUTCDATETIME() ELSE delivered_at END,
                    updated_at = SYSUTCDATETIME()
                WHERE delivery_id = @id`);

      await addEvent(tx, id, next, note, req.user.user_id);

      // the order follows the delivery
      if (next === 'picked_up' || next === 'in_transit') {
        await new sql.Request(tx)
          .input('oid', sql.Int, d.order_id)
          .query(`UPDATE Orders SET status = 'shipped', updated_at = SYSUTCDATETIME()
                  WHERE order_id = @oid AND status = 'preparing'`);
      } else if (next === 'delivered') {
        await new sql.Request(tx)
          .input('oid', sql.Int, d.order_id)
          .query(`UPDATE Orders SET status = 'delivered', updated_at = SYSUTCDATETIME()
                  WHERE order_id = @oid AND status IN ('preparing', 'shipped')`);
      }

      // notifications (FR-098)
      const related = { type: 'order', id: d.order_id };
      const buyerMessages = {
        picked_up: `Your order ${d.order_number} was picked up for delivery.`,
        in_transit: `Your order ${d.order_number} is on the way.`,
        delivered: `Your order ${d.order_number} was delivered. Please confirm that you received it.`,
        failed: `The delivery of your order ${d.order_number} failed. The seller will arrange it again.`,
      };
      await notify(d.buyer_id, 'delivery', 'Delivery update', buyerMessages[next], related, tx);

      // when a provider fails, the seller must know so they can assign it again
      if (next === 'failed' && d.method === 'provider') {
        await notify(
          d.seller_id,
          'delivery',
          'Delivery failed',
          `The delivery of order ${d.order_number} failed: ${note}. Please assign it again.`,
          related,
          tx
        );
      }

      await tx.commit();
      res.json({ message: 'Delivery updated', delivery_id: id, status: next });
    } catch (err) {
      await safeRollback(tx);
      throw err;
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
}

// Track the delivery of an order: buyer, seller or the assigned provider (FR-096)
async function trackByOrder(req, res) {
  const orderId = parseInt(req.params.orderId, 10);
  if (!Number.isInteger(orderId)) {
    return res.status(400).json({ error: 'Invalid order id' });
  }

  try {
    const pool = await getPool();
    const r = await pool
      .request()
      .input('oid', sql.Int, orderId)
      .query(`SELECT d.delivery_id, d.method, d.status, d.delivered_at, d.buyer_confirmed_at,
                     o.order_id, o.order_number, o.buyer_id, o.seller_id,
                     dp.user_id AS provider_user_id, dp.company_name, dp.phone AS provider_phone
              FROM Orders o
              LEFT JOIN Deliveries d ON d.order_id = o.order_id
              LEFT JOIN Delivery_Providers dp ON dp.provider_id = d.provider_id
              WHERE o.order_id = @oid`);
    const row = r.recordset[0];

    const uid = req.user.user_id;
    if (!row || (row.buyer_id !== uid && row.seller_id !== uid && row.provider_user_id !== uid)) {
      return res.status(404).json({ error: 'Order not found' });
    }
    if (!row.delivery_id) {
      return res.status(404).json({ error: 'No delivery has been assigned yet' });
    }

    const events = await pool
      .request()
      .input('did', sql.Int, row.delivery_id)
      .query(`SELECT status, note, created_at
              FROM Delivery_Events WHERE delivery_id = @did
              ORDER BY created_at, event_id`);

    res.json({
      delivery_id: row.delivery_id,
      order_id: row.order_id,
      order_number: row.order_number,
      method: row.method,
      provider: row.method === 'provider'
        ? { company_name: row.company_name, phone: row.provider_phone }
        : null,
      status: row.status,
      delivered_at: row.delivered_at,
      buyer_confirmed_at: row.buyer_confirmed_at,
      events: events.recordset,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
}

// Buyer: confirm that the goods arrived (FR-099)
async function confirmReceipt(req, res) {
  const id = parseInt(req.params.id, 10);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ error: 'Invalid delivery id' });
  }

  try {
    const pool = await getPool();
    const tx = new sql.Transaction(pool);
    await tx.begin();

    try {
      const r = await new sql.Request(tx)
        .input('id', sql.Int, id)
        .input('buyer_id', sql.Int, req.user.user_id)
        .query(`SELECT d.status, d.buyer_confirmed_at,
                       o.order_id, o.order_number, o.seller_id
                FROM Deliveries d WITH (UPDLOCK, ROWLOCK)
                JOIN Orders o ON o.order_id = d.order_id
                WHERE d.delivery_id = @id AND o.buyer_id = @buyer_id`);
      const d = r.recordset[0];

      if (!d) {
        await safeRollback(tx);
        return res.status(404).json({ error: 'Delivery not found' });
      }
      if (d.status !== 'delivered') {
        await safeRollback(tx);
        return res.status(400).json({ error: 'The delivery is not marked as delivered yet' });
      }
      if (d.buyer_confirmed_at) {
        await tx.commit();
        return res.json({ message: 'Already confirmed', delivery_id: id });
      }

      await new sql.Request(tx)
        .input('id', sql.Int, id)
        .query(`UPDATE Deliveries
                SET buyer_confirmed_at = SYSUTCDATETIME(), updated_at = SYSUTCDATETIME()
                WHERE delivery_id = @id`);
      await addEvent(tx, id, 'delivered', 'Buyer confirmed receipt', req.user.user_id);

      await notify(
        d.seller_id,
        'delivery',
        'Receipt confirmed',
        `The buyer confirmed that order ${d.order_number} was received.`,
        { type: 'order', id: d.order_id },
        tx
      );

      await tx.commit();
      res.json({ message: 'Receipt confirmed', delivery_id: id });
    } catch (err) {
      await safeRollback(tx);
      throw err;
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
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