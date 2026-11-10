require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const http = require('http');
const express = require('express');
const mongoose = require('mongoose');

const { connectDB } = require('../src/config/db');
const { correlationIdMiddleware, getCorrelationId } = require('../src/common/middleware/correlationId');
const healthRoutes = require('../src/routes/health.routes');
const metricsRoutes = require('../src/routes/metrics.routes');
const { LostPersonCase, MatchingJob } = require('../src/models');
const { CASE_STATUS, JOB_STATUS } = require('../src/constants/lostPersonConstants');

function setupTestApp() {
  const app = express();
  app.use(correlationIdMiddleware);
  app.use(express.json());

  // Test route to verify getCorrelationId() inside execution context
  app.get('/test-correlation', (req, res) => {
    const asyncContextCid = getCorrelationId();
    res.json({
      reqCid: req.correlationId,
      asyncContextCid,
    });
  });

  app.use('/api/health', healthRoutes);
  app.use('/api/metrics', metricsRoutes);

  const server = http.createServer(app);
  return new Promise((resolve) => {
    server.listen(0, () => {
      const port = server.address().port;
      resolve({
        server,
        baseUrl: `http://127.0.0.1:${port}`,
      });
    });
  });
}

test('Task 9.1: Correlation ID propagation and header assignment', async (t) => {
  const { server, baseUrl } = await setupTestApp();

  try {
    // 1. Request without X-Correlation-ID should have one generated
    const resNoHeader = await fetch(`${baseUrl}/test-correlation`);
    assert.equal(resNoHeader.status, 200);
    const generatedCid = resNoHeader.headers.get('x-correlation-id');
    assert.ok(generatedCid, 'Must return X-Correlation-ID header');

    const bodyNoHeader = await resNoHeader.json();
    assert.equal(bodyNoHeader.reqCid, generatedCid);
    assert.equal(bodyNoHeader.asyncContextCid, generatedCid, 'AsyncLocalStorage must match req.correlationId');

    // 2. Request with explicit X-Correlation-ID should be propagated
    const customCid = 'nashik-pilot-correlation-id-999';
    const resWithHeader = await fetch(`${baseUrl}/test-correlation`, {
      headers: { 'X-Correlation-ID': customCid },
    });
    assert.equal(resWithHeader.status, 200);
    assert.equal(resWithHeader.headers.get('x-correlation-id'), customCid);

    const bodyWithHeader = await resWithHeader.json();
    assert.equal(bodyWithHeader.reqCid, customCid);
    assert.equal(bodyWithHeader.asyncContextCid, customCid);
  } finally {
    server.close();
  }
});

test('Task 9.2: Health Check Endpoint (/api/health)', async (t) => {
  await connectDB();
  const { server, baseUrl } = await setupTestApp();

  try {
    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.ok([200, 503].includes(healthRes.status));

    const body = await healthRes.json();
    assert.ok(['ok', 'degraded', 'unhealthy'].includes(body.status));
    assert.ok(body.timestamp);
    assert.ok(typeof body.uptimeSeconds === 'number');
    assert.ok(body.services);
    assert.equal(body.services.database.status, 'connected');
    assert.ok(typeof body.services.database.latencyMs === 'number');
    assert.ok(body.services.aiService);
    assert.ok(body.system.memory.heapUsedMb > 0);
  } finally {
    server.close();
    await mongoose.connection.close();
  }
});

test('Task 9.3: Metrics Endpoint (/api/metrics)', async (t) => {
  await connectDB();
  const { server, baseUrl } = await setupTestApp();

  const dummyUser = new mongoose.Types.ObjectId();

  // Create a test case and a test matching job
  const testCase = await LostPersonCase.create({
    raisedBy: dummyUser,
    name: 'Metrics Test Person',
    contactPhone: '9876543210',
    status: CASE_STATUS.SEARCHING,
  });

  const testJob = await MatchingJob.create({
    jobType: 'lost_to_found',
    targetId: testCase._id,
    targetType: 'case',
    status: JOB_STATUS.PENDING,
  });

  try {
    // 1. JSON metrics test
    const jsonRes = await fetch(`${baseUrl}/api/metrics`);
    assert.equal(jsonRes.status, 200);
    const body = await jsonRes.json();
    assert.equal(body.success, true);
    assert.ok(body.data.cases.active >= 1);
    assert.ok(body.data.matchingQueue.pending >= 1);
    assert.ok(body.data.matchingQueue.depth >= 1);
    assert.ok(typeof body.data.system.uptimeSeconds === 'number');

    // 2. Prometheus format test (?format=prometheus)
    const promRes = await fetch(`${baseUrl}/api/metrics?format=prometheus`);
    assert.equal(promRes.status, 200);
    assert.ok(promRes.headers.get('content-type').includes('text/plain'));
    const promText = await promRes.text();
    assert.ok(promText.includes('kumbh_active_cases_count'));
    assert.ok(promText.includes('kumbh_matching_queue_depth'));
  } finally {
    await LostPersonCase.deleteOne({ _id: testCase._id });
    await MatchingJob.deleteOne({ _id: testJob._id });
    server.close();
    await mongoose.connection.close();
  }
});

test('Task 9.4: OpenAPI 3.0 Specification Validation', async (t) => {
  const openApiPath = path.resolve(__dirname, '../../docs/openapi.yaml');
  assert.ok(fs.existsSync(openApiPath), 'docs/openapi.yaml must exist');

  const content = fs.readFileSync(openApiPath, 'utf-8');
  assert.ok(content.length > 500, 'OpenAPI file should be populated');

  // Verify key contract tags and routes are documented
  assert.ok(content.includes('openapi: 3.0.3'));
  assert.ok(content.includes('/health:'));
  assert.ok(content.includes('/metrics:'));
  assert.ok(content.includes('/lost-person-cases:'));
  assert.ok(content.includes('/matches:'));
  assert.ok(content.includes('/admin/config:'));
  assert.ok(content.includes('/admin/audit-logs:'));
  assert.ok(content.includes('/admin/cases/{id}/anonymize:'));
  assert.ok(content.includes('BearerAuth:'));
  assert.ok(content.includes('ServiceKeyAuth:'));
});

