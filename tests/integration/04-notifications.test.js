/**
 * Notifications Integration Tests
 * Tests notification creation, delivery, and retrieval
 */

const request = require('supertest');
const { cleanDatabase, getTestDb } = require('../helpers/testDatabase');
const { createTestUser } = require('../helpers/testHelpers');
const { createTestServer } = require('../helpers/testSetup');
const { emitNotification } = require('../../grocery-api/lib/notifications');

describe('Notifications System', () => {
  let app;
  let server;
  let customerUser;
  let customerToken;
  let supplierUser;
  let supplierToken;

  beforeAll(async () => {
    app = createTestServer();
    server = app.listen(0);
  });

  beforeEach(async () => {
    await cleanDatabase();
    
    // Create test users
    const customer = await createTestUser('customer');
    customerUser = customer.user;
    customerToken = customer.token;
    
    const supplier = await createTestUser('supplier');
    supplierUser = supplier.user;
    supplierToken = supplier.token;
  });

  afterAll(async () => {
    await server.close();
  });

  describe('emitNotification()', () => {
    it('should create notification in database', async () => {
      const db = getTestDb();
      
      await emitNotification(db, {
        type: 'order_update',
        title: 'Test Notification',
        body: 'This is a test notification',
        data: { order_id: '123' },
        userIds: [customerUser.id]
      });
      
      const notifications = await db('notifications')
        .where({ user_id: customerUser.id });
      
      expect(notifications).toHaveLength(1);
      expect(notifications[0].title).toBe('Test Notification');
      expect(notifications[0].message).toBe('This is a test notification');
      expect(notifications[0].type).toBe('order_update');
      expect(notifications[0].is_read).toBe(false);
      expect(notifications[0].is_sent).toBe(false);
    });

    it('should create notifications for multiple users', async () => {
      const db = getTestDb();
      
      await emitNotification(db, {
        type: 'system_announcement',
        title: 'System Update',
        body: 'System will be down for maintenance',
        userIds: [customerUser.id, supplierUser.id]
      });
      
      const customerNotifs = await db('notifications')
        .where({ user_id: customerUser.id });
      const supplierNotifs = await db('notifications')
        .where({ user_id: supplierUser.id });
      
      expect(customerNotifs).toHaveLength(1);
      expect(supplierNotifs).toHaveLength(1);
      expect(customerNotifs[0].title).toBe('System Update');
      expect(supplierNotifs[0].title).toBe('System Update');
    });

    it('should store metadata as JSON', async () => {
      const db = getTestDb();
      
      const metadata = {
        order_id: '123',
        supplier_id: '456',
        amount: 50.00
      };
      
      await emitNotification(db, {
        type: 'order_confirmed',
        title: 'Order Confirmed',
        body: 'Your order has been confirmed',
        data: metadata,
        userIds: [customerUser.id]
      });
      
      const notification = await db('notifications')
        .where({ user_id: customerUser.id })
        .first();
      
      // PostgreSQL returns JSON columns as objects, not strings
      const storedMetadata = typeof notification.metadata === 'string' 
        ? JSON.parse(notification.metadata) 
        : notification.metadata;
      expect(storedMetadata.order_id).toBe('123');
      expect(storedMetadata.supplier_id).toBe('456');
      expect(storedMetadata.amount).toBe(50.00);
    });

    it('should set correct default values', async () => {
      const db = getTestDb();
      
      await emitNotification(db, {
        type: 'test',
        title: 'Test',
        body: 'Test body',
        userIds: [customerUser.id]
      });
      
      const notification = await db('notifications')
        .where({ user_id: customerUser.id })
        .first();
      
      expect(notification.recipient_type).toBe('user');
      expect(notification.priority).toBe('normal');
      expect(notification.send_push).toBe(true);
      expect(notification.send_email).toBe(false);
      expect(notification.send_sms).toBe(false);
      expect(notification.show_in_app).toBe(true);
      expect(notification.is_read).toBe(false);
      expect(notification.is_sent).toBe(false);
      expect(notification.is_delivered).toBe(false);
    });
  });

  describe('GET /api/notifications', () => {
    it('should retrieve user notifications', async () => {
      const db = getTestDb();
      
      // Create some notifications
      await emitNotification(db, {
        type: 'order_update',
        title: 'Order Accepted',
        body: 'Your order has been accepted',
        userIds: [customerUser.id]
      });
      
      await emitNotification(db, {
        type: 'order_update',
        title: 'Order Preparing',
        body: 'Your order is being prepared',
        userIds: [customerUser.id]
      });
      
      const response = await request(app)
        .get('/api/notifications')
        .set('Authorization', `Bearer ${customerToken}`);
      
      expect(response.status).toBe(200);
      expect(response.body).toHaveLength(2);
      expect(response.body[0].title).toBe('Order Preparing'); // Most recent first
      expect(response.body[1].title).toBe('Order Accepted');
    });

    it('should only show notifications for authenticated user', async () => {
      const db = getTestDb();
      
      await emitNotification(db, {
        type: 'test',
        title: 'Customer Notification',
        body: 'For customer only',
        userIds: [customerUser.id]
      });
      
      await emitNotification(db, {
        type: 'test',
        title: 'Supplier Notification',
        body: 'For supplier only',
        userIds: [supplierUser.id]
      });
      
      const response = await request(app)
        .get('/api/notifications')
        .set('Authorization', `Bearer ${customerToken}`);
      
      expect(response.status).toBe(200);
      expect(response.body).toHaveLength(1);
      expect(response.body[0].title).toBe('Customer Notification');
    });

    it('should filter by unread status', async () => {
      const db = getTestDb();
      
      // Create read and unread notifications
      await emitNotification(db, {
        type: 'test',
        title: 'Unread Notification',
        body: 'Not read yet',
        userIds: [customerUser.id]
      });
      
      const [readNotif] = await db('notifications')
        .insert({
          user_id: customerUser.id,
          type: 'test',
          title: 'Read Notification',
          message: 'Already read',
          is_read: true,
          read_at: new Date(),
          recipient_type: 'user',
          priority: 'normal',
          send_push: false,
          send_email: false,
          send_sms: false,
          show_in_app: true,
          is_sent: false,
          is_delivered: false,
          metadata: JSON.stringify({}),
          created_at: new Date(),
          updated_at: new Date()
        })
        .returning('*');
      
      const response = await request(app)
        .get('/api/notifications?unread=true')
        .set('Authorization', `Bearer ${customerToken}`);
      
      expect(response.status).toBe(200);
      expect(response.body).toHaveLength(1);
      expect(response.body[0].title).toBe('Unread Notification');
    });

    it('should require authentication', async () => {
      const response = await request(app)
        .get('/api/notifications');
      
      expect(response.status).toBe(401);
    });
  });

  describe('PUT /api/notifications/:id/read', () => {
    it('should mark notification as read', async () => {
      const db = getTestDb();
      
      await emitNotification(db, {
        type: 'test',
        title: 'Test Notification',
        body: 'Test body',
        userIds: [customerUser.id]
      });
      
      const notification = await db('notifications')
        .where({ user_id: customerUser.id })
        .first();
      
      const response = await request(app)
        .put(`/api/notifications/${notification.id}/read`)
        .set('Authorization', `Bearer ${customerToken}`);
      
      expect(response.status).toBe(200);
      expect(response.body.is_read).toBe(true);
      expect(response.body.read_at).toBeTruthy();
      
      // Verify in database
      const updated = await db('notifications')
        .where({ id: notification.id })
        .first();
      
      expect(updated.is_read).toBe(true);
      expect(updated.read_at).toBeTruthy();
    });

    it('should not allow marking other user notifications as read', async () => {
      const db = getTestDb();
      
      await emitNotification(db, {
        type: 'test',
        title: 'Supplier Notification',
        body: 'For supplier',
        userIds: [supplierUser.id]
      });
      
      const notification = await db('notifications')
        .where({ user_id: supplierUser.id })
        .first();
      
      const response = await request(app)
        .put(`/api/notifications/${notification.id}/read`)
        .set('Authorization', `Bearer ${customerToken}`);
      
      expect(response.status).toBe(403);
    });

    it('should require authentication', async () => {
      const response = await request(app)
        .put('/api/notifications/1/read');
      
      expect(response.status).toBe(401);
    });
  });

  describe('POST /api/notifications/read-all', () => {
    it('should mark all user notifications as read', async () => {
      const db = getTestDb();
      
      // Create multiple notifications
      await emitNotification(db, {
        type: 'test',
        title: 'Notification 1',
        body: 'Body 1',
        userIds: [customerUser.id]
      });
      
      await emitNotification(db, {
        type: 'test',
        title: 'Notification 2',
        body: 'Body 2',
        userIds: [customerUser.id]
      });
      
      await emitNotification(db, {
        type: 'test',
        title: 'Notification 3',
        body: 'Body 3',
        userIds: [customerUser.id]
      });
      
      const response = await request(app)
        .post('/api/notifications/read-all')
        .set('Authorization', `Bearer ${customerToken}`);
      
      expect(response.status).toBe(200);
      expect(response.body.updated).toBe(3);
      
      // Verify all are read
      const notifications = await db('notifications')
        .where({ user_id: customerUser.id });
      
      expect(notifications.every(n => n.is_read)).toBe(true);
    });

    it('should only affect authenticated user notifications', async () => {
      const db = getTestDb();
      
      await emitNotification(db, {
        type: 'test',
        title: 'Customer Notification',
        body: 'For customer',
        userIds: [customerUser.id]
      });
      
      await emitNotification(db, {
        type: 'test',
        title: 'Supplier Notification',
        body: 'For supplier',
        userIds: [supplierUser.id]
      });
      
      const response = await request(app)
        .post('/api/notifications/read-all')
        .set('Authorization', `Bearer ${customerToken}`);
      
      expect(response.status).toBe(200);
      expect(response.body.updated).toBe(1);
      
      // Verify supplier notification is still unread
      const supplierNotif = await db('notifications')
        .where({ user_id: supplierUser.id })
        .first();
      
      expect(supplierNotif.is_read).toBe(false);
    });
  });

  describe('GET /api/notifications/unread-count', () => {
    it('should return count of unread notifications', async () => {
      const db = getTestDb();
      
      // Create 3 unread notifications
      await emitNotification(db, {
        type: 'test',
        title: 'Notification 1',
        body: 'Body 1',
        userIds: [customerUser.id]
      });
      
      await emitNotification(db, {
        type: 'test',
        title: 'Notification 2',
        body: 'Body 2',
        userIds: [customerUser.id]
      });
      
      await emitNotification(db, {
        type: 'test',
        title: 'Notification 3',
        body: 'Body 3',
        userIds: [customerUser.id]
      });
      
      const response = await request(app)
        .get('/api/notifications/unread-count')
        .set('Authorization', `Bearer ${customerToken}`);
      
      expect(response.status).toBe(200);
      expect(response.body.count).toBe(3);
    });

    it('should return 0 when all notifications are read', async () => {
      const db = getTestDb();
      
      await emitNotification(db, {
        type: 'test',
        title: 'Notification',
        body: 'Body',
        userIds: [customerUser.id]
      });
      
      // Mark as read
      await db('notifications')
        .where({ user_id: customerUser.id })
        .update({ is_read: true, read_at: new Date() });
      
      const response = await request(app)
        .get('/api/notifications/unread-count')
        .set('Authorization', `Bearer ${customerToken}`);
      
      expect(response.status).toBe(200);
      expect(response.body.count).toBe(0);
    });
  });
});
