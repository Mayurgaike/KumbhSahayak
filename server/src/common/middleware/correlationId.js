/**
 * Correlation ID Middleware
 *
 * Propagates or generates an X-Correlation-ID header across all incoming
 * requests, linking asynchronous execution contexts to structured logs.
 */

const { AsyncLocalStorage } = require('async_hooks');
const crypto = require('crypto');

const asyncLocalStorage = new AsyncLocalStorage();

/**
 * Returns the current correlation ID from the active asynchronous execution context.
 *
 * @returns {string|null} Correlation ID or null if outside request context
 */
function getCorrelationId() {
  const store = asyncLocalStorage.getStore();
  return store ? store.correlationId : null;
}

/**
 * Express middleware that extracts or assigns an X-Correlation-ID.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
function correlationIdMiddleware(req, res, next) {
  const incomingId = req.headers['x-correlation-id'];
  const correlationId = typeof incomingId === 'string' && incomingId.trim()
    ? incomingId.trim()
    : crypto.randomUUID();

  req.correlationId = correlationId;
  res.setHeader('X-Correlation-ID', correlationId);

  asyncLocalStorage.run({ correlationId }, () => {
    next();
  });
}

module.exports = {
  correlationIdMiddleware,
  getCorrelationId,
};

