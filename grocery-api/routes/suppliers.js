const { sendErrorResponse } = require('../utils/errorHandler');
const { safeJoinQuery } = require('../utils/tableHelpers');
const { getAuthContext } = require('../lib/authHelpers');

// Suppliers Router - Grocery store management
async function suppliersRouter(req, res, url, ctx) {
  const route = url.pathname.toLowerCase();
  const { knex, jwtSecret, utils } = ctx;
  const { getBearerToken, getRequestBody } = utils;

  try {
    // GET /api/suppliers - List suppliers (public shows only active, admins/staff see all)
    if (req.method === 'GET' && route === '/api/suppliers') {
      const auth = getAuthContext(req, jwtSecret);
      
      const suppliers = await safeJoinQuery(
        knex,
        ['suppliers'],
        async (knex) => {
          let query = knex('suppliers').select('*');
          
          // Only filter by active status for non-authenticated users or customers
          // Admins, supplier_admins, and staff should see all suppliers
          if (!auth.isAuthenticated || (!auth.isAdmin && auth.effectiveRole === 'customer')) {
            query = query.where('status', 'active');
          }
          
          return await query.orderBy('business_name');
        }
      );

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ suppliers }));
      return true;
    }

    // GET /api/suppliers/featured - Featured suppliers (public)
    if (req.method === 'GET' && route === '/api/suppliers/featured') {
      const suppliers = await safeJoinQuery(
        knex,
        ['suppliers'],
        async (knex) => {
          return await knex('suppliers')
            .select('*')
            .where('status', 'active')
            .where('is_featured', true)
            .orderBy('business_name');
        }
      );

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ data: suppliers }));
      return true;
    }

    // GET /api/suppliers/:id - Get supplier details (public)
    if (req.method === 'GET' && route.match(/^\/api\/suppliers\/\d+$/)) {
      const id = Number(route.split('/')[3]);
      
      const supplier = await knex('suppliers')
        .where({ id })
        .first();

      if (!supplier) {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Supplier not found' }));
        return true;
      }

      // Add computed is_active field for API response
      const supplierResponse = {
        ...supplier,
        is_active: supplier.status === 'active'
      };

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ supplier: supplierResponse }));
      return true;
    }

    // POST /api/suppliers - Create supplier (admin only)
    if (req.method === 'POST' && route === '/api/suppliers') {
      const auth = getAuthContext(req, jwtSecret);
      
      if (!auth.isAuthenticated) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Authentication required' }));
        return true;
      }
      
      if (!auth.isAdmin) {
        res.writeHead(403, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Admin access required' }));
        return true;
      }

      const raw = await getRequestBody(req);
      const data = JSON.parse(raw || '{}');

      const {
        business_name,
        description,
        phone,
        email,
        abn,
        street_address,
        suburb,
        city,
        state,
        postcode,
        latitude,
        longitude,
        delivery_fee,
        minimum_order,
        operating_hours,
        primary_admin_user_id
      } = data;

      if (!business_name) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'business_name is required' }));
        return true;
      }

      // Check for duplicate slug
      const slug = business_name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      const existing = await knex('suppliers').where({ slug }).first();
      if (existing) {
        res.writeHead(409, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'A supplier with this business name already exists' }));
        return true;
      }

      const [supplier] = await knex('suppliers').insert({
        business_name,
        slug: business_name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        description: description || null,
        phone: phone || null,
        email: email || null,
        abn: abn || null,
        street_address: street_address || null,
        suburb: suburb || null,
        city: city || null,
        state: state || null,
        postcode: postcode || null,
        latitude: latitude || null,
        longitude: longitude || null,
        delivery_fee: delivery_fee || 0,
        minimum_order: minimum_order || 0,
        operating_hours: operating_hours ? JSON.stringify(operating_hours) : null,
        primary_admin_user_id: primary_admin_user_id || null,
        status: 'active'
      }).returning('*');

      // Add computed is_active field for API response
      const supplierResponse = {
        ...supplier,
        is_active: supplier.status === 'active'
      };

      res.writeHead(201, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ supplier: supplierResponse }));
      return true;
    }

    // PUT /api/suppliers/:id - Update supplier
    if (req.method === 'PUT' && route.match(/^\/api\/suppliers\/\d+$/)) {
      const auth = getAuthContext(req, jwtSecret);
      
      if (!auth.isAuthenticated) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Authentication required' }));
        return true;
      }

      const id = Number(route.split('/')[3]);
      const supplier = await knex('suppliers').where({ id }).first();

      if (!supplier) {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Supplier not found' }));
        return true;
      }

      // Check access
      if (!auth.isSupplierAdmin(id) && !auth.isAdmin) {
        res.writeHead(403, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Not authorized to update this supplier' }));
        return true;
      }

      const raw = await getRequestBody(req);
      const updates = JSON.parse(raw || '{}');

      // Build update object
      const updateData = {};
      if (updates.business_name !== undefined) updateData.business_name = updates.business_name;
      if (updates.description !== undefined) updateData.description = updates.description;
      if (updates.logo_url !== undefined) updateData.logo_url = updates.logo_url;
      if (updates.cover_image_url !== undefined) updateData.cover_image_url = updates.cover_image_url;
      if (updates.phone !== undefined) updateData.phone = updates.phone;
      if (updates.email !== undefined) updateData.email = updates.email;
      if (updates.street_address !== undefined) updateData.street_address = updates.street_address;
      if (updates.suburb !== undefined) updateData.suburb = updates.suburb;
      if (updates.city !== undefined) updateData.city = updates.city;
      if (updates.state !== undefined) updateData.state = updates.state;
      if (updates.postcode !== undefined) updateData.postcode = updates.postcode;
      if (updates.latitude !== undefined) updateData.latitude = updates.latitude;
      if (updates.longitude !== undefined) updateData.longitude = updates.longitude;
      if (updates.delivery_fee !== undefined) updateData.delivery_fee = updates.delivery_fee;
      if (updates.minimum_order !== undefined) updateData.minimum_order = updates.minimum_order;
      if (updates.delivery_time_minutes !== undefined) updateData.delivery_time_minutes = updates.delivery_time_minutes;
      if (updates.operating_hours !== undefined) updateData.operating_hours = JSON.stringify(updates.operating_hours);

      // Handle is_active field - convert to status
      if (updates.is_active !== undefined) {
        updateData.status = updates.is_active ? 'active' : 'inactive';
      }

      // Only admin can update status and featured directly
      if (auth.isAdmin) {
        if (updates.status !== undefined) updateData.status = updates.status;
        if (updates.is_featured !== undefined) updateData.is_featured = updates.is_featured;
      }

      const [updated] = await knex('suppliers')
        .where({ id })
        .update(updateData)
        .returning('*');

      // Add computed is_active field for API response
      const updatedResponse = {
        ...updated,
        is_active: updated.status === 'active'
      };

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ supplier: updatedResponse }));
      return true;
    }

    // GET /api/suppliers/:id/products - Get supplier's products
    if (req.method === 'GET' && route.match(/^\/api\/suppliers\/\d+\/products$/)) {
      const id = Number(route.split('/')[3]);
      
      const products = await knex('products')
        .leftJoin('categories', 'products.category_id', 'categories.id')
        .select(
          'products.*',
          'categories.name as category_name',
          'categories.slug as category_slug'
        )
        .where('products.supplier_id', id)
        .where('products.is_active', true)
        .orderBy('products.name');

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ data: products }));
      return true;
    }

  } catch (error) {
    sendErrorResponse(res, error, 'Suppliers Route');
    return true;
  }

  return false;
}

module.exports = { suppliersRouter };
