const { getTestServer, getTestDb, cleanDatabase, createTestUser, createTestSupplier } = require('../helpers/testHelpers');

describe('Driver Services', () => {
  let server, db, customerUser, driverUser, supplierUser, supplier, authToken, driverToken, supplierToken;

  beforeAll(async () => {
    server = await getTestServer();
    db = getTestDb();
  });

  afterAll(async () => {
    if (server?.close) {
      await new Promise(resolve => server.close(resolve));
    }
  });

  beforeEach(async () => {
    await cleanDatabase();
    
    // Create test users
    customerUser = await createTestUser({ 
      email: 'customer@test.com',
      role: 'customer'
    });
    authToken = customerUser.token;

    driverUser = await createTestUser({ 
      email: 'driver@test.com',
      role: 'customer'
    });
    driverToken = driverUser.token;

    supplierUser = await createTestUser({ 
      email: 'supplier@test.com',
      role: 'supplier_admin'
    });
    supplierToken = supplierUser.token;

    // Create supplier
    const supplierData = await createTestSupplier({ 
      user_id: supplierUser.id,
      business_name: 'Test Restaurant'
    });
    supplier = supplierData.supplier;
  });

  describe('Driver Registration & Profile', () => {
    describe('POST /api/drivers/register', () => {
      it('should register as driver with valid data', async () => {
        const response = await server.inject({
          method: 'POST',
          url: '/api/drivers/register',
          headers: {
            authorization: `Bearer ${driverToken}`
          },
          payload: {
            license_number: 'DL123456',
            license_expiry: '2026-12-31',
            vehicle_type: 'sedan',
            vehicle_make: 'Toyota',
            vehicle_model: 'Camry',
            vehicle_color: 'Silver',
            vehicle_plate: 'ABC123'
          }
        });

        expect(response.statusCode).toBe(201);
        const driver = JSON.parse(response.payload);
        expect(driver.user_id).toBe(driverUser.id);
        expect(driver.license_number).toBe('DL123456');
        expect(driver.vehicle_type).toBe('sedan');
        expect(driver.status).toBe('pending');
        expect(driver.is_available).toBe(false);
        expect(driver.rating).toBe(5.0);
        expect(driver.total_deliveries).toBe(0);
      });

      it('should fail without license number', async () => {
        const response = await server.inject({
          method: 'POST',
          url: '/api/drivers/register',
          headers: {
            authorization: `Bearer ${driverToken}`
          },
          payload: {
            vehicle_type: 'sedan'
          }
        });

        expect(response.statusCode).toBe(400);
        expect(JSON.parse(response.payload).error).toContain('license_number');
      });

      it('should fail without vehicle type', async () => {
        const response = await server.inject({
          method: 'POST',
          url: '/api/drivers/register',
          headers: {
            authorization: `Bearer ${driverToken}`
          },
          payload: {
            license_number: 'DL123456'
          }
        });

        expect(response.statusCode).toBe(400);
        expect(JSON.parse(response.payload).error).toContain('vehicle_type');
      });

      it('should prevent duplicate registration', async () => {
        await server.inject({
          method: 'POST',
          url: '/api/drivers/register',
          headers: {
            authorization: `Bearer ${driverToken}`
          },
          payload: {
            license_number: 'DL123456',
            vehicle_type: 'sedan'
          }
        });

        const response = await server.inject({
          method: 'POST',
          url: '/api/drivers/register',
          headers: {
            authorization: `Bearer ${driverToken}`
          },
          payload: {
            license_number: 'DL789012',
            vehicle_type: 'suv'
          }
        });

        expect(response.statusCode).toBe(409);
        expect(JSON.parse(response.payload).error).toContain('Already registered');
      });

      it('should require authentication', async () => {
        const response = await server.inject({
          method: 'POST',
          url: '/api/drivers/register',
          payload: {
            license_number: 'DL123456',
            vehicle_type: 'sedan'
          }
        });

        expect(response.statusCode).toBe(401);
      });
    });

    describe('GET /api/drivers/me', () => {
      it('should get driver profile', async () => {
        await server.inject({
          method: 'POST',
          url: '/api/drivers/register',
          headers: {
            authorization: `Bearer ${driverToken}`
          },
          payload: {
            license_number: 'DL123456',
            vehicle_type: 'sedan',
            vehicle_make: 'Toyota',
            vehicle_model: 'Camry'
          }
        });

        const response = await server.inject({
          method: 'GET',
          url: '/api/drivers/me',
          headers: {
            authorization: `Bearer ${driverToken}`
          }
        });

        expect(response.statusCode).toBe(200);
        const driver = JSON.parse(response.payload);
        expect(driver.user_id).toBe(driverUser.id);
        expect(driver.first_name).toBe(driverUser.first_name);
        expect(driver.email).toBe(driverUser.email);
      });

      it('should return 404 if not registered', async () => {
        const response = await server.inject({
          method: 'GET',
          url: '/api/drivers/me',
          headers: {
            authorization: `Bearer ${driverToken}`
          }
        });

        expect(response.statusCode).toBe(404);
      });
    });

    describe('PUT /api/drivers/availability', () => {
      it('should update availability status', async () => {
        await server.inject({
          method: 'POST',
          url: '/api/drivers/register',
          headers: {
            authorization: `Bearer ${driverToken}`
          },
          payload: {
            license_number: 'DL123456',
            vehicle_type: 'sedan'
          }
        });

        const response = await server.inject({
          method: 'PUT',
          url: '/api/drivers/availability',
          headers: {
            authorization: `Bearer ${driverToken}`
          },
          payload: {
            is_available: true
          }
        });

        expect(response.statusCode).toBe(200);
        const result = JSON.parse(response.payload);
        expect(result.is_available).toBe(true);

        const driver = await db('drivers').where({ user_id: driverUser.id }).first();
        expect(driver.is_available).toBe(true);
      });
    });
  });

  describe('Driver Service Offerings', () => {
    let driver;

    beforeEach(async () => {
      const response = await server.inject({
        method: 'POST',
        url: '/api/drivers/register',
        headers: {
          authorization: `Bearer ${driverToken}`
        },
        payload: {
          license_number: 'DL123456',
          vehicle_type: 'sedan'
        }
      });
      driver = JSON.parse(response.payload);
    });

    describe('POST /api/drivers/services', () => {
      it('should add service offering', async () => {
        const response = await server.inject({
          method: 'POST',
          url: '/api/drivers/services',
          headers: {
            authorization: `Bearer ${driverToken}`
          },
          payload: {
            service_type: 'ride_sharing',
            service_name: 'City Rides',
            description: 'Comfortable rides around the city',
            base_rate: 5.00,
            rate_per_km: 1.50,
            per_minute_rate: 0.25,
            minimum_fare: 10.00,
            max_distance_km: 50,
            is_active: true
          }
        });

        expect(response.statusCode).toBe(201);
        const service = JSON.parse(response.payload);
        expect(service.driver_id).toBe(driver.id);
        expect(service.service_type).toBe('ride_sharing');
        expect(parseFloat(service.base_rate)).toBe(5.00);
        expect(parseFloat(service.rate_per_km)).toBe(1.50);
      });

      it('should fail without required fields', async () => {
        const response = await server.inject({
          method: 'POST',
          url: '/api/drivers/services',
          headers: {
            authorization: `Bearer ${driverToken}`
          },
          payload: {
            service_name: 'City Rides'
          }
        });

        expect(response.statusCode).toBe(400);
      });

      it('should create multiple service types for same driver', async () => {
        await server.inject({
          method: 'POST',
          url: '/api/drivers/services',
          headers: {
            authorization: `Bearer ${driverToken}`
          },
          payload: {
            service_type: 'ride_sharing',
            base_rate: 5.00,
            rate_per_km: 1.50
          }
        });

        const response = await server.inject({
          method: 'POST',
          url: '/api/drivers/services',
          headers: {
            authorization: `Bearer ${driverToken}`
          },
          payload: {
            service_type: 'package_delivery',
            base_rate: 8.00,
            rate_per_km: 2.00
          }
        });

        expect(response.statusCode).toBe(201);

        const services = await db('driver_services').where({ driver_id: driver.id });
        expect(services).toHaveLength(2);
      });
    });

    describe('GET /api/drivers/services', () => {
      it('should get driver service offerings', async () => {
        await server.inject({
          method: 'POST',
          url: '/api/drivers/services',
          headers: {
            authorization: `Bearer ${driverToken}`
          },
          payload: {
            service_type: 'ride_sharing',
            base_rate: 5.00,
            rate_per_km: 1.50
          }
        });

        await server.inject({
          method: 'POST',
          url: '/api/drivers/services',
          headers: {
            authorization: `Bearer ${driverToken}`
          },
          payload: {
            service_type: 'package_delivery',
            base_rate: 8.00,
            rate_per_km: 2.00
          }
        });

        const response = await server.inject({
          method: 'GET',
          url: '/api/drivers/services',
          headers: {
            authorization: `Bearer ${driverToken}`
          }
        });

        expect(response.statusCode).toBe(200);
        const services = JSON.parse(response.payload);
        expect(services).toHaveLength(2);
        expect(services[0].service_type).toBe('ride_sharing');
        expect(services[1].service_type).toBe('package_delivery');
      });

      it('should return empty array if no services', async () => {
        const response = await server.inject({
          method: 'GET',
          url: '/api/drivers/services',
          headers: {
            authorization: `Bearer ${driverToken}`
          }
        });

        expect(response.statusCode).toBe(200);
        const services = JSON.parse(response.payload);
        expect(services).toHaveLength(0);
      });
    });

    describe('PUT /api/drivers/services/:id', () => {
      it('should update service offering', async () => {
        const createResponse = await server.inject({
          method: 'POST',
          url: '/api/drivers/services',
          headers: {
            authorization: `Bearer ${driverToken}`
          },
          payload: {
            service_type: 'ride_sharing',
            base_rate: 5.00,
            rate_per_km: 1.50
          }
        });
        const service = JSON.parse(createResponse.payload);

        const response = await server.inject({
          method: 'PUT',
          url: `/api/drivers/services/${service.id}`,
          headers: {
            authorization: `Bearer ${driverToken}`
          },
          payload: {
            base_rate: 6.00,
            rate_per_km: 2.00,
            is_active: false
          }
        });

        expect(response.statusCode).toBe(200);
        const updated = JSON.parse(response.payload);
        expect(parseFloat(updated.base_rate)).toBe(6.00);
        expect(parseFloat(updated.rate_per_km)).toBe(2.00);
        expect(updated.is_active).toBe(false);
      });

      it('should not allow updating other driver services', async () => {
        const otherDriver = await createTestUser({ email: 'other@test.com' });
        await server.inject({
          method: 'POST',
          url: '/api/drivers/register',
          headers: { authorization: `Bearer ${otherDriver.token}` },
          payload: { license_number: 'DL999', vehicle_type: 'suv' }
        });

        const createResponse = await server.inject({
          method: 'POST',
          url: '/api/drivers/services',
          headers: { authorization: `Bearer ${otherDriver.token}` },
          payload: {
            service_type: 'ride_sharing',
            base_rate: 5.00,
            rate_per_km: 1.50
          }
        });
        const service = JSON.parse(createResponse.payload);

        const response = await server.inject({
          method: 'PUT',
          url: `/api/drivers/services/${service.id}`,
          headers: {
            authorization: `Bearer ${driverToken}`
          },
          payload: {
            base_rate: 10.00
          }
        });

        expect(response.statusCode).toBe(403);
      });
    });

    describe('DELETE /api/drivers/services/:id', () => {
      it('should delete service offering', async () => {
        const createResponse = await server.inject({
          method: 'POST',
          url: '/api/drivers/services',
          headers: {
            authorization: `Bearer ${driverToken}`
          },
          payload: {
            service_type: 'ride_sharing',
            base_rate: 5.00,
            rate_per_km: 1.50
          }
        });
        const service = JSON.parse(createResponse.payload);

        const response = await server.inject({
          method: 'DELETE',
          url: `/api/drivers/services/${service.id}`,
          headers: {
            authorization: `Bearer ${driverToken}`
          }
        });

        expect(response.statusCode).toBe(200);

        const deleted = await db('driver_services').where({ id: service.id }).first();
        expect(deleted).toBeUndefined();
      });
    });
  });

  describe('Driving Requests', () => {
    let driver;

    beforeEach(async () => {
      const driverResponse = await server.inject({
        method: 'POST',
        url: '/api/drivers/register',
        headers: { authorization: `Bearer ${driverToken}` },
        payload: {
          license_number: 'DL123456',
          vehicle_type: 'sedan'
        }
      });
      driver = JSON.parse(driverResponse.payload);

      // Add service offering
      await server.inject({
        method: 'POST',
        url: '/api/drivers/services',
        headers: { authorization: `Bearer ${driverToken}` },
        payload: {
          service_type: 'ride_sharing',
          base_rate: 5.00,
          rate_per_km: 1.50
        }
      });

      // Set driver as available
      await server.inject({
        method: 'PUT',
        url: '/api/drivers/availability',
        headers: { authorization: `Bearer ${driverToken}` },
        payload: { is_available: true }
      });
    });

    describe('POST /api/driving-requests', () => {
      it('should create driving request with single destination', async () => {
        const response = await server.inject({
          method: 'POST',
          url: '/api/driving-requests',
          headers: {
            authorization: `Bearer ${authToken}`
          },
          payload: {
            service_type: 'ride_sharing',
            pickup_address: '123 Main St, Sydney NSW 2000',
            destination_address: '456 George St, Sydney NSW 2000',
            pickup_time: new Date(Date.now() + 3600000).toISOString(),
            passenger_count: 2,
            max_budget: 50.00,
            special_instructions: 'Please call when you arrive'
          }
        });

        expect(response.statusCode).toBe(201);
        const request = JSON.parse(response.payload);
        expect(request.customer_user_id).toBe(customerUser.id);
        expect(request.service_type).toBe('ride_sharing');
        expect(request.pickup_address).toBe('123 Main St, Sydney NSW 2000');
        expect(request.destination_address).toBe('456 George St, Sydney NSW 2000');
        expect(request.status).toBe('pending');
        expect(request.request_number).toBeTruthy();
      });

      it('should create request with multiple stops', async () => {
        const response = await server.inject({
          method: 'POST',
          url: '/api/driving-requests',
          headers: {
            authorization: `Bearer ${authToken}`
          },
          payload: {
            service_type: 'package_delivery',
            pickup_addresses: [
              '123 Main St, Sydney NSW 2000',
              '789 Park Ave, Sydney NSW 2000'
            ],
            destination_addresses: [
              '456 George St, Sydney NSW 2000',
              '321 Market St, Sydney NSW 2000'
            ],
            pickup_time: new Date(Date.now() + 3600000).toISOString(),
            max_budget: 100.00
          }
        });

        expect(response.statusCode).toBe(201);
        const request = JSON.parse(response.payload);
        expect(request.service_type).toBe('package_delivery');
        const pickups = typeof request.pickup_addresses === 'string' 
          ? JSON.parse(request.pickup_addresses) 
          : request.pickup_addresses;
        expect(pickups).toHaveLength(2);
      });

      it('should create request with special instructions as JSON', async () => {
        const response = await server.inject({
          method: 'POST',
          url: '/api/driving-requests',
          headers: {
            authorization: `Bearer ${authToken}`
          },
          payload: {
            service_type: 'grocery_delivery',
            pickup_address: 'Woolworths, 123 Main St',
            destination_address: '456 Home St',
            pickup_time: new Date(Date.now() + 3600000).toISOString(),
            special_instructions: {
              bag_count: 5,
              approx_weight_kg: 15,
              notes: 'Please handle with care',
              max_budget: 30.00
            }
          }
        });

        expect(response.statusCode).toBe(201);
        const request = JSON.parse(response.payload);
        const instructions = typeof request.special_instructions === 'string'
          ? JSON.parse(request.special_instructions)
          : request.special_instructions;
        expect(instructions.bag_count).toBe(5);
        expect(instructions.approx_weight_kg).toBe(15);
      });

      it('should fail without required fields', async () => {
        const response = await server.inject({
          method: 'POST',
          url: '/api/driving-requests',
          headers: {
            authorization: `Bearer ${authToken}`
          },
          payload: {
            service_type: 'ride_sharing'
          }
        });

        expect(response.statusCode).toBe(400);
      });

      it('should require authentication', async () => {
        const response = await server.inject({
          method: 'POST',
          url: '/api/driving-requests',
          payload: {
            service_type: 'ride_sharing',
            pickup_address: '123 Main St',
            destination_address: '456 George St',
            pickup_time: new Date().toISOString()
          }
        });

        expect(response.statusCode).toBe(401);
      });
    });

    describe('GET /api/driving-requests', () => {
      let request1, request2;

      beforeEach(async () => {
        const response1 = await server.inject({
          method: 'POST',
          url: '/api/driving-requests',
          headers: { authorization: `Bearer ${authToken}` },
          payload: {
            service_type: 'ride_sharing',
            pickup_address: '123 Main St',
            destination_address: '456 George St',
            pickup_time: new Date(Date.now() + 3600000).toISOString()
          }
        });
        request1 = JSON.parse(response1.payload);

        const response2 = await server.inject({
          method: 'POST',
          url: '/api/driving-requests',
          headers: { authorization: `Bearer ${authToken}` },
          payload: {
            service_type: 'package_delivery',
            pickup_address: '789 Park Ave',
            destination_address: '321 Market St',
            pickup_time: new Date(Date.now() + 7200000).toISOString()
          }
        });
        request2 = JSON.parse(response2.payload);
      });

      it('should list customer requests', async () => {
        const response = await server.inject({
          method: 'GET',
          url: '/api/driving-requests',
          headers: {
            authorization: `Bearer ${authToken}`
          }
        });

        expect(response.statusCode).toBe(200);
        const requests = JSON.parse(response.payload);
        expect(requests).toHaveLength(2);
        expect(requests[0].customer_user_id).toBe(customerUser.id);
      });

      it('should list available requests for driver (matching service type)', async () => {
        const response = await server.inject({
          method: 'GET',
          url: '/api/driving-requests',
          headers: {
            authorization: `Bearer ${driverToken}`
          }
        });

        expect(response.statusCode).toBe(200);
        const requests = JSON.parse(response.payload);
        // Driver has ride_sharing service, should see ride_sharing request
        const rideRequests = requests.filter(r => r.service_type === 'ride_sharing');
        expect(rideRequests.length).toBeGreaterThan(0);
      });

      it('should filter by status', async () => {
        const response = await server.inject({
          method: 'GET',
          url: '/api/driving-requests?status=pending',
          headers: {
            authorization: `Bearer ${authToken}`
          }
        });

        expect(response.statusCode).toBe(200);
        const requests = JSON.parse(response.payload);
        requests.forEach(req => {
          expect(req.status).toBe('pending');
        });
      });
    });

    describe('GET /api/driving-requests/:id', () => {
      let request;

      beforeEach(async () => {
        const response = await server.inject({
          method: 'POST',
          url: '/api/driving-requests',
          headers: { authorization: `Bearer ${authToken}` },
          payload: {
            service_type: 'ride_sharing',
            pickup_address: '123 Main St',
            destination_address: '456 George St',
            pickup_time: new Date(Date.now() + 3600000).toISOString()
          }
        });
        request = JSON.parse(response.payload);
      });

      it('should get request details', async () => {
        const response = await server.inject({
          method: 'GET',
          url: `/api/driving-requests/${request.id}`,
          headers: {
            authorization: `Bearer ${authToken}`
          }
        });

        expect(response.statusCode).toBe(200);
        const details = JSON.parse(response.payload);
        expect(details.id).toBe(request.id);
        expect(details.service_type).toBe('ride_sharing');
      });

      it('should return 404 for non-existent request', async () => {
        const response = await server.inject({
          method: 'GET',
          url: '/api/driving-requests/99999',
          headers: {
            authorization: `Bearer ${authToken}`
          }
        });

        expect(response.statusCode).toBe(404);
      });
    });

    describe('GET /api/driving-requests/:id/route', () => {
      let request;

      beforeEach(async () => {
        const response = await server.inject({
          method: 'POST',
          url: '/api/driving-requests',
          headers: { authorization: `Bearer ${authToken}` },
          payload: {
            service_type: 'ride_sharing',
            pickup_address: 'Sydney Opera House, Sydney NSW',
            destination_address: 'Bondi Beach, Sydney NSW',
            pickup_time: new Date(Date.now() + 3600000).toISOString()
          }
        });
        request = JSON.parse(response.payload);
      });

      it('should get route preview', async () => {
        const response = await server.inject({
          method: 'GET',
          url: `/api/driving-requests/${request.id}/route`,
          headers: {
            authorization: `Bearer ${authToken}`
          }
        });

        expect(response.statusCode).toBe(200);
        const route = JSON.parse(response.payload);
        expect(route.total_distance_km).toBeGreaterThan(0);
        expect(route.estimated_duration_minutes).toBeGreaterThan(0);
        expect(route.route_data).toBeTruthy();
      });
    });

    describe('POST /api/driver-responses', () => {
      let request;

      beforeEach(async () => {
        const response = await server.inject({
          method: 'POST',
          url: '/api/driving-requests',
          headers: { authorization: `Bearer ${authToken}` },
          payload: {
            service_type: 'ride_sharing',
            pickup_address: '123 Main St',
            destination_address: '456 George St',
            pickup_time: new Date(Date.now() + 3600000).toISOString()
          }
        });
        request = JSON.parse(response.payload);
      });

      it('should submit driver bid', async () => {
        const response = await server.inject({
          method: 'POST',
          url: '/api/driver-responses',
          headers: {
            authorization: `Bearer ${driverToken}`
          },
          payload: {
            driving_request_id: request.id,
            quoted_fare: 25.00,
            eta_pickup_time: new Date(Date.now() + 1800000).toISOString(),
            message: 'I can pick you up in 30 minutes'
          }
        });

        expect(response.statusCode).toBe(201);
        const driverResponse = JSON.parse(response.payload);
        expect(driverResponse.driving_request_id).toBe(request.id);
        expect(driverResponse.driver_id).toBe(driver.id);
        expect(parseFloat(driverResponse.quoted_fare)).toBe(25.00);
        expect(driverResponse.response).toBe('offer');
      });

      it('should fail without quoted fare', async () => {
        const response = await server.inject({
          method: 'POST',
          url: '/api/driver-responses',
          headers: {
            authorization: `Bearer ${driverToken}`
          },
          payload: {
            driving_request_id: request.id
          }
        });

        expect(response.statusCode).toBe(400);
      });

      it('should prevent duplicate responses from same driver', async () => {
        await server.inject({
          method: 'POST',
          url: '/api/driver-responses',
          headers: { authorization: `Bearer ${driverToken}` },
          payload: {
            driving_request_id: request.id,
            quoted_fare: 25.00
          }
        });

        const response = await server.inject({
          method: 'POST',
          url: '/api/driver-responses',
          headers: { authorization: `Bearer ${driverToken}` },
          payload: {
            driving_request_id: request.id,
            quoted_fare: 30.00
          }
        });

        expect(response.statusCode).toBe(409);
      });

      it('should require driver to be registered', async () => {
        const newUser = await createTestUser({ email: 'notdriver@test.com' });

        const response = await server.inject({
          method: 'POST',
          url: '/api/driver-responses',
          headers: {
            authorization: `Bearer ${newUser.token}`
          },
          payload: {
            driving_request_id: request.id,
            quoted_fare: 25.00
          }
        });

        expect(response.statusCode).toBe(404);
      });
    });

    describe('GET /api/driving-requests/:id/responses', () => {
      let request;

      beforeEach(async () => {
        const response = await server.inject({
          method: 'POST',
          url: '/api/driving-requests',
          headers: { authorization: `Bearer ${authToken}` },
          payload: {
            service_type: 'ride_sharing',
            pickup_address: '123 Main St',
            destination_address: '456 George St',
            pickup_time: new Date(Date.now() + 3600000).toISOString()
          }
        });
        request = JSON.parse(response.payload);

        // Add driver responses
        await server.inject({
          method: 'POST',
          url: '/api/driver-responses',
          headers: { authorization: `Bearer ${driverToken}` },
          payload: {
            driving_request_id: request.id,
            quoted_fare: 25.00
          }
        });
      });

      it('should get driver responses for request', async () => {
        const response = await server.inject({
          method: 'GET',
          url: `/api/driving-requests/${request.id}/responses`,
          headers: {
            authorization: `Bearer ${authToken}`
          }
        });

        expect(response.statusCode).toBe(200);
        const responses = JSON.parse(response.payload);
        expect(responses).toHaveLength(1);
        expect(responses[0].driving_request_id).toBe(request.id);
        expect(parseFloat(responses[0].quoted_fare)).toBe(25.00);
      });

      it('should only allow request owner to view responses', async () => {
        const otherUser = await createTestUser({ email: 'other@test.com' });

        const response = await server.inject({
          method: 'GET',
          url: `/api/driving-requests/${request.id}/responses`,
          headers: {
            authorization: `Bearer ${otherUser.token}`
          }
        });

        expect(response.statusCode).toBe(403);
      });
    });

    describe('POST /api/driving-requests/:id/responses/:responseId/accept', () => {
      let request, driverResponse;

      beforeEach(async () => {
        const requestResponse = await server.inject({
          method: 'POST',
          url: '/api/driving-requests',
          headers: { authorization: `Bearer ${authToken}` },
          payload: {
            service_type: 'ride_sharing',
            pickup_address: '123 Main St',
            destination_address: '456 George St',
            pickup_time: new Date(Date.now() + 3600000).toISOString(),
            max_budget: 50.00
          }
        });
        request = JSON.parse(requestResponse.payload);

        const bidResponse = await server.inject({
          method: 'POST',
          url: '/api/driver-responses',
          headers: { authorization: `Bearer ${driverToken}` },
          payload: {
            driving_request_id: request.id,
            quoted_fare: 25.00
          }
        });
        driverResponse = JSON.parse(bidResponse.payload);
      });

      it('should accept driver bid and assign request', async () => {
        const response = await server.inject({
          method: 'POST',
          url: `/api/driving-requests/${request.id}/responses/${driverResponse.id}/accept`,
          headers: {
            authorization: `Bearer ${authToken}`
          },
          payload: {
            payment_method_id: 'pm_card_visa'
          }
        });

        expect(response.statusCode).toBe(200);
        const result = JSON.parse(response.payload);
        expect(result.status).toBe('assigned');

        const updatedRequest = await db('driving_requests').where({ id: request.id }).first();
        expect(updatedRequest.assigned_driver_id).toBe(driver.id);
        expect(updatedRequest.status).toBe('assigned');
      });

      it('should only allow request owner to accept', async () => {
        const otherUser = await createTestUser({ email: 'other@test.com' });

        const response = await server.inject({
          method: 'POST',
          url: `/api/driving-requests/${request.id}/responses/${driverResponse.id}/accept`,
          headers: {
            authorization: `Bearer ${otherUser.token}`
          },
          payload: {
            payment_method_id: 'pm_card_visa'
          }
        });

        expect(response.statusCode).toBe(403);
      });

      it('should decline other driver responses', async () => {
        const otherDriver = await createTestUser({ email: 'driver2@test.com' });
        await server.inject({
          method: 'POST',
          url: '/api/drivers/register',
          headers: { authorization: `Bearer ${otherDriver.token}` },
          payload: { license_number: 'DL999', vehicle_type: 'suv' }
        });
        await server.inject({
          method: 'POST',
          url: '/api/drivers/services',
          headers: { authorization: `Bearer ${otherDriver.token}` },
          payload: { service_type: 'ride_sharing', base_rate: 5.00, rate_per_km: 1.50 }
        });

        const otherBid = await server.inject({
          method: 'POST',
          url: '/api/driver-responses',
          headers: { authorization: `Bearer ${otherDriver.token}` },
          payload: {
            driving_request_id: request.id,
            quoted_fare: 30.00
          }
        });

        await server.inject({
          method: 'POST',
          url: `/api/driving-requests/${request.id}/responses/${driverResponse.id}/accept`,
          headers: { authorization: `Bearer ${authToken}` },
          payload: { payment_method_id: 'pm_card_visa' }
        });

        const otherResponse = await db('driver_responses')
          .where({ id: JSON.parse(otherBid.payload).id })
          .first();
        expect(otherResponse.response).toBe('decline');
      });
    });

    describe('PUT /api/driving-requests/:id/status', () => {
      let request, driverResponse;

      beforeEach(async () => {
        const requestResponse = await server.inject({
          method: 'POST',
          url: '/api/driving-requests',
          headers: { authorization: `Bearer ${authToken}` },
          payload: {
            service_type: 'ride_sharing',
            pickup_address: '123 Main St',
            destination_address: '456 George St',
            pickup_time: new Date(Date.now() + 3600000).toISOString()
          }
        });
        request = JSON.parse(requestResponse.payload);

        const bidResponse = await server.inject({
          method: 'POST',
          url: '/api/driver-responses',
          headers: { authorization: `Bearer ${driverToken}` },
          payload: {
            driving_request_id: request.id,
            quoted_fare: 25.00
          }
        });
        driverResponse = JSON.parse(bidResponse.payload);

        await server.inject({
          method: 'POST',
          url: `/api/driving-requests/${request.id}/responses/${driverResponse.id}/accept`,
          headers: { authorization: `Bearer ${authToken}` },
          payload: { payment_method_id: 'pm_card_visa' }
        });
      });

      it('should update request status to in_progress', async () => {
        const response = await server.inject({
          method: 'PUT',
          url: `/api/driving-requests/${request.id}/status`,
          headers: {
            authorization: `Bearer ${driverToken}`
          },
          payload: {
            status: 'in_progress'
          }
        });

        expect(response.statusCode).toBe(200);
        const updated = JSON.parse(response.payload);
        expect(updated.status).toBe('in_progress');
      });

      it('should update to pending_approval when driver completes', async () => {
        const response = await server.inject({
          method: 'PUT',
          url: `/api/driving-requests/${request.id}/status`,
          headers: {
            authorization: `Bearer ${driverToken}`
          },
          payload: {
            status: 'pending_approval'
          }
        });

        expect(response.statusCode).toBe(200);
        const updated = JSON.parse(response.payload);
        expect(updated.status).toBe('pending_approval');
      });

      it('should complete request when customer approves', async () => {
        await server.inject({
          method: 'PUT',
          url: `/api/driving-requests/${request.id}/status`,
          headers: { authorization: `Bearer ${driverToken}` },
          payload: { status: 'pending_approval' }
        });

        const response = await server.inject({
          method: 'PUT',
          url: `/api/driving-requests/${request.id}/status`,
          headers: {
            authorization: `Bearer ${authToken}`
          },
          payload: {
            status: 'completed'
          }
        });

        expect(response.statusCode).toBe(200);
        const updated = JSON.parse(response.payload);
        expect(updated.status).toBe('completed');
        expect(updated.completed_at).toBeTruthy();
      });

      it('should only allow assigned driver to update', async () => {
        const otherDriver = await createTestUser({ email: 'other@test.com' });

        const response = await server.inject({
          method: 'PUT',
          url: `/api/driving-requests/${request.id}/status`,
          headers: {
            authorization: `Bearer ${otherDriver.token}`
          },
          payload: {
            status: 'in_progress'
          }
        });

        expect(response.statusCode).toBe(403);
      });
    });
  });

  describe('Driver Search', () => {
    beforeEach(async () => {
      // Create multiple drivers
      const driver1 = await createTestUser({ 
        email: 'john.driver@test.com',
        first_name: 'John',
        last_name: 'Smith'
      });
      await server.inject({
        method: 'POST',
        url: '/api/drivers/register',
        headers: { authorization: `Bearer ${driver1.token}` },
        payload: { license_number: 'DL001', vehicle_type: 'sedan' }
      });
      await server.inject({
        method: 'PUT',
        url: '/api/drivers/availability',
        headers: { authorization: `Bearer ${driver1.token}` },
        payload: { is_available: true }
      });

      const driver2 = await createTestUser({ 
        email: 'jane.driver@test.com',
        first_name: 'Jane',
        last_name: 'Doe'
      });
      await server.inject({
        method: 'POST',
        url: '/api/drivers/register',
        headers: { authorization: `Bearer ${driver2.token}` },
        payload: { license_number: 'DL002', vehicle_type: 'suv' }
      });
    });

    describe('GET /api/drivers/search', () => {
      it('should search drivers by name', async () => {
        const response = await server.inject({
          method: 'GET',
          url: '/api/drivers/search?q=john',
          headers: {
            authorization: `Bearer ${authToken}`
          }
        });

        expect(response.statusCode).toBe(200);
        const drivers = JSON.parse(response.payload);
        expect(drivers.length).toBeGreaterThan(0);
        expect(drivers[0].first_name.toLowerCase()).toContain('john');
      });

      it('should filter by availability', async () => {
        const response = await server.inject({
          method: 'GET',
          url: '/api/drivers/search?available=true',
          headers: {
            authorization: `Bearer ${authToken}`
          }
        });

        expect(response.statusCode).toBe(200);
        const drivers = JSON.parse(response.payload);
        drivers.forEach(driver => {
          expect(driver.is_available).toBe(true);
        });
      });
    });
  });
});
