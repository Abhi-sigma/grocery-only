// Centralized authentication and authorization helpers
const jwt = require('jsonwebtoken');

/**
 * Decode and verify JWT token, returning payload or null
 */
function verifyToken(token, jwtSecret) {
  if (!token) return null;
  try {
    return jwt.verify(token, jwtSecret);
  } catch (_) {
    return null;
  }
}

/**
 * Get effective user role, considering staff impersonation
 * Returns the role that should be used for authorization decisions
 */
function getEffectiveRole(payload) {
  if (!payload) return null;
  
  // If user is impersonating as supplier staff, use that role for supplier-scoped operations
  const impersonation = payload.staff_impersonation;
  if (impersonation && impersonation.type === 'supplier') {
    const staffRole = String(impersonation.staff_role || '').toLowerCase();
    // Map staff roles to equivalent system roles for authorization
    if (staffRole === 'owner' || staffRole === 'manager') {
      return 'supplier_admin'; // Equivalent access to supplier_admin
    }
    if (staffRole === 'staff' || staffRole === 'viewer') {
      return 'supplier_staff'; // Limited supplier access
    }
  }
  
  // Fall back to base user role
  return payload.role || 'customer';
}

/**
 * Get supplier ID for supplier-scoped operations
 * Returns supplier_id from impersonation claim or user's direct supplier_id
 */
function getEffectiveSupplierId(payload) {
  if (!payload) return null;
  
  // Prefer impersonation supplier_id
  const impersonation = payload.staff_impersonation;
  if (impersonation && impersonation.type === 'supplier' && impersonation.supplier_id) {
    return Number(impersonation.supplier_id);
  }
  
  // Fall back to user's direct supplier_id
  return payload.supplier_id ? Number(payload.supplier_id) : null;
}

/**
 * Check if user has admin privileges (platform admin or superuser)
 */
function isAdmin(payload) {
  if (!payload) return false;
  const role = String(payload.role || '').toLowerCase();
  return !!(payload.is_admin || role === 'superadmin' || role === 'admin' || role === 'superuser');
}

/**
 * Check if user is the primary admin (owner) of a specific supplier
 * This requires a database query, so it returns a Promise
 */
async function isSupplierPrimaryAdmin(knex, userId, supplierId) {
  if (!userId || !supplierId) return false;
  try {
    const supplier = await knex('suppliers').where({ id: Number(supplierId) }).first();
    return supplier?.primary_admin_user_id === Number(userId);
  } catch (error) {
    console.error('[AUTH] Error checking primary admin status:', error);
    return false;
  }
}

/**
 * Check if user has supplier admin privileges (direct supplier_admin or impersonating as owner/manager)
 */
function isSupplierAdmin(payload, targetSupplierId = null) {
  if (!payload) return false;
  
  // Platform admin always has access
  if (isAdmin(payload)) return true;
  
  const effectiveRole = getEffectiveRole(payload);
  if (effectiveRole !== 'supplier_admin') return false;
  
  // If checking for specific supplier, verify supplier_id matches
  if (targetSupplierId !== null) {
    const effectiveSupplierId = getEffectiveSupplierId(payload);
    return effectiveSupplierId === Number(targetSupplierId);
  }
  
  return true;
}

/**
 * Check if user can access supplier-scoped resources (admin, supplier_admin, or supplier staff)
 */
function canAccessSupplier(payload, targetSupplierId) {
  if (!payload || !targetSupplierId) return false;
  
  // Platform admin always has access
  if (isAdmin(payload)) return true;
  
  const effectiveRole = getEffectiveRole(payload);
  const effectiveSupplierId = getEffectiveSupplierId(payload);
  
  // Must be supplier-related role and supplier_id must match
  return (
    (effectiveRole === 'supplier_admin' || effectiveRole === 'supplier_staff') &&
    effectiveSupplierId === Number(targetSupplierId)
  );
}

/**
 * Comprehensive auth check - verifies token and returns auth context
 */
function getAuthContext(req, jwtSecret) {
  const getBearerToken = (req) => {
    const h = req.headers['authorization'] || req.headers['Authorization'];
    if (!h) return null;
    const parts = h.split(' ');
    if (parts.length === 2 && parts[0] === 'Bearer') return parts[1];
    return null;
  };
  
  const token = getBearerToken(req);
  const payload = verifyToken(token, jwtSecret);
  
  // Debug logging to see what tokens are being sent
  console.log('[AUTH] Token received:', token ? `${token.substring(0, 20)}...` : 'none');
  console.log('[AUTH] Payload decoded:', payload ? {
    sub: payload.sub,
    role: payload.role,
    staff_impersonation: payload.staff_impersonation,
    supplier_id: payload.supplier_id
  } : 'none');
  
  const effectiveRole = getEffectiveRole(payload);
  const effectiveSupplierId = getEffectiveSupplierId(payload);
  
  console.log('[AUTH] Effective role:', effectiveRole);
  console.log('[AUTH] Effective supplier_id:', effectiveSupplierId);
  
  return {
    token,
    payload,
    isAuthenticated: !!payload,
    userId: payload?.sub || null,
    effectiveRole,
    effectiveSupplierId,
    isAdmin: isAdmin(payload),
    isSupplierAdmin: (targetSupplierId) => isSupplierAdmin(payload, targetSupplierId),
    canAccessSupplier: (targetSupplierId) => canAccessSupplier(payload, targetSupplierId)
  };
}

module.exports = {
  verifyToken,
  getEffectiveRole,
  getEffectiveSupplierId,
  isAdmin,
  isSupplierPrimaryAdmin,
  isSupplierAdmin,
  canAccessSupplier,
  getAuthContext
};
