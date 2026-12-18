/**
 * CBE Birr Payment Provider
 * Integration with Commercial Bank of Ethiopia's CBE Birr mobile money service
 */

const name = 'cbebirr';
const label = 'CBE Birr';

function isEnabled() {
  return (
    process.env.CBEBIRR_ENABLED === 'true' &&
    process.env.CBEBIRR_MERCHANT_ID &&
    process.env.CBEBIRR_API_KEY
  );
}

async function initiate({ reference, amount, order_number }) {
  if (!isEnabled()) {
    throw new Error('CBE Birr is not enabled');
  }

  // TODO: Actual CBE Birr API integration
  console.log(`[CBE Birr] Initiating payment: ${reference}, ${amount} ETB`);

  return {
    provider_reference: `CBE-${reference}`,
    checkout_url: null,
    instructions: {
      steps: [
        '1. Open CBE Birr app',
        '2. Select "Pay Merchant"',
        '3. Search for "BIDORA"',
        `4. Enter amount: ${amount.toFixed(2)} ETB`,
        `5. Payment reference: ${reference}`,
        '6. Confirm with your PIN'
      ],
      payment_code: reference,
      amount: amount,
      merchant_name: 'BIDORA',
      merchant_id: process.env.CBEBIRR_MERCHANT_ID || 'BIDORA_CBE'
    }
  };
}

async function verify(reference, provider_reference) {
  if (!isEnabled()) {
    throw new Error('CBE Birr is not enabled');
  }

  console.log(`[CBE Birr] Verifying payment: ${reference}`);

  return {
    status: 'pending',
    provider_status: 'PENDING',
    transaction_id: provider_reference
  };
}

function extractReference(body, query) {
  return body.reference || query.reference || body.transaction_ref;
}

module.exports = {
  name,
  label,
  isEnabled,
  initiate,
  verify,
  extractReference
};
