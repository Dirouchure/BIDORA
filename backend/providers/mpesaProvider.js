/**
 * M-Pesa Payment Provider
 * Integration with Safaricom's M-Pesa mobile money (for cross-border)
 */

const name = 'mpesa';
const label = 'M-Pesa';

function isEnabled() {
  return (
    process.env.MPESA_ENABLED === 'true' &&
    process.env.MPESA_SHORTCODE &&
    process.env.MPESA_CONSUMER_KEY &&
    process.env.MPESA_CONSUMER_SECRET
  );
}

async function initiate({ reference, amount, order_number }) {
  if (!isEnabled()) {
    throw new Error('M-Pesa is not enabled');
  }

  console.log(`[M-Pesa] Initiating payment: ${reference}, ${amount} ETB`);

  // Convert ETB to KES (approximate rate, should use live rates in production)
  const ksh_amount = (amount * 2.1).toFixed(2);

  return {
    provider_reference: `MPE-${reference}`,
    checkout_url: null,
    instructions: {
      steps: [
        '1. Go to M-Pesa menu',
        '2. Select "Lipa Na M-Pesa"',
        '3. Select "Pay Bill"',
        `4. Enter Business No: ${process.env.MPESA_SHORTCODE || '123456'}`,
        '5. Enter Account: BIDORA',
        `6. Enter amount: KSH ${ksh_amount}`,
        `7. Reference: ${reference}`,
        '8. Enter M-Pesa PIN'
      ],
      payment_code: reference,
      amount_etb: amount,
      amount_ksh: ksh_amount,
      business_number: process.env.MPESA_SHORTCODE || '123456',
      account_name: 'BIDORA'
    }
  };
}

async function verify(reference, provider_reference) {
  if (!isEnabled()) {
    throw new Error('M-Pesa is not enabled');
  }

  console.log(`[M-Pesa] Verifying payment: ${reference}`);

  return {
    status: 'pending',
    provider_status: 'PENDING',
    transaction_id: provider_reference
  };
}

function extractReference(body, query) {
  return body.reference || query.reference || body.BillRefNumber;
}

module.exports = {
  name,
  label,
  isEnabled,
  initiate,
  verify,
  extractReference
};
