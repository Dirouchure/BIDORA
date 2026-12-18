const { sql, getPool } = require('../config/db');
const { getProvider } = require('../providers');
const { notify } = require('./notificationService');

async function safeRollback(tx) {
  try {
    await tx.rollback();
  } catch {
    /* already rolled back */
  }
}

async function confirmPayment(reference) {
  const pool = await getPool();

  const found = await pool
    .request()
    .input('Reference', sql.NVarChar(60), reference)
    .query(`
      SELECT PaymentID, Provider, ProviderReference, Amount, PaymentStatus
      FROM Payments
      WHERE Reference = @Reference
    `);

  const payment = found.recordset[0];
  if (!payment) return { found: false };
  if (payment.PaymentStatus !== 'Pending') {
    return { found: true, status: payment.PaymentStatus, changed: false };
  }

  const provider = getProvider(payment.Provider);
  if (!provider) {
    return { found: true, status: 'Pending', changed: false, note: 'provider_unavailable' };
  }

  let result;
  try {
    result = await provider.verify({
      reference,
      provider_reference: payment.ProviderReference,
    });
  } catch (err) {
    console.error('Provider verify failed:', err.message);
    return { found: true, status: 'Pending', changed: false, note: 'verification_failed' };
  }

  if (!result || (result.status !== 'success' && result.status !== 'failed')) {
    return {
      found: true,
      status: 'Pending',
      changed: false,
      provider_status: result ? result.status : 'unknown',
    };
  }

  const tx = new sql.Transaction(pool);
  await tx.begin();
  try {
    const locked = await new sql.Request(tx)
      .input('PaymentID', sql.Int, payment.PaymentID)
      .query(`
        SELECT PaymentStatus, OrderID, Amount
        FROM Payments WITH (UPDLOCK, ROWLOCK)
        WHERE PaymentID = @PaymentID
      `);
    const current = locked.recordset[0];

    if (current.PaymentStatus !== 'Pending') {
      await tx.commit();
      return { found: true, status: current.PaymentStatus, changed: false };
    }

    let nextPaymentStatus = result.status === 'success' ? 'Completed' : 'Failed';

    if (nextPaymentStatus === 'Completed') {
      const paidCents = Math.round(Number(result.amount) * 100);
      const dueCents = Math.round(Number(current.Amount) * 100);
      if (paidCents !== dueCents || (result.currency && result.currency !== 'ETB')) {
        nextPaymentStatus = 'RefundRequired';
      }
    }

    const orderResult = await new sql.Request(tx)
      .input('OrderID', sql.Int, current.OrderID)
      .query(`
        SELECT OrderStatus, PaymentStatus, OrderNumber, BuyerID, SellerID
        FROM Orders WITH (UPDLOCK, ROWLOCK)
        WHERE OrderID = @OrderID
      `);
    const order = orderResult.recordset[0];

    if (nextPaymentStatus === 'Completed' && (order.OrderStatus === 'Cancelled' || order.PaymentStatus === 'Paid')) {
      nextPaymentStatus = 'RefundRequired';
    }

    const providerReference = result.provider_reference || payment.ProviderReference || null;

    await new sql.Request(tx)
      .input('PaymentID', sql.Int, payment.PaymentID)
      .input('Status', sql.NVarChar(30), nextPaymentStatus)
      .input('Pref', sql.NVarChar(150), providerReference)
      .query(`
        UPDATE Payments
        SET PaymentStatus = @Status,
            ProviderReference = @Pref,
            UpdatedAt = GETDATE(),
            PaidAt = CASE WHEN @Status IN ('Completed', 'RefundRequired') THEN GETDATE() ELSE PaidAt END
        WHERE PaymentID = @PaymentID
      `);

    if (nextPaymentStatus === 'Completed') {
      await new sql.Request(tx)
        .input('OrderID', sql.Int, current.OrderID)
        .query("UPDATE Orders SET PaymentStatus = 'Paid', UpdatedAt = GETDATE() WHERE OrderID = @OrderID");

      await notify(
        order.BuyerID,
        'Payment',
        'Payment confirmed',
        `Payment ${reference} for order ${order.OrderNumber} succeeded.`,
        { type: 'order', id: current.OrderID },
        tx
      );
      if (order.SellerID) {
        await notify(
          order.SellerID,
          'Payment',
          'Order paid',
          `Order ${order.OrderNumber} has been paid.`,
          { type: 'order', id: current.OrderID },
          tx
        );
      }
    } else if (nextPaymentStatus === 'Failed' && order.PaymentStatus === 'Pending') {
      await new sql.Request(tx)
        .input('OrderID', sql.Int, current.OrderID)
        .query("UPDATE Orders SET PaymentStatus = 'Failed', UpdatedAt = GETDATE() WHERE OrderID = @OrderID");
    }

    await tx.commit();
    return { found: true, status: nextPaymentStatus, changed: true };
  } catch (err) {
    await safeRollback(tx);
    throw err;
  }
}

module.exports = { confirmPayment };
