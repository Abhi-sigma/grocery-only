/**
 * Test: Create Grocery Supplier
 * 
 * This test verifies that:
 * 1. A superadmin can create a new supplier
 * 2. Supplier data is properly validated
 * 3. Supplier is created with correct attributes
 * 4. Supplier can be retrieved after creation
 */

const request = require('supertest');
const { createTestServer, knex, cleanDatabase, createSuperAdmin } = require('../helpers/testSetup');

describe('Create Grocery Supplier', () => {
  let server;
  let app;
  let adminToken;

  // Setup: Create server before all tests
  beforeAll(async () => {
    app = createTestServer();
    server = app.listen(0);
  });

  beforeEach(async () => {
    // Clean database before each test
    await cleanDatabase();
    
    // Recreate superadmin and get token for each test
    await createSuperAdmin();
    const loginResponse = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'admin@test.com',
        password: 'admin123'
      });
    
    adminToken = loginResponse.body.token;
  });

  afterAll(async () => {
    await server.close();
  });

  describe('POST /api/suppliers', () => {
    test('should successfully create a grocery supplier with valid data', async () => {
      // Arrange: Prepare supplier data
      const supplierData = {
        business_name: 'Fresh Grocery Market',
        description: 'Your local source for fresh groceries and produce',
        email: 'contact@freshmarket.com',
        phone: '0400123456',
        address: '123 Market Street, Sydney NSW 2000'
      };

      // Act: Create supplier
      const response = await request(app)
        .post('/api/suppliers')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(supplierData)
        .expect('Content-Type', /json/)
        .expect(201);

      // Assert: Check response structure
      expect(response.body).toHaveProperty('supplier');
      expect(response.body.supplier).toHaveProperty('id');
      
      // Assert: Check supplier data
      expect(response.body.supplier.business_name).toBe('Fresh Grocery Market');
      expect(response.body.supplier.description).toBe('Your local source for fresh groceries and produce');
      expect(response.body.supplier.is_active).toBe(true);
      
      // Assert: Verify in database
      const dbSupplier = await knex('suppliers')
        .where({ id: response.body.supplier.id })
        .first();
      
      expect(dbSupplier).toBeDefined();
      expect(dbSupplier.business_name).toBe('Fresh Grocery Market');
    });

    test('should create multiple suppliers successfully', async () => {
      // Arrange: Prepare multiple suppliers
      const suppliers = [
        {
          business_name: 'Organic Groceries',
          description: 'Certified organic products',
          email: 'info@organic.com',
          phone: '0400111111'
        },
        {
          business_name: 'Daily Essentials',
          description: 'Everything you need daily',
          email: 'hello@daily.com',
          phone: '0400222222'
        },
        {
          business_name: 'Premium Foods',
          description: 'Premium quality groceries',
          email: 'contact@premium.com',
          phone: '0400333333'
        }
      ];

      // Act: Create all suppliers
      const createdSuppliers = [];
      for (const supplierData of suppliers) {
        const response = await request(app)
          .post('/api/suppliers')
          .set('Authorization', `Bearer ${adminToken}`)
          .send(supplierData)
          .expect(201);
        
        createdSuppliers.push(response.body.supplier);
      }

      // Assert: All suppliers created
      expect(createdSuppliers).toHaveLength(3);
      expect(createdSuppliers[0].business_name).toBe('Organic Groceries');
      expect(createdSuppliers[1].business_name).toBe('Daily Essentials');
      expect(createdSuppliers[2].business_name).toBe('Premium Foods');

      // Assert: Verify in database
      const dbSuppliers = await knex('suppliers').select('*');
      expect(dbSuppliers).toHaveLength(3);
    });

    test('should fail to create supplier without authentication', async () => {
      // Arrange: Prepare supplier data
      const supplierData = {
        business_name: 'Test Supplier',
        description: 'Test description'
      };

      // Act: Attempt to create without token
      const response = await request(app)
        .post('/api/suppliers')
        .send(supplierData)
        .expect('Content-Type', /json/)
        .expect(401);

      // Assert: Should return unauthorized error
      expect(response.body).toHaveProperty('error');
    });

    test('should fail to create supplier with missing required fields', async () => {
      // Arrange: Incomplete supplier data (missing business_name)
      const supplierData = {
        description: 'Test description'
      };

      // Act: Attempt to create with missing fields
      const response = await request(app)
        .post('/api/suppliers')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(supplierData)
        .expect('Content-Type', /json/)
        .expect(400);

      // Assert: Should return validation error
      expect(response.body).toHaveProperty('error');
    });

    test('should fail to create supplier with duplicate business name', async () => {
      // Arrange: Create first supplier
      const supplierData = {
        business_name: 'Unique Grocery Store',
        description: 'First store'
      };

      await request(app)
        .post('/api/suppliers')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(supplierData)
        .expect(201);

      // Act: Attempt to create duplicate
      const response = await request(app)
        .post('/api/suppliers')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(supplierData)
        .expect('Content-Type', /json/)
        .expect(409);

      // Assert: Should return conflict error
      expect(response.body).toHaveProperty('error');
    });
  });

  describe('GET /api/suppliers', () => {
    test('should retrieve all suppliers', async () => {
      // Arrange: Create test suppliers
      await request(app)
        .post('/api/suppliers')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          business_name: 'Supplier One',
          description: 'First supplier'
        });

      await request(app)
        .post('/api/suppliers')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          business_name: 'Supplier Two',
          description: 'Second supplier'
        });

      // Act: Get all suppliers
      const response = await request(app)
        .get('/api/suppliers')
        .expect('Content-Type', /json/)
        .expect(200);

      // Assert: Should return array of suppliers
      expect(response.body).toHaveProperty('suppliers');
      expect(Array.isArray(response.body.suppliers)).toBe(true);
      expect(response.body.suppliers.length).toBeGreaterThanOrEqual(2);
    });

    test('should retrieve single supplier by ID', async () => {
      // Arrange: Create a supplier
      const createResponse = await request(app)
        .post('/api/suppliers')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          business_name: 'Test Supplier',
          description: 'Test description'
        })
        .expect(201);

      const supplierId = createResponse.body.supplier.id;

      // Act: Get supplier by ID
      const response = await request(app)
        .get(`/api/suppliers/${supplierId}`)
        .expect('Content-Type', /json/)
        .expect(200);

      // Assert: Should return supplier details
      expect(response.body).toHaveProperty('supplier');
      expect(response.body.supplier.id).toBe(supplierId);
      expect(response.body.supplier.business_name).toBe('Test Supplier');
    });

    test('should return 404 for non-existent supplier', async () => {
      // Act: Attempt to get non-existent supplier
      const response = await request(app)
        .get('/api/suppliers/99999')
        .expect('Content-Type', /json/)
        .expect(404);

      // Assert: Should return not found error
      expect(response.body).toHaveProperty('error');
    });
  });

  describe('PUT /api/suppliers/:id', () => {
    test('should update supplier information', async () => {
      // Arrange: Create a supplier
      const createResponse = await request(app)
        .post('/api/suppliers')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          business_name: 'Original Name',
          description: 'Original description'
        })
        .expect(201);

      const supplierId = createResponse.body.supplier.id;

      // Act: Update supplier
      const updateResponse = await request(app)
        .put(`/api/suppliers/${supplierId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          business_name: 'Updated Name',
          description: 'Updated description'
        })
        .expect('Content-Type', /json/)
        .expect(200);

      // Assert: Should return updated supplier
      expect(updateResponse.body.supplier.business_name).toBe('Updated Name');
      expect(updateResponse.body.supplier.description).toBe('Updated description');

      // Assert: Verify in database
      const dbSupplier = await knex('suppliers')
        .where({ id: supplierId })
        .first();
      
      expect(dbSupplier.business_name).toBe('Updated Name');
    });
  });

  describe('Supplier Status Management', () => {
    test('should create supplier with active status by default', async () => {
      // Act: Create supplier
      const response = await request(app)
        .post('/api/suppliers')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          business_name: 'Active Supplier',
          description: 'Should be active by default'
        })
        .expect(201);

      // Assert: Should be active
      expect(response.body.supplier.is_active).toBe(true);
    });

    test('should be able to deactivate supplier', async () => {
      // Arrange: Create supplier
      const createResponse = await request(app)
        .post('/api/suppliers')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          business_name: 'Test Supplier',
          description: 'Test'
        })
        .expect(201);

      const supplierId = createResponse.body.supplier.id;

      // Act: Deactivate supplier
      const updateResponse = await request(app)
        .put(`/api/suppliers/${supplierId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          is_active: false
        })
        .expect(200);

      // Assert: Should be inactive
      expect(updateResponse.body.supplier.is_active).toBe(false);
    });
  });
});
