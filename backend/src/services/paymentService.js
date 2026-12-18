const { sql, getPool } = require('../config/db');
const { getProvider } = require('../providers');
const { notify } = require('./notificationService');

async function safeRollback(tx) {
  try {
    await tx.rollback();
  } catch (e) {
    /* already rolled back */
  }
}

// Ask the provider (server to server) what happened, then update our records.
// It is safe to call this many times: a finished payment is never processed twice.
async function confirmPayment(reference) {
  const pool = await getPool();

  const found = await pool
    .request()
    .input('ref', sql.NVarChar(40), reference)
    .query(`SELECT payment_id, provider, provider_reference, amount, status
            FROM Payments WHERE reference = @ref`);
  const payment = found.recordset[0];
  if (!payment) return { found: false };
  if (payment.status !== 'pending') {
    return { found: true, status: payment.status, changed: false };
  }

  const provider = getProvider(payment.provider);
  if (!provider) {
    return { found: true, status: 'pending', changed: false, note: 'provider_unavailable' };
  }

  let result;
  try {
    result = await provider.verify({
      reference,
      provider_reference: payment.provider_reference,
    });
  } catch (err) {
    console.error('Provider verify failed:', err.message);
    return { found: true, status: 'pending', changed: false, note: 'verification_failed' };
  }

  // not finished yet at the provider
  if (!result || (result.status !== 'success' && result.status !== 'failed')) {
    return {
      found: true,
      status: 'pending',
      changed: false,
      provider_status: result ? result.status : 'unknown',
    };
  }

  const tx = new sql.Transaction(pool);
  await tx.begin();
  try {
    // lock the payment so two callbacks cannot process it at the same time
    const locked = await new sql.Request(tx)
      .input('id', sql.Int, payment.payment_id)
      .query(`SELECT status, order_id, amount
              FROM Payments WITH (UPDLOCK, ROWLOCK)
              WHERE payment_id = @id`);
    const current = locked.recordset[0];

    if (current.status !== 'pending') {
      await tx.commit();
      return { found: true, status: current.status, changed: false };
    }

    let outcome = result.status; // success | failed
    let providerStatus = result.status;

    // the provider must confirm the exact amount we asked for
    if (outcome === 'success') {
      const paidCents = Math.round(Number(result.amount) * 100);
      const dueCents = Math.round(Number(current.amount) * 100);
      if (paidCents !== dueCents || (result.currency && result.currency !== 'ETB')) {
        outcome = 'refund_required';
        providerStatus = 'amount_mismatch';
      }
    }

    const orderResult = await new sql.Request(tx)
      .input('oid', sql.Int, current.order_id)
      .query(`SELECT status, payment_status, order_number, buyer_id, seller_id
              FROM Orders WITH (UPDLOCK, ROWLOCK)
              WHERE order_id = @oid`);
    const order = orderResult.recordset[0];

    let newStatus = outcome;
    if (outcome === 'success' && (order.status === 'cancelled' || order.payment_status === 'paid')) {
      // money arrived but the order cannot use it: keep it visible for a refund
      newStatus = 'refund_required';
    }

    const providerReference = result.provider_reference || payment.provider_reference || null;

    await new sql.Request(tx)
      .input('id', sql.Int, payment.payment_id)
      .input('status', sql.NVarChar(20), newStatus)
      .input('pref', sql.NVarChar(100), providerReference)
      .query(`UPDATE Payments
              SET status = @status,
                  provider_reference = @pref,
                  updated_at = SYSUTCDATETIME(),
                  paid_at = CASE WHEN @status IN ('success', 'refund_required')
                                 THEN SYSUTCDATETIME() ELSE paid_at END
              WHERE payment_id = @id`);

    if (newStatus === 'success') {
      await new sql.Request(tx)
        .input('oid', sql.Int, current.order_id)
        .query(`UPDATE Orders
                SET payment_status = 'paid', updated_at = SYSUTCDATETIME()
                WHERE order_id = @oid`);
    } else if (newStatus === 'failed' && order.payment_status === 'unpaid') {
      await new sql.Request(tx)
        .input('oid', sql.Int, current.order_id)
        .query(`UPDATE Orders
                SET payment_status = 'failed', updated_at = SYSUTCDATETIME()
                WHERE order_id = @oid`);
    }

    await new sql.Request(tx)
      .input('payment_id', sql.Int, payment.payment_id)
      .input('status', sql.NVarChar(20), newStatus)
      .input('amount', sql.Decimal(12, 2), current.amount)
      .input('provider_status', sql.NVarChar(50), providerStatus)
      .input('pref', sql.NVarChar(100), providerReference)
      .query(`INSERT INTO Payment_Transactions
                (payment_id, txn_type, status, amount, provider_status, provider_reference)
              VALUES
                (@payment_id, 'charge', @status, @amount, @provider_status, @pref)`);

    // notifications (FR-102 to FR-106): saved in the same transaction
    const related = { type: 'order', id: current.order_id };
    if (newStatus === 'success') {
      await notify(
        order.buyer_id,
        'payment',
        'Payment received',
        `Your payment for order ${order.order_number} was received.`,
        related,
        tx
      );
      await notify(
        order.seller_id,
        'payment',
        'Order paid',
        `Order ${order.order_number} is paid. You can prepare it now.`,
        related,
        tx
      );
    } else if (newStatus === 'failed' && order.payment_status !== 'paid') {
      await notify(
        order.buyer_id,
        'payment',
        'Payment failed',
        `The payment for order ${order.order_number} failed. You can try again.`,
        related,
        tx
      );
    } else if (newStatus === 'refund_required') {
      await notify(
        order.buyer_id,
        'payment',
        'Payment needs review',
        `Your payment for order ${order.order_number} could not be applied and will be reviewed for a refund.`,
        related,
        tx
      );
    }

    await tx.commit();
    return { found: true, status: newStatus, changed: true };
  } catch (err) {
    await safeRollback(tx);
    throw err;
  }
}

module.exports = { confirmPayment };