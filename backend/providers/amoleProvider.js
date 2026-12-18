/**
 * Amole Payment Provider
 * Integration with Dashen Bank's Amole mobile money service
 */

const name = 'amole';
const label = 'Amole (Dashen Bank)';

function isEnabled() {
  return (
    process.env.AMOLE_ENABLED === 'true' &&
    process.env.AMOLE_MERCHANT_CODE &&
    process.env.AMOLE_API_SECRET
  );
}

async function initiate({ reference, amount, order_number }) {
  if (!isEnabled()) {
    throw new Error('Amole is not enabled');
  }

  console.log(`[Amole] Initiating payment: ${reference}, ${amount} ETB`);

  return {
    provider_reference: `AMO-${reference}`,
    checkout_url: null,
    instructions: {
      steps: [
        '1. Open Amole app',
        '2. Select "Pay"',
        '3. Choose "Merchant Payment"',
        '4. Enter Merchant: BIDORA',
        `5. Amount: ${amount.toFixed(2)} ETB`,
        `6. Reference: ${reference}`,
        '7. Enter PIN to confirm'
      ],
      payment_code: reference,
      amount: amount,
      merchant_name: 'BIDORA',
      merchant_code: process.env.AMOLE_MERCHANT_CODE || 'BIDORA_AMOLE'
    }
  };
}

async function verify(reference, provider_reference) {
  if (!isEnabled()) {
    throw new Error('Amole is not enabled');
  }

  console.log(`[Amole] Verifying payment: ${reference}`);

  return {
    status: 'pending',
    provider_status: 'PENDING',
    transaction_id: provider_reference
  };
}

function extractReference(body, query) {
  return body.reference || query.reference || body.txn_ref;
}

module.exports = {
  name,
  label,
  isEnabled,
  initiate,
  verify,
  extractReference
};
