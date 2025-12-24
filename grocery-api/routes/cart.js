const { sendErrorResponse } = require('../utils/errorHandler');
const { getAuthContext } = require('../lib/authHelpers');

// Cart Router - Shopping cart management
async function cartRouter(req, res, url, ctx) {
  const route = url.pathname.toLowerCase();
  const { knex, jwtSecret, utils } = ctx;
  const { getBearerToken, getRequestBody } = utils;

  try {
    // GET /api/cart - Get user's cart
    if (req.method === 'GET' && route === '/api/cart') {
      const auth = getAuthContext(req, jwtSecret);
      
      if (!auth.isAuthenticated) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Authentication required' }));
        return true;
      }

      const items = await knex('cart_items')
        .join('products', 'cart_items.product_id', 'products.id')
        .join('suppliers', 'products.supplier_id', 'suppliers.id')
        .select(
          'cart_items.*',
          'products.name as product_name',
          'products.base_price',
          'products.images',
          'products.unit',
          'suppliers.id as supplier_id',
          'suppliers.business_name as supplier_name'
        )
        .where('cart_items.user_id', auth.userId);

      const itemsResponse = (items || []).map((i) => {
        let image_url = null;
        try {
          const imgs = Array.isArray(i.images) ? i.images : JSON.parse(i.images || '[]');
          image_url = imgs?.[0] || null;
        } catch (_) {
          image_url = null;
        }

        return {
          ...i,
          price: parseFloat(i.base_price),
          image_url
        };
      });

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ data: itemsResponse }));
      return true;
    }

    // POST /api/cart - Add item to cart
    if (req.method === 'POST' && route === '/api/cart') {
      const auth = getAuthContext(req, jwtSecret);
      
      if (!auth.isAuthenticated) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Authentication required' }));
        return true;
      }

      const raw = await getRequestBody(req);
      const { product_id, quantity } = JSON.parse(raw || '{}');

      if (!product_id || !quantity) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'product_id and quantity are required' }));
        return true;
      }

      // Check if product exists
      const product = await knex('products').where({ id: product_id }).first();
      if (!product) {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Product not found' }));
        return true;
      }

      // Ensure product/supplier are available
      if (product.is_active === false || product.is_available === false) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Product is not available' }));
        return true;
      }

      const supplier = await knex('suppliers').where({ id: product.supplier_id }).first();
      if (!supplier || supplier.status !== 'active') {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Supplier is not available' }));
        return true;
      }

      // Supplier setting: allow_out_of_stock_products
      const settingRow = await knex('supplier_settings')
        .where({ supplier_id: product.supplier_id, setting_key: 'allow_out_of_stock_products' })
        .first();
      const allowOutOfStock = String(settingRow?.setting_value || 'false').toLowerCase() === 'true';

      // Enforce stock if tracking stock and supplier does not allow out-of-stock
      const requestedQty = Number(quantity);
      if (!allowOutOfStock && product.track_stock) {
        const stockQty = Number(product.stock_quantity || 0);
        if (stockQty <= 0) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Out of stock' }));
          return true;
        }

        if (requestedQty > stockQty) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: `Only ${stockQty} in stock` }));
          return true;
        }
      }

      // Check if already in cart
      const existing = await knex('cart_items')
        .where({ user_id: auth.userId, product_id })
        .first();

      if (existing) {
        // Update quantity
        const newQty = Number(quantity);

        if (!allowOutOfStock && product.track_stock) {
          const stockQty = Number(product.stock_quantity || 0);
          if (stockQty <= 0) {
            res.writeHead(400, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: 'Out of stock' }));
            return true;
          }
          if (newQty > stockQty) {
            res.writeHead(400, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: `Only ${stockQty} in stock` }));
            return true;
          }
        }

        const [updated] = await knex('cart_items')
          .where({ id: existing.id })
          .update({ quantity: newQty })
          .returning('*');

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(updated));
      } else {
        // Add new item
        const [item] = await knex('cart_items').insert({
          user_id: auth.userId,
          product_id,
          quantity: requestedQty,
          price_at_add: product.base_price
        }).returning('*');

        res.writeHead(201, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(item));
      }
      return true;
    }

    // PUT /api/cart/:id - Update cart item quantity
    if (req.method === 'PUT' && route.match(/^\/api\/cart\/\d+$/)) {
      const auth = getAuthContext(req, jwtSecret);
      
      if (!auth.isAuthenticated) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Authentication required' }));
        return true;
      }

      const id = Number(route.split('/')[3]);
      const item = await knex('cart_items').where({ id }).first();

      if (!item) {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Cart item not found' }));
        return true;
      }

      if (item.user_id !== auth.userId) {
        res.writeHead(403, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Not authorized' }));
        return true;
      }

      const raw = await getRequestBody(req);
      const { quantity } = JSON.parse(raw || '{}');

      const newQty = Number(quantity);
      if (!newQty || newQty < 1) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'quantity must be >= 1' }));
        return true;
      }

      // Fetch product and supplier to validate stock / availability
      const product = await knex('products').where({ id: item.product_id }).first();
      if (!product) {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Product not found' }));
        return true;
      }

      if (product.is_active === false || product.is_available === false) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Product is not available' }));
        return true;
      }

      const supplier = await knex('suppliers').where({ id: product.supplier_id }).first();
      if (!supplier || supplier.status !== 'active') {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Supplier is not available' }));
        return true;
      }

      const settingRow = await knex('supplier_settings')
        .where({ supplier_id: product.supplier_id, setting_key: 'allow_out_of_stock_products' })
        .first();
      const allowOutOfStock = String(settingRow?.setting_value || 'false').toLowerCase() === 'true';

      if (!allowOutOfStock && product.track_stock) {
        const stockQty = Number(product.stock_quantity || 0);
        if (stockQty <= 0) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Out of stock' }));
          return true;
        }
        if (newQty > stockQty) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: `Only ${stockQty} in stock` }));
          return true;
        }
      }

      const [updated] = await knex('cart_items')
        .where({ id })
        .update({ quantity: newQty })
        .returning('*');

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(updated));
      return true;
    }

    // DELETE /api/cart/:id - Remove item from cart
    if (req.method === 'DELETE' && route.match(/^\/api\/cart\/\d+$/)) {
      const auth = getAuthContext(req, jwtSecret);
      
      if (!auth.isAuthenticated) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Authentication required' }));
        return true;
      }

      const id = Number(route.split('/')[3]);
      const item = await knex('cart_items').where({ id }).first();

      if (!item) {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Cart item not found' }));
        return true;
      }

      if (item.user_id !== auth.userId) {
        res.writeHead(403, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Not authorized' }));
        return true;
      }

      await knex('cart_items').where({ id }).delete();

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ message: 'Item removed from cart' }));
      return true;
    }

    // DELETE /api/cart - Clear entire cart
    if (req.method === 'DELETE' && route === '/api/cart') {
      const auth = getAuthContext(req, jwtSecret);
      
      if (!auth.isAuthenticated) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Authentication required' }));
        return true;
      }

      await knex('cart_items').where({ user_id: auth.userId }).delete();

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ message: 'Cart cleared' }));
      return true;
    }

  } catch (error) {
    sendErrorResponse(res, error, 'Cart Route');
    return true;
  }

  return false;
}

module.exports = { cartRouter };
