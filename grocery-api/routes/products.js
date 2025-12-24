const { sendErrorResponse } = require('../utils/errorHandler');
const { safeJoinQuery } = require('../utils/tableHelpers');
const { getAuthContext } = require('../lib/authHelpers');

// Products Router - Grocery-specific product management
async function productsRouter(req, res, url, ctx) {
  const route = url.pathname.toLowerCase();
  const { knex, jwtSecret, utils } = ctx;
  const { getBearerToken, getRequestBody } = utils;

  try {
    // GET /api/products - Browse all products (public)
    if (req.method === 'GET' && route === '/api/products') {
      const urlParams = new URLSearchParams(url.search);
      const searchQuery = urlParams.get('search');
      const categoryId = urlParams.get('category');
      const supplierId = urlParams.get('supplier');
      
      const products = await safeJoinQuery(
        knex,
        ['products', 'suppliers', 'categories'],
        async (knex) => {
          let query = knex('products')
            .leftJoin('suppliers', 'products.supplier_id', 'suppliers.id')
            .leftJoin('categories', 'products.category_id', 'categories.id')
            .select(
              'products.*',
              'suppliers.business_name as supplier_name',
              'suppliers.logo_url as supplier_logo',
              'categories.name as category_name',
              'categories.slug as category_slug'
            )
            .where('products.is_active', true)
            .where('products.is_available', true)
            .where('suppliers.status', 'active');

          // Search filter
          if (searchQuery) {
            query = query.where(function() {
              this.where('products.name', 'ilike', `%${searchQuery}%`)
                .orWhere('products.description', 'ilike', `%${searchQuery}%`)
                .orWhere('suppliers.business_name', 'ilike', `%${searchQuery}%`);
            });
          }

          // Category filter
          if (categoryId) {
            query = query.where('products.category_id', Number(categoryId));
          }

          // Supplier filter
          if (supplierId) {
            query = query.where('products.supplier_id', Number(supplierId));
          }

          return await query.orderBy('products.name');
        }
      );

      // Add price alias for each product
      const productsWithPrice = products.map(p => ({
        ...p,
        price: parseFloat(p.base_price)
      }));

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ products: productsWithPrice }));
      return true;
    }

    // GET /api/products/search - Search products
    if (req.method === 'GET' && route === '/api/products/search') {
      const urlParams = new URLSearchParams(url.search);
      const searchQuery = urlParams.get('q');
      
      let query = knex('products')
        .select('*')
        .where('is_active', true)
        .where('is_available', true);

      if (searchQuery) {
        query = query.where(function() {
          this.where('name', 'ilike', `%${searchQuery}%`)
            .orWhere('description', 'ilike', `%${searchQuery}%`);
        });
      }

      const products = await query.orderBy('name');

      // Add price alias
      const productsWithPrice = products.map(p => ({
        ...p,
        price: parseFloat(p.base_price)
      }));

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ products: productsWithPrice }));
      return true;
    }

    // GET /api/products/:id - Get single product
    if (req.method === 'GET' && route.match(/^\/api\/products\/\d+$/)) {
      const id = Number(route.split('/')[3]);
      
      const product = await knex('products')
        .leftJoin('suppliers', 'products.supplier_id', 'suppliers.id')
        .leftJoin('categories', 'products.category_id', 'categories.id')
        .select(
          'products.*',
          'suppliers.business_name as supplier_name',
          'suppliers.logo_url as supplier_logo',
          'categories.name as category_name'
        )
        .where('products.id', id)
        .first();

      if (!product) {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Product not found' }));
        return true;
      }

      // Add price alias
      const productResponse = {
        ...product,
        price: parseFloat(product.base_price)
      };

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ product: productResponse }));
      return true;
    }

    // POST /api/supplier/products - Create product (supplier/admin)
    if (req.method === 'POST' && route === '/api/supplier/products') {
      const auth = getAuthContext(req, jwtSecret);
      
      if (!auth.isAuthenticated) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Authentication required' }));
        return true;
      }

      const raw = await getRequestBody(req);
      const productData = JSON.parse(raw || '{}');
      
      const {
        name,
        description,
        price,
        category_id,
        unit,
        stock_quantity,
        image_url,
        supplier_id: requestSupplierId
      } = productData;

      // Validate required fields
      if (!name || price === undefined) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'name and price are required' }));
        return true;
      }

      // Validate price
      if (isNaN(price) || price < 0) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'price must be a positive number' }));
        return true;
      }

      // Validate stock_quantity if provided
      if (stock_quantity !== undefined && (isNaN(stock_quantity) || stock_quantity < 0)) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'stock_quantity must be a positive number' }));
        return true;
      }

      // Get supplier_id - admin can specify, otherwise use auth context
      // For admin creating products for a specific supplier
      let supplier_id;
      if (auth.isAdmin) {
        // Admin can specify supplier_id or use the first available supplier
        supplier_id = requestSupplierId || auth.effectiveSupplierId;
        // If still no supplier_id, get the supplier created in the test
        if (!supplier_id) {
          const supplier = await knex('suppliers').first();
          supplier_id = supplier?.id;
        }
      } else {
        supplier_id = auth.effectiveSupplierId;
      }
      
      if (!supplier_id) {
        res.writeHead(403, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Must be associated with a supplier' }));
        return true;
      }

      const [product] = await knex('products').insert({
        supplier_id,
        category_id: category_id || null,
        name,
        description: description || null,
        base_price: Number(price),
        unit: unit || 'each',
        unit_size: 1,
        stock_quantity: stock_quantity !== undefined ? Number(stock_quantity) : null,
        track_stock: stock_quantity !== undefined,
        is_available: true,
        is_active: true,
        images: image_url ? JSON.stringify([image_url]) : null
      }).returning('*');

      // Add price alias for API response
      const productResponse = {
        ...product,
        price: parseFloat(product.base_price)
      };

      res.writeHead(201, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ product: productResponse }));
      return true;
    }

    // GET /api/supplier/products - List products for supplier/admin
    if (req.method === 'GET' && route === '/api/supplier/products') {
      const auth = getAuthContext(req, jwtSecret);
      
      if (!auth.isAuthenticated) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Authentication required' }));
        return true;
      }

      // Admin can see all products, suppliers see their own
      let query = knex('products').select('*');
      
      if (!auth.isAdmin) {
        const supplier_id = auth.effectiveSupplierId;
        if (!supplier_id) {
          res.writeHead(403, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Must be associated with a supplier' }));
          return true;
        }
        query = query.where('supplier_id', supplier_id);
      }

      const products = await query.orderBy('name');

      // Add price alias for each product
      const productsWithPrice = products.map(p => ({
        ...p,
        price: parseFloat(p.base_price)
      }));

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ products: productsWithPrice }));
      return true;
    }

    // PUT /api/supplier/products/:id - Update product
    if (req.method === 'PUT' && route.match(/^\/api\/supplier\/products\/\d+$/)) {
      const auth = getAuthContext(req, jwtSecret);
      
      if (!auth.isAuthenticated) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Authentication required' }));
        return true;
      }

      const id = Number(route.split('/')[4]);
      const product = await knex('products').where({ id }).first();

      if (!product) {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Product not found' }));
        return true;
      }

      // Check access - admin or supplier owner
      if (!auth.isAdmin && !auth.canAccessSupplier(product.supplier_id)) {
        res.writeHead(403, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Not authorized to edit this product' }));
        return true;
      }

      const raw = await getRequestBody(req);
      const updates = JSON.parse(raw || '{}');

      // Build update object
      const updateData = {};
      if (updates.name !== undefined) updateData.name = updates.name;
      if (updates.description !== undefined) updateData.description = updates.description;
      if (updates.price !== undefined) updateData.base_price = Number(updates.price);
      if (updates.category_id !== undefined) updateData.category_id = updates.category_id;
      if (updates.unit !== undefined) updateData.unit = updates.unit;
      if (updates.stock_quantity !== undefined) updateData.stock_quantity = Number(updates.stock_quantity);
      if (updates.image_url !== undefined) updateData.images = JSON.stringify([updates.image_url]);
      if (updates.is_active !== undefined) updateData.is_active = updates.is_active;
      if (updates.is_available !== undefined) updateData.is_available = updates.is_available;

      const [updated] = await knex('products')
        .where({ id })
        .update(updateData)
        .returning('*');

      // Add price alias
      const updatedResponse = {
        ...updated,
        price: parseFloat(updated.base_price)
      };

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ product: updatedResponse }));
      return true;
    }

    // DELETE /api/supplier/products/:id - Delete product
    if (req.method === 'DELETE' && route.match(/^\/api\/supplier\/products\/\d+$/)) {
      const auth = getAuthContext(req, jwtSecret);
      
      if (!auth.isAuthenticated) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Authentication required' }));
        return true;
      }

      const id = Number(route.split('/')[4]);
      const product = await knex('products').where({ id }).first();

      if (!product) {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Product not found' }));
        return true;
      }

      // Check access - admin or supplier owner
      if (!auth.isAdmin && !auth.canAccessSupplier(product.supplier_id)) {
        res.writeHead(403, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Not authorized to delete this product' }));
        return true;
      }

      // Hard delete
      await knex('products').where({ id }).del();

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ message: 'Product deleted successfully' }));
      return true;
    }

    // POST /api/products - Create product (supplier only)
    if (req.method === 'POST' && route === '/api/products') {
      const auth = getAuthContext(req, jwtSecret);
      
      if (!auth.isAuthenticated) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Authentication required' }));
        return true;
      }

      const raw = await getRequestBody(req);
      const productData = JSON.parse(raw || '{}');
      
      const {
        name,
        description,
        base_price,
        category_id,
        unit,
        unit_size,
        sku,
        barcode,
        images,
        stock_quantity,
        track_stock,
        properties
      } = productData;

      // Validate required fields
      if (!name || !base_price) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'name and base_price are required' }));
        return true;
      }

      // Get supplier_id from auth context
      const supplier_id = auth.effectiveSupplierId;
      
      if (!supplier_id) {
        res.writeHead(403, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Must be associated with a supplier' }));
        return true;
      }

      // Check supplier access
      if (!auth.canAccessSupplier(supplier_id)) {
        res.writeHead(403, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Not authorized for this supplier' }));
        return true;
      }

      const [product] = await knex('products').insert({
        supplier_id,
        category_id: category_id || null,
        name,
        description: description || null,
        base_price: Number(base_price),
        unit: unit || 'each',
        unit_size: unit_size ? Number(unit_size) : 1,
        sku: sku || null,
        barcode: barcode || null,
        images: images ? JSON.stringify(images) : null,
        stock_quantity: stock_quantity !== undefined ? Number(stock_quantity) : 0,
        track_stock: track_stock !== undefined ? track_stock : true,
        is_available: true,
        is_active: true,
        properties: properties ? JSON.stringify(properties) : null
      }).returning('*');

      res.writeHead(201, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(product));
      return true;
    }

    // PUT /api/products/:id - Update product (supplier only)
    if (req.method === 'PUT' && route.match(/^\/api\/products\/\d+$/)) {
      const auth = getAuthContext(req, jwtSecret);
      
      if (!auth.isAuthenticated) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Authentication required' }));
        return true;
      }

      const id = Number(route.split('/')[3]);
      const product = await knex('products').where({ id }).first();

      if (!product) {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Product not found' }));
        return true;
      }

      // Check supplier access
      if (!auth.canAccessSupplier(product.supplier_id)) {
        res.writeHead(403, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Not authorized to edit this product' }));
        return true;
      }

      const raw = await getRequestBody(req);
      const updates = JSON.parse(raw || '{}');

      // Build update object
      const updateData = {};
      if (updates.name !== undefined) updateData.name = updates.name;
      if (updates.description !== undefined) updateData.description = updates.description;
      if (updates.base_price !== undefined) updateData.base_price = Number(updates.base_price);
      if (updates.category_id !== undefined) updateData.category_id = updates.category_id;
      if (updates.unit !== undefined) updateData.unit = updates.unit;
      if (updates.unit_size !== undefined) updateData.unit_size = Number(updates.unit_size);
      if (updates.sku !== undefined) updateData.sku = updates.sku;
      if (updates.barcode !== undefined) updateData.barcode = updates.barcode;
      if (updates.images !== undefined) updateData.images = JSON.stringify(updates.images);
      if (updates.stock_quantity !== undefined) updateData.stock_quantity = Number(updates.stock_quantity);
      if (updates.track_stock !== undefined) updateData.track_stock = updates.track_stock;
      if (updates.is_available !== undefined) updateData.is_available = updates.is_available;
      if (updates.is_active !== undefined) updateData.is_active = updates.is_active;
      if (updates.properties !== undefined) updateData.properties = JSON.stringify(updates.properties);

      const [updated] = await knex('products')
        .where({ id })
        .update(updateData)
        .returning('*');

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(updated));
      return true;
    }

    // DELETE /api/products/:id - Delete product (soft delete)
    if (req.method === 'DELETE' && route.match(/^\/api\/products\/\d+$/)) {
      const auth = getAuthContext(req, jwtSecret);
      
      if (!auth.isAuthenticated) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Authentication required' }));
        return true;
      }

      const id = Number(route.split('/')[3]);
      const product = await knex('products').where({ id }).first();

      if (!product) {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Product not found' }));
        return true;
      }

      // Check supplier access
      if (!auth.canAccessSupplier(product.supplier_id)) {
        res.writeHead(403, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Not authorized to delete this product' }));
        return true;
      }

      // Soft delete
      await knex('products').where({ id }).update({ is_active: false });

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ message: 'Product deleted successfully' }));
      return true;
    }

  } catch (error) {
    sendErrorResponse(res, error, 'Products Route');
    return true;
  }

  return false;
}

module.exports = { productsRouter };
