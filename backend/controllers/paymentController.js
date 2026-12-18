const crypto = require('crypto');
const { sql, getPool } = require('../config/db');
const { getProvider, listProviders } = require('../providers');
const mockProvider = require('../providers/mockProvider');
const { confirmPayment } = require('../services/paymentService');

const REF_PATTERN = /^PAY-[0-9A-F]{16}$/;

function makeReference() {
  return `PAY-${crypto.randomBytes(8).toString('hex').toUpperCase()}`;
}

function availableProviders(req, res) {
  res.json({ success: true, currency: 'ETB', providers: listProviders() });
}

async function initiatePayment(req, res) {
  const b = req.body || {};
  const orderId = parseInt(b.order_id || b.orderId, 10);
  const providerName = String(b.provider || 'mock').toLowerCase();

  if (!Number.isInteger(orderId) || orderId <= 0) {
    return res.status(400).json({ success: false, error: 'Valid orderId is required' });
  }

  const provider = getProvider(providerName);
  if (!provider || !provider.isEnabled()) {
    return res.status(400).json({ success: false, error: 'This payment method is not available' });
  }

  try {
    const pool = await getPool();
    const buyerId = req.user.UserID;

    const o = await pool
      .request()
      .input('OrderID', sql.Int, orderId)
      .input('BuyerID', sql.Int, buyerId)
      .query(`
        SELECT OrderID, OrderNumber, OrderStatus, PaymentStatus, TotalAmount
        FROM Orders
        WHERE OrderID = @OrderID AND BuyerID = @BuyerID
      `);

    const order = o.recordset[0];
    if (!order) return res.status(404).json({ success: false, error: 'Order not found' });
    if (order.OrderStatus === 'Cancelled') {
      return res.status(400).json({ success: false, error: 'Cancelled orders cannot be paid' });
    }
    if (order.PaymentStatus === 'Paid') {
      return res.status(409).json({ success: false, error: 'This order is already paid' });
    }

    const existing = await pool
      .request()
      .input('OrderID', sql.Int, orderId)
      .input('Provider', sql.NVarChar(50), provider.name)
      .query(`
        SELECT Reference, Amount, ProviderReference
        FROM Payments
        WHERE OrderID = @OrderID AND Provider = @Provider AND PaymentStatus = 'Pending'
      `);

    if (existing.recordset.length > 0) {
      const e = existing.recordset[0];
      return res.json({
        success: true,
        message: 'Payment already initiated',
        reference: e.Reference,
        amount: e.Amount,
        currency: 'ETB',
        provider: provider.name,
        status: 'Pending',
      });
    }

    const reference = makeReference();
    const ins = await pool
      .request()
      .input('Reference', sql.NVarChar(60), reference)
      .input('OrderID', sql.Int, orderId)
      .input('UserID', sql.Int, buyerId)
      .input('Provider', sql.NVarChar(50), provider.name)
      .input('Amount', sql.Decimal(12, 2), order.TotalAmount)
      .query(`
        INSERT INTO Payments (Reference, OrderID, UserID, Provider, Amount, Currency, PaymentStatus)
        OUTPUT INSERTED.PaymentID
        VALUES (@Reference, @OrderID, @UserID, @Provider, @Amount, 'ETB', 'Pending')
      `);

    const paymentId = ins.recordset[0].PaymentID;

    let started;
    try {
      started = await provider.initiate({
        reference,
        amount: order.TotalAmount,
        currency: 'ETB',
        order_number: order.OrderNumber,
      });
    } catch (err) {
      console.error('Provider initiate failed:', err.message);
      await pool
        .request()
        .input('PaymentID', sql.Int, paymentId)
        .query("UPDATE Payments SET PaymentStatus = 'Failed', UpdatedAt = GETDATE() WHERE PaymentID = @PaymentID");
      return res.status(502).json({ success: false, error: 'Payment provider unavailable' });
    }

    await pool
      .request()
      .input('PaymentID', sql.Int, paymentId)
      .input('Pref', sql.NVarChar(150), started.provider_reference || null)
      .query('UPDATE Payments SET ProviderReference = @Pref WHERE PaymentID = @PaymentID');

    res.status(201).json({
      success: true,
      reference,
      amount: order.TotalAmount,
      currency: 'ETB',
      provider: provider.name,
      status: 'Pending',
      checkout_url: started.checkout_url || null,
      instructions: started.instructions || null,
    });
  } catch (err) {
    console.error('initiatePayment error:', err);
    res.status(500).json({ success: false, error: 'Failed to initiate payment' });
  }
}

async function loadPaymentForUser(reference, userId, isAdmin) {
  const pool = await getPool();
  const r = await pool
    .request()
    .input('Reference', sql.NVarChar(60), reference)
    .query(`
      SELECT pay.PaymentID, pay.Reference, pay.OrderID, o.OrderNumber, pay.Provider,
             pay.Amount, pay.Currency, pay.PaymentStatus, pay.CreatedAt, pay.PaidAt,
             pay.UserID AS BuyerID, o.SellerID
      FROM Payments pay
      INNER JOIN Orders o ON o.OrderID = pay.OrderID
      WHERE pay.Reference = @Reference
    `);
  const p = r.recordset[0];
  if (!p) return null;
  if (!isAdmin && p.BuyerID !== userId && p.SellerID !== userId) return null;
  return p;
}

async function getPayment(req, res) {
  if (!REF_PATTERN.test(req.params.reference)) {
    return res.status(400).json({ success: false, error: 'Invalid payment reference' });
  }
  try {
    const isAdmin = req.user.roles?.includes('admin') || req.user.role === 'admin';
    const p = await loadPaymentForUser(req.params.reference, req.user.UserID, isAdmin);
    if (!p) return res.status(404).json({ success: false, error: 'Payment not found' });
    res.json({ success: true, payment: p });
  } catch (err) {
    console.error('getPayment error:', err);
    res.status(500).json({ success: false, error: 'Failed to load payment' });
  }
}

async function verifyPayment(req, res) {
  if (!REF_PATTERN.test(req.params.reference)) {
    return res.status(400).json({ success: false, error: 'Invalid payment reference' });
  }
  try {
    const isAdmin = req.user.roles?.includes('admin') || req.user.role === 'admin';
    const owned = await loadPaymentForUser(req.params.reference, req.user.UserID, isAdmin);
    if (!owned) return res.status(404).json({ success: false, error: 'Payment not found' });

    if (process.env.PAYMENT_MODE === 'test') {
      const pool = await getPool();
      const row = await pool
        .request()
        .input('Ref', sql.NVarChar(60), req.params.reference)
        .query('SELECT Provider, Amount FROM Payments WHERE Reference = @Ref');
      if (row.recordset[0]) {
        // In test mode, allow instant verification for enabled test/Ethiopian providers when user confirms
        const prov = row.recordset[0].Provider;
        if (prov === 'mock') {
          mockProvider.setMockResult(req.params.reference, 'success', row.recordset[0].Amount);
        }
      }
    }

    const result = await confirmPayment(req.params.reference);
    if (!result.found) return res.status(404).json({ success: false, error: 'Payment not found' });

    res.json({ success: true, reference: req.params.reference, status: result.status });
  } catch (err) {
    console.error('verifyPayment error:', err);
    res.status(500).json({ success: false, error: 'Failed to verify payment' });
  }
}

async function simulateMockPayment(req, res) {
  if (process.env.PAYMENT_MODE !== 'test') {
    return res.status(404).json({ error: 'Not available outside test mode' });
  }
  const { reference } = req.params;
  if (!REF_PATTERN.test(reference)) {
    return res.status(400).json({ error: 'Invalid payment reference' });
  }
  const outcome = req.body?.outcome === 'failed' ? 'failed' : 'success';

  try {
    const p = await loadPaymentForUser(reference, req.user.UserID, false);
    if (!p || p.BuyerID !== req.user.UserID) {
      return res.status(404).json({ error: 'Payment not found' });
    }
    if (p.PaymentStatus !== 'Pending') {
      return res.status(409).json({ error: 'This payment is already finished' });
    }

    if (p.Provider === 'mock') {
      mockProvider.setMockResult(reference, outcome, p.Amount);
      const result = await confirmPayment(reference);
      return res.json({ success: true, reference, status: result.status });
    }

    // In test mode, also allow simulating Telebirr/CBE/E-Birr/Awash/Amole checkout completion
    const pool = await getPool();
    const newStatus = outcome === 'success' ? 'Completed' : 'Failed';
    await pool
      .request()
      .input('Ref', sql.NVarChar(60), reference)
      .input('Status', sql.NVarChar(30), newStatus)
      .query(`
        UPDATE Payments
        SET PaymentStatus = @Status,
            PaidAt = CASE WHEN @Status = 'Completed' THEN GETDATE() ELSE PaidAt END,
            UpdatedAt = GETDATE()
        WHERE Reference = @Ref
      `);

    if (newStatus === 'Completed') {
      await pool
        .request()
        .input('OrderID', sql.Int, p.OrderID)
        .query("UPDATE Orders SET PaymentStatus = 'Paid', UpdatedAt = GETDATE() WHERE OrderID = @OrderID");
    }

    res.json({ success: true, reference, status: newStatus });
  } catch (err) {
    console.error('simulateMockPayment error:', err);
    res.status(500).json({ error: 'Failed to simulate payment' });
  }
}

async function providerCallback(req, res) {
  const provider = getProvider(req.params.provider);
  if (!provider) return res.status(404).json({ error: 'Unknown provider' });
  try {
    const parsed = provider.parseCallback(req);
    if (!parsed || !REF_PATTERN.test(parsed.reference)) {
      return res.status(400).json({ error: 'Invalid callback payload' });
    }
    const result = await confirmPayment(parsed.reference);
    if (!result.found) return res.status(404).json({ error: 'Unknown reference' });
    res.json({ received: true, reference: parsed.reference, status: result.status });
  } catch (err) {
    console.error('Callback error:', err);
    res.status(500).json({ error: 'Server error' });
  }
}

async function paymentHistory(req, res) {
  try {
    const pool = await getPool();
    const r = await pool
      .request()
      .input('UserID', sql.Int, req.user.UserID)
      .query(`
        SELECT pay.PaymentID, pay.Reference, pay.OrderID, o.OrderNumber, pay.Provider,
               pay.Amount, pay.Currency, pay.PaymentStatus, pay.CreatedAt, pay.PaidAt
        FROM Payments pay
        INNER JOIN Orders o ON o.OrderID = pay.OrderID
        WHERE pay.UserID = @UserID OR o.SellerID = @UserID
        ORDER BY pay.CreatedAt DESC, pay.PaymentID DESC
      `);
    res.json({ success: true, payments: r.recordset });
  } catch (err) {
    console.error('paymentHistory error:', err);
    res.status(500).json({ success: false, error: 'Failed to load payment history' });
  }
}

async function refundPayment(req, res) {
  const { reference } = req.params;
  if (!REF_PATTERN.test(reference)) {
    return res.status(400).json({ success: false, error: 'Invalid payment reference' });
  }

  try {
    const pool = await getPool();
    const r = await pool
      .request()
      .input('Ref', sql.NVarChar(60), reference)
      .query("SELECT PaymentID, OrderID, PaymentStatus FROM Payments WHERE Reference = @Ref");

    const p = r.recordset[0];
    if (!p) return res.status(404).json({ success: false, error: 'Payment not found' });
    if (!['Completed', 'RefundRequired'].includes(p.PaymentStatus)) {
      return res.status(400).json({ success: false, error: 'Payment is not eligible for refund' });
    }

    await pool
      .request()
      .input('PaymentID', sql.Int, p.PaymentID)
      .query("UPDATE Payments SET PaymentStatus = 'Refunded', UpdatedAt = GETDATE() WHERE PaymentID = @PaymentID");

    await pool
      .request()
      .input('OrderID', sql.Int, p.OrderID)
      .query("UPDATE Orders SET PaymentStatus = 'Refunded', UpdatedAt = GETDATE() WHERE OrderID = @OrderID");

    res.json({ success: true, message: 'Payment refunded', status: 'Refunded' });
  } catch (err) {
    console.error('refundPayment error:', err);
    res.status(500).json({ success: false, error: 'Failed to refund payment' });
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
  refundPayment,
};
