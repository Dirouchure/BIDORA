/**
 * Telebirr Payment Provider
 * Integration with Ethio Telecom's Telebirr mobile money service
 */

const name = 'telebirr';
const label = 'Telebirr';

// Check if Telebirr is configured and enabled
function isEnabled() {
  return (
    process.env.TELEBIRR_ENABLED === 'true' &&
    process.env.TELEBIRR_APP_ID &&
    process.env.TELEBIRR_APP_KEY
  );
}

/**
 * Initiate a Telebirr payment
 * @param {Object} params - Payment parameters
 * @param {string} params.reference - Internal payment reference
 * @param {number} params.amount - Amount in ETB
 * @param {string} params.order_number - Order number
 * @returns {Promise<Object>} Payment initiation result
 */
async function initiate({ reference, amount, order_number }) {
  // In production, integrate with actual Telebirr API
  // For now, return mock response for development
  
  if (!isEnabled()) {
    throw new Error('Telebirr is not enabled');
  }

  // TODO: Actual Telebirr API integration
  // const response = await fetch('https://api.ethiotelecom.et/telebirr/checkout', {
  //   method: 'POST',
  //   headers: {
  //     'Content-Type': 'application/json',
  //     'X-App-Id': process.env.TELEBIRR_APP_ID,
  //     'X-App-Key': process.env.TELEBIRR_APP_KEY
  //   },
  //   body: JSON.stringify({
  //     reference,
  //     amount,
  //     currency: 'ETB',
  //     description: `BIDORA Order ${order_number}`,
  //     return_url: `${process.env.FRONTEND_URL}/payment/callback`,
  //     notify_url: `${process.env.API_URL}/payments/callback/telebirr`
  //   })
  // });

  console.log(`[Telebirr] Initiating payment: ${reference}, ${amount} ETB`);

  return {
    provider_reference: `TBR-${reference}`,
    checkout_url: null, // In-app payment, no URL needed
    instructions: {
      steps: [
        '1. Open Telebirr app on your phone',
        '2. Go to "Pay for Services"',
        '3. Select "BIDORA"',
        `4. Enter amount: ${amount.toFixed(2)} ETB`,
        `5. Use reference: ${reference}`,
        '6. Enter your PIN to complete payment'
      ],
      payment_code: reference,
      amount: amount,
      merchant_name: 'BIDORA',
      merchant_code: process.env.TELEBIRR_MERCHANT_CODE || 'BIDORA001'
    }
  };
}

/**
 * Verify payment status with Telebirr
 * @param {string} reference - Internal payment reference
 * @param {string} provider_reference - Telebirr transaction reference
 * @returns {Promise<Object>} Verification result
 */
async function verify(reference, provider_reference) {
  if (!isEnabled()) {
    throw new Error('Telebirr is not enabled');
  }

  // TODO: Actual Telebirr API verification
  // const response = await fetch(`https://api.ethiotelecom.et/telebirr/verify/${provider_reference}`, {
  //   headers: {
  //     'X-App-Id': process.env.TELEBIRR_APP_ID,
  //     'X-App-Key': process.env.TELEBIRR_APP_KEY
  //   }
  // });

  console.log(`[Telebirr] Verifying payment: ${reference}`);

  // For development: return pending (would be 'success' or 'failed' in production)
  return {
    status: 'pending',
    provider_status: 'PENDING',
    transaction_id: provider_reference
  };
}

/**
 * Extract reference from callback data
 * @param {Object} body - Callback request body
 * @param {Object} query - Callback request query params
 * @returns {string|null} Payment reference
 */
function extractReference(body, query) {
  return body.reference || query.reference || body.merchant_reference;
}

module.exports = {
  name,
  label,
  isEnabled,
  initiate,
  verify,
  extractReference
};
