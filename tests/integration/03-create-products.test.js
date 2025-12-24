/**
 * Test: Create Products
 * 
 * This test verifies that:
 * 1. Suppliers can create products
 * 2. Products have proper validation
 * 3. Products are associated with categories
 * 4. Stock management works correctly
 * 5. Products can be retrieved and filtered
 */

const request = require('supertest');
const { createTestServer, knex, cleanDatabase, createSuperAdmin, createCategory } = require('../helpers/testSetup');

describe('Create Products', () => {
  let server;
  let app;
  let adminToken;
  let supplierId;
  let categoryId;

  beforeAll(async () => {
    app = createTestServer();
    server = app.listen(0);
    await cleanDatabase();
    
    // Create superadmin and get token
    await createSuperAdmin();
    const loginResponse = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'admin@test.com',
        password: 'admin123'
      });
    
    adminToken = loginResponse.body.token;

    // Create a test supplier
    const supplierResponse = await request(app)
      .post('/api/suppliers')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        business_name: 'Test Grocery Store',
        description: 'Test store for products'
      });
    
    supplierId = supplierResponse.body.supplier.id;

    // Create a test category
    const category = await createCategory('Fruits & Vegetables');
    categoryId = category.id;
  });

  afterAll(async () => {
    await cleanDatabase();
    await server.close();
    await knex.destroy();
  });

  beforeEach(async () => {
    // Clean only products
    await knex('products').del();
  });

  describe('POST /api/supplier/products', () => {
    test('should successfully create a product with all fields', async () => {
      // Arrange: Prepare product data
      const productData = {
        name: 'Organic Apples',
        description: 'Fresh organic red apples from local farms',
        price: 4.99,
        category_id: categoryId,
        unit: 'kg',
        stock_quantity: 100,
        image_url: 'https://example.com/apples.jpg'
      };

      // Act: Create product
      const response = await request(app)
        .post('/api/supplier/products')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(productData)
        .expect('Content-Type', /json/)
        .expect(201);

      // Assert: Check response structure
      expect(response.body).toHaveProperty('product');
      expect(response.body.product).toHaveProperty('id');
      
      // Assert: Check product data
      expect(response.body.product.name).toBe('Organic Apples');
      expect(response.body.product.description).toBe('Fresh organic red apples from local farms');
      expect(parseFloat(response.body.product.price)).toBe(4.99);
      expect(response.body.product.unit).toBe('kg');
      expect(response.body.product.stock_quantity).toBe(100);
      expect(response.body.product.is_active).toBe(true);

      // Assert: Verify in database
      const dbProduct = await knex('products')
        .where({ id: response.body.product.id })
        .first();
      
      expect(dbProduct).toBeDefined();
      expect(dbProduct.name).toBe('Organic Apples');
      expect(dbProduct.supplier_id).toBe(supplierId);
    });

    test('should create product with minimum required fields', async () => {
      // Arrange: Minimal product data
      const productData = {
        name: 'Bananas',
        price: 3.49
      };

      // Act: Create product
      const response = await request(app)
        .post('/api/supplier/products')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(productData)
        .expect('Content-Type', /json/)
        .expect(201);

      // Assert: Should create successfully
      expect(response.body.product.name).toBe('Bananas');
      expect(parseFloat(response.body.product.price)).toBe(3.49);
    });

    test('should create multiple products for same supplier', async () => {
      // Arrange: Multiple products
      const products = [
        { name: 'Tomatoes', price: 5.99, unit: 'kg', stock_quantity: 80 },
        { name: 'Lettuce', price: 2.99, unit: 'head', stock_quantity: 50 },
        { name: 'Carrots', price: 3.99, unit: 'kg', stock_quantity: 120 },
        { name: 'Potatoes', price: 2.49, unit: 'kg', stock_quantity: 200 }
      ];

      // Act: Create all products
      const createdProducts = [];
      for (const productData of products) {
        const response = await request(app)
          .post('/api/supplier/products')
          .set('Authorization', `Bearer ${adminToken}`)
          .send(productData)
          .expect(201);
        
        createdProducts.push(response.body.product);
      }

      // Assert: All products created
      expect(createdProducts).toHaveLength(4);
      expect(createdProducts[0].name).toBe('Tomatoes');
      expect(createdProducts[3].name).toBe('Potatoes');

      // Assert: Verify in database
      const dbProducts = await knex('products')
        .where({ supplier_id: supplierId })
        .select('*');
      
      expect(dbProducts).toHaveLength(4);
    });

    test('should fail to create product without authentication', async () => {
      // Arrange: Product data
      const productData = {
        name: 'Test Product',
        price: 9.99
      };

      // Act: Attempt to create without token
      const response = await request(app)
        .post('/api/supplier/products')
        .send(productData)
        .expect('Content-Type', /json/)
        .expect(401);

      // Assert: Should return unauthorized error
      expect(response.body).toHaveProperty('error');
    });

    test('should fail to create product with missing required fields', async () => {
      // Arrange: Incomplete product data (missing name)
      const productData = {
        price: 9.99
      };

      // Act: Attempt to create with missing fields
      const response = await request(app)
        .post('/api/supplier/products')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(productData)
        .expect('Content-Type', /json/)
        .expect(400);

      // Assert: Should return validation error
      expect(response.body).toHaveProperty('error');
    });

    test('should fail to create product with invalid price', async () => {
      // Arrange: Product with negative price
      const productData = {
        name: 'Invalid Product',
        price: -5.99
      };

      // Act: Attempt to create with invalid price
      const response = await request(app)
        .post('/api/supplier/products')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(productData)
        .expect('Content-Type', /json/)
        .expect(400);

      // Assert: Should return validation error
      expect(response.body).toHaveProperty('error');
    });

    test('should fail to create product with invalid stock quantity', async () => {
      // Arrange: Product with negative stock
      const productData = {
        name: 'Invalid Product',
        price: 5.99,
        stock_quantity: -10
      };

      // Act: Attempt to create with invalid stock
      const response = await request(app)
        .post('/api/supplier/products')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(productData)
        .expect('Content-Type', /json/)
        .expect(400);

      // Assert: Should return validation error
      expect(response.body).toHaveProperty('error');
    });
  });

  describe('GET /api/products', () => {
    beforeEach(async () => {
      // Create test products
      const products = [
        { name: 'Apples', price: 4.99, category_id: categoryId, stock_quantity: 100 },
        { name: 'Bananas', price: 3.49, category_id: categoryId, stock_quantity: 150 },
        { name: 'Oranges', price: 5.99, category_id: categoryId, stock_quantity: 80 }
      ];

      for (const product of products) {
        await request(app)
          .post('/api/supplier/products')
          .set('Authorization', `Bearer ${adminToken}`)
          .send(product);
      }
    });

    test('should retrieve all products', async () => {
      // Act: Get all products
      const response = await request(app)
        .get('/api/products')
        .expect('Content-Type', /json/)
        .expect(200);

      // Assert: Should return array of products
      expect(response.body).toHaveProperty('products');
      expect(Array.isArray(response.body.products)).toBe(true);
      expect(response.body.products.length).toBeGreaterThanOrEqual(3);
    });

    test('should retrieve products filtered by supplier', async () => {
      // Act: Get products for specific supplier
      const response = await request(app)
        .get(`/api/products?supplier_id=${supplierId}`)
        .expect('Content-Type', /json/)
        .expect(200);

      // Assert: All products should belong to supplier
      expect(response.body.products).toBeDefined();
      response.body.products.forEach(product => {
        expect(product.supplier_id).toBe(supplierId);
      });
    });

    test('should retrieve products filtered by category', async () => {
      // Act: Get products for specific category
      const response = await request(app)
        .get(`/api/products?category_id=${categoryId}`)
        .expect('Content-Type', /json/)
        .expect(200);

      // Assert: All products should belong to category
      expect(response.body.products).toBeDefined();
      response.body.products.forEach(product => {
        expect(product.category_id).toBe(categoryId);
      });
    });

    test('should retrieve single product by ID', async () => {
      // Arrange: Create a product
      const createResponse = await request(app)
        .post('/api/supplier/products')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Test Product',
          price: 9.99
        })
        .expect(201);

      const productId = createResponse.body.product.id;

      // Act: Get product by ID
      const response = await request(app)
        .get(`/api/products/${productId}`)
        .expect('Content-Type', /json/)
        .expect(200);

      // Assert: Should return product details
      expect(response.body).toHaveProperty('product');
      expect(response.body.product.id).toBe(productId);
      expect(response.body.product.name).toBe('Test Product');
    });

    test('should search products by name', async () => {
      // Act: Search for products
      const response = await request(app)
        .get('/api/products/search?q=apple')
        .expect('Content-Type', /json/)
        .expect(200);

      // Assert: Should return matching products
      expect(response.body).toHaveProperty('products');
      expect(response.body.products.length).toBeGreaterThan(0);
      expect(response.body.products[0].name.toLowerCase()).toContain('apple');
    });
  });

  describe('PUT /api/supplier/products/:id', () => {
    test('should update product information', async () => {
      // Arrange: Create a product
      const createResponse = await request(app)
        .post('/api/supplier/products')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Original Name',
          price: 9.99,
          stock_quantity: 50
        })
        .expect(201);

      const productId = createResponse.body.product.id;

      // Act: Update product
      const updateResponse = await request(app)
        .put(`/api/supplier/products/${productId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Updated Name',
          price: 12.99,
          stock_quantity: 75
        })
        .expect('Content-Type', /json/)
        .expect(200);

      // Assert: Should return updated product
      expect(updateResponse.body.product.name).toBe('Updated Name');
      expect(parseFloat(updateResponse.body.product.price)).toBe(12.99);
      expect(updateResponse.body.product.stock_quantity).toBe(75);
    });

    test('should update only stock quantity', async () => {
      // Arrange: Create a product
      const createResponse = await request(app)
        .post('/api/supplier/products')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Test Product',
          price: 9.99,
          stock_quantity: 100
        })
        .expect(201);

      const productId = createResponse.body.product.id;

      // Act: Update only stock
      const updateResponse = await request(app)
        .put(`/api/supplier/products/${productId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          stock_quantity: 50
        })
        .expect(200);

      // Assert: Stock updated, other fields unchanged
      expect(updateResponse.body.product.stock_quantity).toBe(50);
      expect(updateResponse.body.product.name).toBe('Test Product');
    });
  });

  describe('DELETE /api/supplier/products/:id', () => {
    test('should delete a product', async () => {
      // Arrange: Create a product
      const createResponse = await request(app)
        .post('/api/supplier/products')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Product to Delete',
          price: 9.99
        })
        .expect(201);

      const productId = createResponse.body.product.id;

      // Act: Delete product
      await request(app)
        .delete(`/api/supplier/products/${productId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      // Assert: Product should not exist
      const dbProduct = await knex('products')
        .where({ id: productId })
        .first();
      
      expect(dbProduct).toBeUndefined();
    });
  });

  describe('Product Stock Management', () => {
    test('should track stock quantity correctly', async () => {
      // Arrange: Create product with stock
      const response = await request(app)
        .post('/api/supplier/products')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Stock Test Product',
          price: 9.99,
          stock_quantity: 100
        })
        .expect(201);

      // Assert: Stock should be tracked
      expect(response.body.product.stock_quantity).toBe(100);
    });

    test('should allow products without stock tracking', async () => {
      // Arrange: Create product without stock quantity
      const response = await request(app)
        .post('/api/supplier/products')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'No Stock Product',
          price: 9.99
        })
        .expect(201);

      // Assert: Stock should be null or undefined
      expect(response.body.product.stock_quantity).toBeNull();
    });
  });

  describe('Product Categories', () => {
    test('should associate product with category', async () => {
      // Act: Create product with category
      const response = await request(app)
        .post('/api/supplier/products')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Categorized Product',
          price: 9.99,
          category_id: categoryId
        })
        .expect(201);

      // Assert: Category should be associated
      expect(response.body.product.category_id).toBe(categoryId);
    });
  });
});
