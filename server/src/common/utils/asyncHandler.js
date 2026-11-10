/**
 * Higher-order function that wraps async Express routes to eliminate boilerplate try/catch blocks.
 * Forwards any rejected promise to the Express next() error handler.
 *
 * @param {Function} fn - Async Express route handler (req, res, next)
 * @returns {Function} Express middleware function
 */
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = asyncHandler;

