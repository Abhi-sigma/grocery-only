const { sendErrorResponse } = require('../utils/errorHandler');
const { getAuthContext } = require('../lib/authHelpers');

// Categories Router - Product categories management
async function categoriesRouter(req, res, url, ctx) {
  const route = url.pathname.toLowerCase();
  const { knex, jwtSecret, utils } = ctx;
  const { getBearerToken, getRequestBody } = utils;

  try {
    // GET /api/categories - List all categories (public)
    if (req.method === 'GET' && route === '/api/categories') {
      const categories = await knex('categories')
        .select('*')
        .where('is_active', true)
        .orderBy('sort_order')
        .orderBy('name');

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ categories }));
      return true;
    }

    // GET /api/categories/:id - Get category details
    if (req.method === 'GET' && route.match(/^\/api\/categories\/\d+$/)) {
      const id = Number(route.split('/')[3]);
      
      const category = await knex('categories')
        .where({ id })
        .first();

      if (!category) {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Category not found' }));
        return true;
      }

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(category));
      return true;
    }

    // POST /api/categories - Create category (admin only)
    if (req.method === 'POST' && route === '/api/categories') {
      const auth = getAuthContext(req, jwtSecret);
      
      if (!auth.isAdmin) {
        res.writeHead(403, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Admin access required' }));
        return true;
      }

      const raw = await getRequestBody(req);
      const { name, description, icon, image_url, parent_id, sort_order } = JSON.parse(raw || '{}');

      if (!name) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'name is required' }));
        return true;
      }

      const [category] = await knex('categories').insert({
        name,
        slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        description: description || null,
        icon: icon || null,
        image_url: image_url || null,
        parent_id: parent_id || null,
        sort_order: sort_order || 0,
        is_active: true
      }).returning('*');

      res.writeHead(201, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(category));
      return true;
    }

    // PUT /api/categories/:id - Update category (admin only)
    if (req.method === 'PUT' && route.match(/^\/api\/categories\/\d+$/)) {
      const auth = getAuthContext(req, jwtSecret);
      
      if (!auth.isAdmin) {
        res.writeHead(403, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Admin access required' }));
        return true;
      }

      const id = Number(route.split('/')[3]);
      const category = await knex('categories').where({ id }).first();

      if (!category) {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Category not found' }));
        return true;
      }

      const raw = await getRequestBody(req);
      const updates = JSON.parse(raw || '{}');

      const updateData = {};
      if (updates.name !== undefined) updateData.name = updates.name;
      if (updates.description !== undefined) updateData.description = updates.description;
      if (updates.icon !== undefined) updateData.icon = updates.icon;
      if (updates.image_url !== undefined) updateData.image_url = updates.image_url;
      if (updates.parent_id !== undefined) updateData.parent_id = updates.parent_id;
      if (updates.sort_order !== undefined) updateData.sort_order = updates.sort_order;
      if (updates.is_active !== undefined) updateData.is_active = updates.is_active;

      const [updated] = await knex('categories')
        .where({ id })
        .update(updateData)
        .returning('*');

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(updated));
      return true;
    }

    // DELETE /api/categories/:id - Delete category (admin only)
    if (req.method === 'DELETE' && route.match(/^\/api\/categories\/\d+$/)) {
      const auth = getAuthContext(req, jwtSecret);
      
      if (!auth.isAdmin) {
        res.writeHead(403, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Admin access required' }));
        return true;
      }

      const id = Number(route.split('/')[3]);

      // Soft delete
      await knex('categories').where({ id }).update({ is_active: false });

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ message: 'Category deleted successfully' }));
      return true;
    }

  } catch (error) {
    sendErrorResponse(res, error, 'Categories Route');
    return true;
  }

  return false;
}

module.exports = { categoriesRouter };
