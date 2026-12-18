// TEST PROVIDER: no real money. Only works when PAYMENT_MODE=test.
// A real provider (Telebirr, CBE ...) is a file with the same functions.

const results = new Map(); // reference -> { status, amount }

module.exports = {
  name: 'mock',
  label: 'Test payment (no real money)',

  isEnabled() {
    return process.env.PAYMENT_MODE === 'test';
  },

  // start a payment at the provider
  async initiate({ reference, amount }) {
    results.set(reference, { status: 'pending', amount });
    return {
      provider_reference: `MOCK-${reference}`,
      checkout_url: null,
      instructions: 'Test mode: call POST /api/payments/mock/<reference>/simulate',
    };
  },

  // ask the provider what really happened (server to server)
  async verify({ reference }) {
    const r = results.get(reference);
    if (!r) return { status: 'unknown' };
    return {
      status: r.status, // pending | success | failed
      amount: r.amount,
      currency: 'ETB',
      provider_reference: `MOCK-${reference}`,
    };
  },

  // test helper only: pretend the buyer paid or failed
  simulate(reference, outcome) {
    const r = results.get(reference);
    if (!r) return false;
    r.status = outcome;
    return true;
  },
};