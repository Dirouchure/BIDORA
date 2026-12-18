/**
 * Awash Birr Payment Provider
 * Integration with Bank of Abyssinia (Awash Bank) mobile money service
 */

const name = 'awashbirr';
const label = 'Awash Birr';

function isEnabled() {
  return (
    process.env.AWASHBIRR_ENABLED === 'true' &&
    process.env.AWASHBIRR_MERCHANT_ID &&
    process.env.AWASHBIRR_API_KEY
  );
}

async function initiate({ reference, amount, order_number }) {
  if (!isEnabled()) {
    throw new Error('Awash Birr is not enabled');
  }

  console.log(`[Awash Birr] Initiating payment: ${reference}, ${amount} ETB`);

  return {
    provider_reference: `AWB-${reference}`,
    checkout_url: null,
    instructions: {
      steps: [
        '1. Open Awash Mobile Banking app',
        '2. Go to "Payments"',
        '3. Select "Pay Merchant"',
        '4. Search for "BIDORA"',
        `5. Enter amount: ${amount.toFixed(2)} ETB`,
        `6. Reference: ${reference}`,
        '7. Confirm with PIN/fingerprint'
      ],
      payment_code: reference,
      amount: amount,
      merchant_name: 'BIDORA',
      merchant_id: process.env.AWASHBIRR_MERCHANT_ID || 'BIDORA_AWASH'
    }
  };
}

async function verify(reference, provider_reference) {
  if (!isEnabled()) {
    throw new Error('Awash Birr is not enabled');
  }

  console.log(`[Awash Birr] Verifying payment: ${reference}`);

  return {
    status: 'pending',
    provider_status: 'PENDING',
    transaction_id: provider_reference
  };
}

function extractReference(body, query) {
  return body.reference || query.reference || body.payment_ref;
}

module.exports = {
  name,
  label,
  isEnabled,
  initiate,
  verify,
  extractReference
};
