/**
 * Test: Superadmin Login
 * 
 * This test verifies that a superadmin can successfully:
 * 1. Be created in the database
 * 2. Login with correct credentials
 * 3. Receive a valid JWT token
 * 4. Access their profile with the token
 */

const request = require('supertest');
const { createTestServer, knex, cleanDatabase, createSuperAdmin } = require('../helpers/testSetup');

describe('Superadmin Login', () => {
  let server;
  let app;

  // Setup: Create server before all tests
  beforeAll(async () => {
    app = createTestServer();
    server = app.listen(0); // Random port
  });

  // Cleanup: Close server after all tests
  afterAll(async () => {
    await server.close();
  });

  describe('POST /api/auth/login', () => {
    test('should successfully login superadmin with correct credentials', async () => {
      // Arrange: Create a superadmin user
      const admin = await createSuperAdmin();
      expect(admin).toBeDefined();
      expect(admin.email).toBe('admin@test.com');
      expect(admin.role).toBe('superadmin');

      // Act: Attempt to login
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'admin@test.com',
          password: 'admin123'
        })
        .expect('Content-Type', /json/)
        .expect(200);

      // Assert: Check response structure
      expect(response.body).toHaveProperty('token');
      expect(response.body).toHaveProperty('user');
      
      // Assert: Check user data
      expect(response.body.user.email).toBe('admin@test.com');
      expect(response.body.user.role).toBe('superadmin');
      expect(response.body.user.first_name).toBe('Super');
      expect(response.body.user.last_name).toBe('Admin');
      
      // Assert: Check token is a valid JWT format (3 parts separated by dots)
      expect(response.body.token).toMatch(/^[A-Za-z0-9-_]+\.[A-Za-z0-9-_]+\.[A-Za-z0-9-_]+$/);
      
      // Assert: Password should not be in response
      expect(response.body.user).not.toHaveProperty('password');
      expect(response.body.user).not.toHaveProperty('password_hash');
    });

    test('should fail login with incorrect password', async () => {
      // Arrange: Create a superadmin user
      await createSuperAdmin();

      // Act: Attempt to login with wrong password
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'admin@test.com',
          password: 'wrongpassword'
        })
        .expect('Content-Type', /json/)
        .expect(401);

      // Assert: Should return error
      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toMatch(/invalid|credentials/i);
    });

    test('should fail login with non-existent email', async () => {
      // Act: Attempt to login with non-existent email
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'nonexistent@test.com',
          password: 'admin123'
        })
        .expect('Content-Type', /json/)
        .expect(401);

      // Assert: Should return error
      expect(response.body).toHaveProperty('error');
    });

    test('should fail login with missing credentials', async () => {
      // Act: Attempt to login without password
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'admin@test.com'
        })
        .expect('Content-Type', /json/)
        .expect(400);

      // Assert: Should return validation error
      expect(response.body).toHaveProperty('error');
    });

    test('should be able to access protected routes with token', async () => {
      // Arrange: Create admin and login
      await createSuperAdmin();
      
      const loginResponse = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'admin@test.com',
          password: 'admin123'
        })
        .expect(200);

      const token = loginResponse.body.token;

      // Act: Access protected profile endpoint
      const profileResponse = await request(app)
        .get('/api/auth/profile')
        .set('Authorization', `Bearer ${token}`)
        .expect('Content-Type', /json/)
        .expect(200);

      // Assert: Should return user profile
      expect(profileResponse.body).toHaveProperty('user');
      expect(profileResponse.body.user.email).toBe('admin@test.com');
      expect(profileResponse.body.user.role).toBe('superadmin');
    });

    test('should fail to access protected routes without token', async () => {
      // Act: Attempt to access protected endpoint without token
      const response = await request(app)
        .get('/api/auth/profile')
        .expect('Content-Type', /json/)
        .expect(401);

      // Assert: Should return unauthorized error
      expect(response.body).toHaveProperty('error');
    });

    test('should fail to access protected routes with invalid token', async () => {
      // Act: Attempt to access protected endpoint with invalid token
      const response = await request(app)
        .get('/api/auth/profile')
        .set('Authorization', 'Bearer invalid-token-here')
        .expect('Content-Type', /json/)
        .expect(401);

      // Assert: Should return unauthorized error
      expect(response.body).toHaveProperty('error');
    });
  });

  describe('Superadmin Role Verification', () => {
    test('should verify superadmin has admin role', async () => {
      // Arrange: Create and login
      await createSuperAdmin();
      
      const loginResponse = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'admin@test.com',
          password: 'admin123'
        })
        .expect(200);

      // Assert: Verify role
      expect(loginResponse.body.user.role).toBe('superadmin');
      expect(loginResponse.body.user.is_active).toBe(true);
      expect(loginResponse.body.user.email_verified).toBe(true);
    });
  });
});
