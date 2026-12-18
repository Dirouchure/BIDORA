/**
 * e-Birr Payment Provider  
 * Integration with e-Birr mobile money service
 */

const name = 'ebirr';
const label = 'e-Birr';

function isEnabled() {
  return (
    process.env.EBIRR_ENABLED === 'true' &&
    process.env.EBIRR_MERCHANT_CODE &&
    process.env.EBIRR_SECRET_KEY
  );
}

async function initiate({ reference, amount, order_number }) {
  if (!isEnabled()) {
    throw new Error('e-Birr is not enabled');
  }

  console.log(`[e-Birr] Initiating payment: ${reference}, ${amount} ETB`);

  return {
    provider_reference: `EBR-${reference}`,
    checkout_url: null,
    instructions: {
      steps: [
        '1. Dial *847# on your phone',
        '2. Select "Pay for Goods and Services"',
        '3. Enter Merchant Code: BIDORA',
        `4. Enter amount: ${amount.toFixed(2)} ETB`,
        `5. Reference: ${reference}`,
        '6. Enter PIN to confirm'
      ],
      ussd_code: '*847#',
      payment_code: reference,
      amount: amount,
      merchant_name: 'BIDORA',
      merchant_code: process.env.EBIRR_MERCHANT_CODE || 'BIDORA'
    }
  };
}

async function verify(reference, provider_reference) {
  if (!isEnabled()) {
    throw new Error('e-Birr is not enabled');
  }

  console.log(`[e-Birr] Verifying payment: ${reference}`);

  return {
    status: 'pending',
    provider_status: 'PENDING',
    transaction_id: provider_reference
  };
}

function extractReference(body, query) {
  return body.reference || query.reference || body.merchant_ref;
}

module.exports = {
  name,
  label,
  isEnabled,
  initiate,
  verify,
  extractReference
};
