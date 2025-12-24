// lib/stripeHelpers.js
// Stripe helper functions for customer and payment method management

/**
 * Ensure a Stripe customer exists for a user
 * @param {Object} stripe - Stripe instance
 * @param {Object} knex - Knex instance
 * @param {number} userId - User ID
 * @returns {Promise<string>} Stripe customer ID
 */
async function ensureStripeCustomerForUser(stripe, knex, userId) {
  if (!stripe) throw new Error('Stripe is not configured on the server');
  
  // Fetch user to get email
  const user = await knex('users').where({ id: userId }).first();
  if (!user) throw new Error('User not found');
  const email = user.email || undefined;

  // Try to find an existing customer by email (best-effort since we don't persist customer id yet)
  let customer = null;
  if (email) {
    const existing = await stripe.customers.list({ email, limit: 1 });
    if (existing && existing.data && existing.data.length) {
      customer = existing.data[0];
    }
  }

  if (!customer) {
    customer = await stripe.customers.create({
      email: email,
      metadata: { user_id: String(userId) }
    });
  }
  return customer.id;
}

/**
 * Attach payment method to customer if not already attached
 * @param {Object} stripe - Stripe instance
 * @param {string} paymentMethodId - Payment method ID
 * @param {string} customerId - Customer ID
 */
async function attachPaymentMethodIfNeeded(stripe, paymentMethodId, customerId) {
  const pm = await stripe.paymentMethods.retrieve(paymentMethodId);
  if (!pm) throw new Error('PaymentMethod not found');
  if (!pm.customer) {
    await stripe.paymentMethods.attach(paymentMethodId, { customer: customerId });
    return;
  }
  if (typeof pm.customer === 'string' && pm.customer !== customerId) {
    throw new Error('PaymentMethod already attached to a different customer');
  }
}

/**
 * Get all payment methods for a customer
 * @param {Object} stripe - Stripe instance
 * @param {string} customerId - Stripe customer ID
 * @returns {Promise<Array>} List of payment methods
 */
async function getCustomerPaymentMethods(stripe, customerId) {
  if (!stripe) throw new Error('Stripe not configured');
  if (!customerId) throw new Error('customerId required');

  try {
    const paymentMethods = await stripe.paymentMethods.list({
      customer: customerId,
      type: 'card'
    });

    return paymentMethods.data;
  } catch (e) {
    console.error('[stripe] getCustomerPaymentMethods error:', e.message);
    return [];
  }
}

/**
 * Create a SetupIntent for saving a card
 * @param {Object} stripe - Stripe instance
 * @param {string} customerId - Stripe customer ID
 * @returns {Promise<Object>} SetupIntent with client_secret
 */
async function createSetupIntent(stripe, customerId) {
  if (!stripe) throw new Error('Stripe not configured');
  if (!customerId) throw new Error('customerId required');

  const setupIntent = await stripe.setupIntents.create({
    customer: customerId,
    payment_method_types: ['card'],
    usage: 'off_session'
  });

  return setupIntent;
}

/**
 * Create a PaymentIntent for an order
 * @param {Object} stripe - Stripe instance
 * @param {Object} params - { amount, currency, customerId, paymentMethodId, orderId, supplierId }
 * @returns {Promise<Object>} PaymentIntent
 */
async function createPaymentIntent(stripe, { 
  amount, 
  currency = 'aud', 
  customerId, 
  paymentMethodId, 
  orderId, 
  supplierId 
}) {
  if (!stripe) throw new Error('Stripe not configured');
  if (!amount || !customerId || !paymentMethodId) {
    throw new Error('amount, customerId, and paymentMethodId required');
  }

  const paymentIntent = await stripe.paymentIntents.create({
    amount: Math.round(amount * 100), // Convert to cents
    currency: currency.toLowerCase(),
    customer: customerId,
    payment_method: paymentMethodId,
    payment_method_types: ['card'],
    confirm: true,
    automatic_payment_methods: { enabled: false },
    description: `Grocery Order #${orderId}`,
    metadata: {
      order_id: String(orderId),
      supplier_id: String(supplierId)
    }
  });

  return paymentIntent;
}

/**
 * Map Stripe payment intent status to our payment status enum
 * @param {string} stripeStatus - Stripe status
 * @returns {string} Our payment status
 */
function mapStripeStatus(stripeStatus) {
  switch (stripeStatus) {
    case 'succeeded':
      return 'succeeded';
    case 'requires_capture':
      return 'processing';
    case 'processing':
    case 'requires_action':
    case 'requires_confirmation':
      return 'processing';
    case 'canceled':
    case 'requires_payment_method':
      return 'failed';
    default:
      return 'pending';
  }
}

module.exports = {
  ensureStripeCustomerForUser,
  attachPaymentMethodIfNeeded,
  getCustomerPaymentMethods,
  createSetupIntent,
  createPaymentIntent,
  mapStripeStatus
};
