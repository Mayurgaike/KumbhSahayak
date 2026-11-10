/**
 * Lost Person Module RBAC Permission Policy
 * Defines actions and maps them to allowed roles.
 */

const { PERMISSIONS, ROLE_PERMISSIONS, ROLES } = require('../../../constants/lostPersonConstants');

/**
 * Checks whether a given role has permission to perform an action.
 *
 * @param {string} role - User role ('visitor', 'volunteer', 'admin', 'superadmin')
 * @param {string} permission - Action to check (from PERMISSIONS)
 * @returns {boolean} True if authorized
 */
function hasPermission(role, permission) {
  if (!role || !permission) return false;
  if (role === ROLES.SUPERADMIN) return true;

  const allowedPermissions = ROLE_PERMISSIONS[role];
  return Array.isArray(allowedPermissions) && allowedPermissions.includes(permission);
}

module.exports = {
  PERMISSIONS,
  ROLE_PERMISSIONS,
  hasPermission,
};

