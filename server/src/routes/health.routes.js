/**
 * Operational Health Check Route
 *
 * Verifies end-to-end platform readiness: MongoDB connectivity,
 * AI Vector microservice status, and process telemetry.
 */

const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const appConfig = require('../common/config/appConfig');
const asyncHandler = require('../common/utils/asyncHandler');

// GET /api/health — ops health check, no auth required
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const timestamp = new Date().toISOString();
    const startTime = Date.now();

    // 1. Database check
    let dbStatus = 'disconnected';
    let dbLatencyMs = null;
    const isDbReady = mongoose.connection.readyState === 1;

    if (isDbReady && mongoose.connection.db) {
      const dbPingStart = Date.now();
      try {
        await mongoose.connection.db.admin().ping();
        dbLatencyMs = Date.now() - dbPingStart;
        dbStatus = 'connected';
      } catch {
        dbStatus = 'unresponsive';
      }
    }

    // 2. AI microservice check (optional / standalone mode until camera integration)
    let aiStatus = 'disabled (standalone matching active)';
    let aiLatencyMs = null;
    const aiUrl = appConfig.fastapiServiceUrl || 'http://localhost:8000';

    if (appConfig.enableExternalAiService) {
      try {
        const aiStart = Date.now();
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 2000);

        const aiRes = await fetch(`${aiUrl}/health`, {
          signal: controller.signal,
          headers: {
            'X-Service-Key': appConfig.internalServiceKey,
          },
        });
        clearTimeout(timeoutId);

        if (aiRes.ok) {
          aiLatencyMs = Date.now() - aiStart;
          aiStatus = 'connected';
        } else {
          aiStatus = `error_${aiRes.status}`;
        }
      } catch {
        aiStatus = 'unreachable';
      }
    }

    // 3. Overall status calculation
    let overallStatus = 'ok';
    let httpStatusCode = 200;

    if (dbStatus !== 'connected') {
      overallStatus = 'unhealthy';
      httpStatusCode = 503;
    } else if (appConfig.enableExternalAiService && aiStatus !== 'connected') {
      overallStatus = 'degraded';
      httpStatusCode = 200;
    } else {
      overallStatus = 'ok';
      httpStatusCode = 200;
    }

    const memory = process.memoryUsage();

    return res.status(httpStatusCode).json({
      status: overallStatus,
      timestamp,
      uptimeSeconds: Math.floor(process.uptime()),
      checkDurationMs: Date.now() - startTime,
      services: {
        database: {
          status: dbStatus,
          latencyMs: dbLatencyMs,
        },
        aiService: {
          status: aiStatus,
          url: aiUrl,
          latencyMs: aiLatencyMs,
        },
      },
      system: {
        nodeVersion: process.version,
        memory: {
          rssMb: Math.round((memory.rss / 1024 / 1024) * 100) / 100,
          heapUsedMb: Math.round((memory.heapUsed / 1024 / 1024) * 100) / 100,
          heapTotalMb: Math.round((memory.heapTotal / 1024 / 1024) * 100) / 100,
        },
      },
    });
  })
);

module.exports = router;
