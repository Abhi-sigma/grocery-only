/**
 * Order Fulfillment Integration Tests
 * Tests the complete order fulfillment workflow
 */

const request = require('supertest');
const { cleanDatabase } = require('../helpers/testDatabase');
const { createTestOrder } = require('../helpers/testHelpers');
const { createTestServer } = require('../helpers/testSetup');

// No mocking - use real Stripe test API with test payment methods
// Stripe provides permanent test payment method IDs that work in test mode:
// pm_card_visa - Visa test card that always succeeds
const TEST_PAYMENT_METHOD_ID = 'pm_card_visa';

describe('Order Fulfillment System', () => {
  let app;
  let server;
  let testData;

  beforeAll(async () => {
    // Create test server
    app = createTestServer();
    server = app.listen(0); // Random port
  });

  beforeEach(async () => {
    // Clean database before each test
    await cleanDatabase();
    
    // Create test order setup with Stripe test payment method
    testData = await createTestOrder({
      orderOverrides: {
        payment_method_id: TEST_PAYMENT_METHOD_ID,
        total: 50.00
      }
    });
  });

  afterAll(async () => {
    await server.close();
  });

  describe('POST /api/orders/:id/accept', () => {
    // Note: These tests require STRIPE_SECRET_KEY environment variable
    // Skip if Stripe is not configured
    const skipStripeTests = !process.env.STRIPE_SECRET_KEY;
    
    it('should accept order and charge customer', async () => {
      const response = await request(app)
        .post(`/api/orders/${testData.order.id}/accept`)
        .set('Authorization', `Bearer ${testData.supplierToken}`);

      if (response.status !== 200) {
        console.log('Error response:', response.body);
      }
      expect(response.status).toBe(200);
      expect(response.body.status).toBe('confirmed');
      expect(response.body.payment_status).toBe('succeeded');
      expect(response.body.payment_intent_id).toMatch(/^pi_/); // Stripe payment intent ID
      expect(response.body.confirmed_at).toBeTruthy();
    });

    it('should handle $0 orders without payment', async () => {
      // Create $0 order without payment method
      const zeroOrderData = await createTestOrder({
        orderOverrides: {
          total: 0,
          subtotal: 0,
          delivery_fee: 0,
          tax: 0,
          payment_method_id: null
        }
      });

      const response = await request(app)
        .post(`/api/orders/${zeroOrderData.order.id}/accept`)
        .set('Authorization', `Bearer ${zeroOrderData.supplierToken}`);

      if (response.status !== 200) {
        console.log('$0 order error:', response.body);
        console.log('Order total:', zeroOrderData.order.total, typeof zeroOrderData.order.total);
      }
      expect(response.status).toBe(200);
      expect(response.body.status).toBe('confirmed');
      expect(response.body.payment_status).toBe('not_required');
    });

    it('should reject if no payment method', async () => {
      // Create order without payment method
      const noPaymentData = await createTestOrder({
        orderOverrides: {
          payment_method_id: null,
          total: 50.00
        }
      });

      const response = await request(app)
        .post(`/api/orders/${noPaymentData.order.id}/accept`)
        .set('Authorization', `Bearer ${noPaymentData.supplierToken}`);

      expect(response.status).toBe(400);
      expect(response.body.error).toContain('payment_method_id is required');
    });

    it('should reject if not supplier', async () => {
      const response = await request(app)
        .post(`/api/orders/${testData.order.id}/accept`)
        .set('Authorization', `Bearer ${testData.customerToken}`);

      expect(response.status).toBe(403);
    });
  });

  describe('PUT /api/orders/:id/status', () => {
    beforeEach(async () => {
      // Accept order first
      await request(app)
        .post(`/api/orders/${testData.order.id}/accept`)
        .set('Authorization', `Bearer ${testData.supplierToken}`);
    });

    it('should update order to preparing', async () => {
      const response = await request(app)
        .put(`/api/orders/${testData.order.id}/status`)
        .set('Authorization', `Bearer ${testData.supplierToken}`)
        .send({ status: 'preparing' });

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('preparing');
      expect(response.body.prepared_at).toBeTruthy();
    });

    it('should update to ready_for_pickup with adjustments', async () => {
      const itemAdjustments = {
        [testData.order.items[0].id]: {
          packed: true,
          replaced: false,
          removed: false,
          priceDifference: 0
        },
        [testData.order.items[1].id]: {
          packed: false,
          replaced: false,
          removed: true,
          priceDifference: -15.00
        }
      };

      const response = await request(app)
        .put(`/api/orders/${testData.order.id}/status`)
        .set('Authorization', `Bearer ${testData.supplierToken}`)
        .send({
          status: 'ready_for_pickup',
          item_adjustments: itemAdjustments,
          refund_method: 'refund',
          refund_amount: 15.00
        });

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('ready_for_pickup');
      expect(response.body.ready_at).toBeTruthy();
      expect(response.body.refund_method).toBe('refund');
      expect(parseFloat(response.body.refund_amount)).toBe(15.00);
    });

    it('should track all status timestamps', async () => {
      // Preparing
      await request(app)
        .put(`/api/orders/${testData.order.id}/status`)
        .set('Authorization', `Bearer ${testData.supplierToken}`)
        .send({ status: 'preparing' });

      // Ready
      await request(app)
        .put(`/api/orders/${testData.order.id}/status`)
        .set('Authorization', `Bearer ${testData.supplierToken}`)
        .send({ status: 'ready_for_pickup' });

      // Out for delivery
      await request(app)
        .put(`/api/orders/${testData.order.id}/status`)
        .set('Authorization', `Bearer ${testData.supplierToken}`)
        .send({ status: 'out_for_delivery' });

      // Delivered
      const response = await request(app)
        .put(`/api/orders/${testData.order.id}/status`)
        .set('Authorization', `Bearer ${testData.supplierToken}`)
        .send({ status: 'delivered' });

      expect(response.body.prepared_at).toBeTruthy();
      expect(response.body.ready_at).toBeTruthy();
      expect(response.body.picked_up_at).toBeTruthy();
      expect(response.body.delivered_at).toBeTruthy();
    });

    it('should reject invalid status', async () => {
      const response = await request(app)
        .put(`/api/orders/${testData.order.id}/status`)
        .set('Authorization', `Bearer ${testData.supplierToken}`)
        .send({ status: 'invalid_status' });

      expect(response.status).toBe(400);
      expect(response.body.error).toContain('Invalid status');
    });
  });

  describe('POST /api/orders/:id/complete', () => {
    beforeEach(async () => {
      // Accept and deliver order
      await request(app)
        .post(`/api/orders/${testData.order.id}/accept`)
        .set('Authorization', `Bearer ${testData.supplierToken}`);

      await request(app)
        .put(`/api/orders/${testData.order.id}/status`)
        .set('Authorization', `Bearer ${testData.supplierToken}`)
        .send({ status: 'delivered' });
    });

    it('should allow customer to complete order', async () => {
      const response = await request(app)
        .post(`/api/orders/${testData.order.id}/complete`)
        .set('Authorization', `Bearer ${testData.customerToken}`);

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('completed');
      expect(response.body.completed_at).toBeTruthy();
    });

    it('should reject if not order owner', async () => {
      const response = await request(app)
        .post(`/api/orders/${testData.order.id}/complete`)
        .set('Authorization', `Bearer ${testData.supplierToken}`);

      expect(response.status).toBe(403);
    });
  });

  describe('Complete Workflow', () => {
    it('should complete full order lifecycle', async () => {
      // 1. Accept order
      const accepted = await request(app)
        .post(`/api/orders/${testData.order.id}/accept`)
        .set('Authorization', `Bearer ${testData.supplierToken}`);
      expect(accepted.body.status).toBe('confirmed');

      // 2. Start preparing
      const preparing = await request(app)
        .put(`/api/orders/${testData.order.id}/status`)
        .set('Authorization', `Bearer ${testData.supplierToken}`)
        .send({ status: 'preparing' });
      expect(preparing.body.status).toBe('preparing');

      // 3. Mark ready
      const ready = await request(app)
        .put(`/api/orders/${testData.order.id}/status`)
        .set('Authorization', `Bearer ${testData.supplierToken}`)
        .send({ status: 'ready_for_pickup' });
      expect(ready.body.status).toBe('ready_for_pickup');

      // 4. Out for delivery
      const outForDelivery = await request(app)
        .put(`/api/orders/${testData.order.id}/status`)
        .set('Authorization', `Bearer ${testData.supplierToken}`)
        .send({ status: 'out_for_delivery' });
      expect(outForDelivery.body.status).toBe('out_for_delivery');

      // 5. Delivered
      const delivered = await request(app)
        .put(`/api/orders/${testData.order.id}/status`)
        .set('Authorization', `Bearer ${testData.supplierToken}`)
        .send({ status: 'delivered' });
      expect(delivered.body.status).toBe('delivered');

      // 6. Customer completes
      const completed = await request(app)
        .post(`/api/orders/${testData.order.id}/complete`)
        .set('Authorization', `Bearer ${testData.customerToken}`);
      expect(completed.body.status).toBe('completed');

      // Verify all timestamps
      expect(completed.body.confirmed_at).toBeTruthy();
      expect(completed.body.prepared_at).toBeTruthy();
      expect(completed.body.ready_at).toBeTruthy();
      expect(completed.body.picked_up_at).toBeTruthy();
      expect(completed.body.delivered_at).toBeTruthy();
      expect(completed.body.completed_at).toBeTruthy();
    });
  });
});
