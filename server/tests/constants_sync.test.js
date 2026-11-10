const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const serverConstants = require('../src/constants/lostPersonConstants');

test('Shared Constants Sync: Server, Client, and AI Service must not diverge', (t) => {
  // 1. Read Client file
  const clientConstantsPath = path.resolve(__dirname, '../../client/src/constants/lostPersonConstants.js');
  assert.ok(fs.existsSync(clientConstantsPath), 'Client constants file must exist');
  const clientFileContent = fs.readFileSync(clientConstantsPath, 'utf8');

  // Verify every server CASE_STATUS exists in client
  for (const [key, val] of Object.entries(serverConstants.CASE_STATUS)) {
    assert.ok(
      clientFileContent.includes(`${key}: '${val}'`),
      `Client constants missing CASE_STATUS.${key}: '${val}'`
    );
  }

  // Verify every server ROLES exists in client
  for (const [key, val] of Object.entries(serverConstants.ROLES)) {
    assert.ok(
      clientFileContent.includes(`${key}: '${val}'`),
      `Client constants missing ROLES.${key}: '${val}'`
    );
  }

  // Verify every server SIGHTING_SOURCE_TYPE exists in client
  for (const [key, val] of Object.entries(serverConstants.SIGHTING_SOURCE_TYPE)) {
    assert.ok(
      clientFileContent.includes(`${key}: '${val}'`),
      `Client constants missing SIGHTING_SOURCE_TYPE.${key}: '${val}'`
    );
  }

  // 2. Read Python AI Service constants
  const pyConstantsPath = path.resolve(__dirname, '../../ai-service/app/constants.py');
  assert.ok(fs.existsSync(pyConstantsPath), 'AI service constants file must exist');
  const pyFileContent = fs.readFileSync(pyConstantsPath, 'utf8');

  // Verify every server CASE_STATUS exists in Python enum
  for (const [key, val] of Object.entries(serverConstants.CASE_STATUS)) {
    assert.ok(
      pyFileContent.includes(`${key} = "${val}"`),
      `AI Service constants missing CaseStatus.${key} = "${val}"`
    );
  }

  // Verify every server SIGHTING_SOURCE_TYPE exists in Python enum
  for (const [key, val] of Object.entries(serverConstants.SIGHTING_SOURCE_TYPE)) {
    assert.ok(
      pyFileContent.includes(`${key} = "${val}"`),
      `AI Service constants missing SightingSourceType.${key} = "${val}"`
    );
  }
});

