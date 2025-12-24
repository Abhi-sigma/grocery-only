const { sendErrorResponse } = require('../utils/errorHandler');
const { getAuthContext } = require('../lib/authHelpers');

async function supplierSettingsRouter(req, res, url, ctx) {
  const route = url.pathname.toLowerCase();
  const { knex, jwtSecret, utils } = ctx;
  const { getRequestBody } = utils;

  try {
    if (req.method === 'GET' && route === '/api/supplier/settings') {
      const auth = getAuthContext(req, jwtSecret);

      if (!auth.isAuthenticated) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Authentication required' }));
        return true;
      }

      const urlParams = new URLSearchParams(url.search);
      const supplierIdParam = urlParams.get('supplier_id');

      const supplier_id = auth.isAdmin && supplierIdParam
        ? Number(supplierIdParam)
        : auth.effectiveSupplierId;

      if (!supplier_id) {
        res.writeHead(403, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Must be associated with a supplier' }));
        return true;
      }

      if (!auth.isAdmin && !auth.canAccessSupplier(supplier_id)) {
        res.writeHead(403, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Not authorized' }));
        return true;
      }

      const rows = await knex('supplier_settings')
        .where({ supplier_id })
        .select('setting_key', 'setting_value', 'setting_type');

      const settings = {};
      for (const r of rows) {
        if (r.setting_type === 'boolean') {
          settings[r.setting_key] = String(r.setting_value).toLowerCase() === 'true';
        } else if (r.setting_type === 'number') {
          settings[r.setting_key] = Number(r.setting_value);
        } else {
          settings[r.setting_key] = r.setting_value;
        }
      }

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ settings }));
      return true;
    }

    if (req.method === 'PUT' && route === '/api/supplier/settings') {
      const auth = getAuthContext(req, jwtSecret);

      if (!auth.isAuthenticated) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Authentication required' }));
        return true;
      }

      const supplier_id = auth.effectiveSupplierId;
      if (!supplier_id) {
        res.writeHead(403, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Must be associated with a supplier' }));
        return true;
      }

      if (!auth.isAdmin && !auth.isSupplierAdmin(supplier_id)) {
        res.writeHead(403, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Only supplier admins can update settings' }));
        return true;
      }

      const raw = await getRequestBody(req);
      const body = JSON.parse(raw || '{}');
      const { settings } = body;

      if (!settings || typeof settings !== 'object') {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'settings object is required' }));
        return true;
      }

      const allowedKeys = ['allow_out_of_stock_products'];

      await knex.transaction(async (trx) => {
        for (const key of Object.keys(settings)) {
          if (!allowedKeys.includes(key)) continue;

          const value = settings[key];

          if (key === 'allow_out_of_stock_products') {
            await trx('supplier_settings')
              .insert({
                supplier_id,
                setting_key: key,
                setting_value: value ? 'true' : 'false',
                setting_type: 'boolean'
              })
              .onConflict(['supplier_id', 'setting_key'])
              .merge({
                setting_value: value ? 'true' : 'false',
                setting_type: 'boolean',
                updated_at: trx.fn.now()
              });
          }
        }
      });

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ message: 'Settings updated' }));
      return true;
    }
  } catch (error) {
    sendErrorResponse(res, error, 'SupplierSettings Route');
    return true;
  }

  return false;
}

module.exports = { supplierSettingsRouter };
