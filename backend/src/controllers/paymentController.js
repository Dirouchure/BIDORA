const crypto = require('crypto');
const { sql, getPool } = require('../config/db');
const { getProvider, listProviders } = require('../providers');
const mockProvider = require('../providers/mockProvider');
const { confirmPayment } = require('../services/paymentService');

const REF_PATTERN = /^PAY-[0-9A-F]{16}$/;

function makeReference() {
  return `PAY-${crypto.randomBytes(8).toString('hex').toUpperCase()}`;
}

// FR-081: show the available payment methods
function availableProviders(req, res) {
  res.json({ currency: 'ETB', providers: listProviders() });
}

// FR-082, FR-083: start a payment for an order
async function initiatePayment(req, res) {
  const b = req.body || {};
  const orderId = parseInt(b.order_id, 10);
  const providerName = String(b.provider || '').toLowerCase();

  if (!Number.isInteger(orderId)) {
    return res.status(400).json({ error: 'order_id is required' });
  }
  const provider = getProvider(providerName);
  if (!provider || !provider.isEnabled()) {
    return res.status(400).json({ error: 'This payment method is not available' });
  }

  try {
    const pool = await getPool();

    // the amount always comes from OUR database, never from the browser
    const o = await pool
      .request()
      .input('id', sql.Int, orderId)
      .input('buyer_id', sql.Int, req.user.user_id)
      .query(`SELECT order_id, order_number, status, payment_status, total
              FROM Orders WHERE order_id = @id AND buyer_id = @buyer_id`);
    const order = o.recordset[0];
    if (!order) return res.status(404).json({ error: 'Order not found' });
    if (order.status !== 'pending') {
      return res.status(400).json({ error: 'This order cannot be paid' });
    }
    if (order.payment_status === 'paid') {
      return res.status(409).json({ error: 'This order is already paid' });
    }

    // a payment is already waiting: return it, do not start a second one
    const existing = await pool
      .request()
      .input('order_id', sql.Int, orderId)
      .input('provider', sql.NVarChar(30), provider.name)
      .query(`SELECT reference, amount FROM Payments
              WHERE order_id = @order_id AND provider = @provider AND status = 'pending'`);
    if (existing.recordset.length > 0) {
      const e = existing.recordset[0];
      return res.json({
        message: 'Payment already started',
        reference: e.reference,
        amount: e.amount,
        currency: 'ETB',
        provider: provider.name,
        status: 'pending',
      });
    }

    const reference = makeReference();
    const ins = await pool
      .request()
      .input('reference', sql.NVarChar(40), reference)
      .input('order_id', sql.Int, orderId)
      .input('buyer_id', sql.Int, req.user.user_id)
      .input('provider', sql.NVarChar(30), provider.name)
      .input('amount', sql.Decimal(12, 2), order.total)
      .query(`INSERT INTO Payments (reference, order_id, buyer_id, provider, amount)
              OUTPUT INSERTED.payment_id
              VALUES (@reference, @order_id, @buyer_id, @provider, @amount)`);
    const paymentId = ins.recordset[0].payment_id;

    let started;
    try {
      started = await provider.initiate({
        reference,
        amount: order.total,
        currency: 'ETB',
        order_number: order.order_number,
      });
    } catch (err) {
      console.error('Provider initiate failed:', err.message);
      await pool
        .request()
        .input('id', sql.Int, paymentId)
        .query(`UPDATE Payments SET status = 'failed', updated_at = SYSUTCDATETIME()
                WHERE payment_id = @id`);
      return res.status(502).json({ error: 'The payment provider is not responding. Try again later.' });
    }

    await pool
      .request()
      .input('id', sql.Int, paymentId)
      .input('pref', sql.NVarChar(100), started.provider_reference || null)
      .query('UPDATE Payments SET provider_reference = @pref WHERE payment_id = @id');

    res.status(201).json({
      reference,
      amount: order.total,
      currency: 'ETB',
      provider: provider.name,
      status: 'pending',
      checkout_url: started.checkout_url || null,
      instructions: started.instructions || null,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
}

// load a payment, only if the user is its buyer or the seller of the order
async function loadPaymentForUser(reference, userId) {
  const pool = await getPool();
  const r = await pool
    .request()
    .input('ref', sql.NVarChar(40), reference)
    .query(`SELECT pay.reference, pay.order_id, o.order_number, pay.provider,
                   pay.amount, pay.currency, pay.status, pay.created_at, pay.paid_at,
                   pay.buyer_id, o.seller_id
            FROM Payments pay
            JOIN Orders o ON o.order_id = pay.order_id
            WHERE pay.reference = @ref`);
  const p = r.recordset[0];
  if (!p || (p.buyer_id !== userId && p.seller_id !== userId)) return null;
  const { buyer_id, seller_id, ...rest } = p;
  return { ...rest, is_buyer: buyer_id === userId };
}

// one payment
async function getPayment(req, res) {
  if (!REF_PATTERN.test(req.params.reference)) {
    return res.status(400).json({ error: 'Invalid payment reference' });
  }
  try {
    const p = await loadPaymentForUser(req.params.reference, req.user.user_id);
    if (!p) return res.status(404).json({ error: 'Payment not found' });
    const { is_buyer, ...payment } = p;
    res.json(payment);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
}

// FR-084: ask the provider now and update the records
async function verifyPayment(req, res) {
  const reference = req.params.reference;
  if (!REF_PATTERN.test(reference)) {
    return res.status(400).json({ error: 'Invalid payment reference' });
  }
  try {
    const p = await loadPaymentForUser(reference, req.user.user_id);
    if (!p || !p.is_buyer) return res.status(404).json({ error: 'Payment not found' });

    const r = await confirmPayment(reference);
    res.json({ reference, status: r.status, changed: r.changed, note: r.note || null });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
}

// Public callback for providers. We NEVER trust what it says:
// we only take the reference, then ask the provider ourselves.
async function providerCallback(req, res) {
  try {
    const provider = getProvider(req.params.provider);
    const body = req.body || {};
    const reference =
      provider && typeof provider.extractReference === 'function'
        ? provider.extractReference(body, req.query)
        : body.reference || req.query.reference;

    if (typeof reference === 'string' && REF_PATTERN.test(reference)) {
      await confirmPayment(reference);
    }
  } catch (err) {
    console.error('Callback error:', err.message);
  }
  res.json({ received: true });
}

// TEST MODE ONLY: pretend the buyer paid (or failed) with the test provider
async function simulateMockPayment(req, res) {
  if (process.env.PAYMENT_MODE !== 'test') {
    return res.status(404).json({ error: 'Not found' });
  }
  const reference = req.params.reference;
  if (!REF_PATTERN.test(reference)) {
    return res.status(400).json({ error: 'Invalid payment reference' });
  }
  const outcome = (req.body || {}).outcome === 'failed' ? 'failed' : 'success';

  try {
    const p = await loadPaymentForUser(reference, req.user.user_id);
    if (!p || !p.is_buyer) return res.status(404).json({ error: 'Payment not found' });
    if (p.provider !== 'mock') {
      return res.status(400).json({ error: 'Only test payments can be simulated' });
    }
    if (!mockProvider.simulate(reference, outcome)) {
      return res.status(400).json({
        error: 'The test payment is unknown (the server was restarted). Start a new payment.',
      });
    }
    const r = await confirmPayment(reference);
    res.json({ reference, status: r.status, changed: r.changed });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
}

// FR-090: payment history (buyer by default, seller with ?as=seller)
async function paymentHistory(req, res) {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 50);
  const asSeller = req.query.as === 'seller' && req.user.roles.includes('seller');
  const column = asSeller ? 'o.seller_id' : 'pay.buyer_id';

  try {
    const pool = await getPool();
    const result = await pool
      .request()
      .input('uid', sql.Int, req.user.user_id)
      .input('offset', sql.Int, (page - 1) * limit)
      .input('limit', sql.Int, limit)
      .query(`
        SELECT pay.reference, pay.order_id, o.order_number, pay.provider,
               pay.amount, pay.currency, pay.status, pay.created_at, pay.paid_at,
               COUNT(*) OVER() AS total_count
        FROM Payments pay
        JOIN Orders o ON o.order_id = pay.order_id
        WHERE ${column} = @uid
        ORDER BY pay.created_at DESC, pay.payment_id DESC
        OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY
      `);

    const rows = result.recordset;
    res.json({
      page,
      limit,
      total: rows.length > 0 ? rows[0].total_count : 0,
      payments: rows.map(({ total_count, ...rest }) => rest),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
}

module.exports = {
  availableProviders,
  initiatePayment,
  getPayment,
  verifyPayment,
  providerCallback,
  simulateMockPayment,
  paymentHistory,
};