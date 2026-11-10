/**
 * Central Authorization Middleware for Lost Person Module
 * Enforces declarative permission checks against the module's RBAC policy.
 */

const { hasPermission } = require('./permissions');
const { ERROR_CODES } = require('../../../constants/lostPersonConstants');

/**
 * Returns an Express middleware that checks if the authenticated user has the specified permission.
 *
 * @param {string} permission - Required permission string from PERMISSIONS
 * @returns {import('express').RequestHandler}
 */
function authorize(permission) {
  return function authorizationMiddleware(req, res, next) {
    if (!req.user || !req.user.role) {
      return res.status(401).json({
        success: false,
        error: {
          code: ERROR_CODES.UNAUTHORIZED,
          message: 'Authentication required before checking permissions',
        },
      });
    }

    if (!hasPermission(req.user.role, permission)) {
      return res.status(403).json({
        success: false,
        error: {
          code: ERROR_CODES.FORBIDDEN,
          message: `Permission denied: role "${req.user.role}" does not have "${permission}" permission`,
        },
      });
    }

    next();
  };
}

module.exports = authorize;

