const winston = require('winston');
const { getCorrelationId } = require('../common/middleware/correlationId');

const { combine, timestamp, printf, colorize, json } = winston.format;

const attachCorrelationId = winston.format((info) => {
  const cid = getCorrelationId();
  if (cid && !info.correlationId) {
    info.correlationId = cid;
  }
  return info;
});

const devFormat = combine(
  attachCorrelationId(),
  colorize(),
  timestamp({ format: 'HH:mm:ss' }),
  printf(({ level, message, timestamp, correlationId, ...meta }) => {
    const cidStr = correlationId ? ` [cid:${correlationId.slice(0, 8)}]` : '';
    const metaStr = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
    return `${timestamp} ${level}${cidStr}: ${message}${metaStr}`;
  })
);

const prodFormat = combine(
  attachCorrelationId(),
  timestamp(),
  json()
);

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: process.env.NODE_ENV === 'production' ? prodFormat : devFormat,
  transports: [
    new winston.transports.Console(),
  ],
});

module.exports = logger;
