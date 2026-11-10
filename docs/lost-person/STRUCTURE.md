# Lost Person Module — Architecture & Engineering Specification

## 1. Directory Structure

The Lost Person module follows a **feature-based** modular layout isolated within `server/src/modules/lostPerson/`, with cross-cutting infrastructure residing in `server/src/common/`.

```
server/src/modules/lostPerson/
  ├── models/              Mongoose schemas (LostPersonCase, FoundPerson, MatchCandidate, MatchingJob, etc.)
  ├── routes/              Thin Express routes (path + auth + authorize middleware + controller only)
  ├── controllers/         Thin request parsers (parse params/body, invoke service, call response helper)
  ├── services/            Pure business logic (caseService, matchService, matchingJobService, handoverService, systemConfigService, anonymisationService, auditLogService)
  ├── stateMachine/        Pure transition graph & guard functions (caseStateMachine.js)
  ├── sightingSources/     Pluggable sighting sources (SightingSource, FoundPerson, LostReport, QrScan, Camera)
  ├── workers/             Durable background job workers (matchingWorker.js, notificationOutboxWorker.js, retentionWorker.js)
  ├── validators/          Declarative Zod request schemas
  ├── policies/            Declarative RBAC permission map and authorize(action) middleware
  └── tests/               Unit, integration, concurrency, and load tests

server/src/common/
  ├── errors/              Standard operational AppError class
  ├── utils/               asyncHandler, responseHelper (sendSuccess, sendPaginated, sendError)
  ├── config/              Fail-fast environment config loader with all tunables (appConfig.js)
  └── middleware/          Rate limiters, correlation ID, idempotency
```

---

## 2. Naming Conventions

- **Server JavaScript Files**: camelCase (e.g., `caseService.js`, `matchingWorker.js`, `caseStateMachine.js`).
- **Mongoose Models**: PascalCase (e.g., `LostPersonCase.js`, `MatchCandidate.js`).
- **React Components**: PascalCase (e.g., `StatusBadge.jsx`, `PhotoCompare.jsx`).
- **Constants & Enums**: UPPER_SNAKE_CASE (e.g., `CASE_STATUS.SEARCHING`, `JOB_STATUS.PROCESSING`).
- **No abbreviations**: Use full descriptive names (`familyMemberId`, `candidateId`, `confidenceScore`).

---

## 3. How to Add a New Sighting Source (e.g. CCTV / Drone Hardware)

The module uses an open-closed adapter pattern. Adding a new sighting source requires **ZERO changes** to the case state machine, database models, or control room review flow:

1. **Subclass `SightingSource`**:
   Create a new file in `server/src/modules/lostPerson/sightingSources/`:
   ```javascript
   const SightingSource = require('./SightingSource');
   const { SIGHTING_SOURCE_TYPE } = require('../../../constants/lostPersonConstants');

   class MyNewSightingSource extends SightingSource {
     constructor() {
       super('my_new_source_type');
     }

     async prepareMatching(payload) {
       // Validate contract: extract probe 128D embedding
       // Query active candidates from MongoDB
       return { probeEmbedding, candidates, targetEntity };
     }
   }
   ```
2. **Register in `sightingSources/index.js`**:
   Export the new class.
3. **Dispatch to Matching Engine**:
   Invoke `matchService.processMatchingForSource(new MyNewSightingSource(), payload)` or enqueue a matching job via `matchingJobService.enqueueJob(JOB_TYPE.MY_NEW_SOURCE, payloadId)`.

---

## 4. How to Add a New RBAC Permission

1. **Add Permission to Shared Constants** (`server/src/constants/lostPersonConstants.js`):
   ```javascript
   const PERMISSIONS = Object.freeze({
     ...
     EXPORT_CIVIC_AUDIT_REPORT: 'EXPORT_CIVIC_AUDIT_REPORT',
   });
   ```
2. **Assign to Roles** in `ROLE_PERMISSIONS`:
   ```javascript
   const ROLE_PERMISSIONS = Object.freeze({
     [ROLES.ADMIN]: Object.freeze([
       ...
       PERMISSIONS.EXPORT_CIVIC_AUDIT_REPORT,
     ]),
     [ROLES.SUPERADMIN]: Object.freeze(Object.values(PERMISSIONS)),
   });
   ```
3. **Protect Route in Router**:
   ```javascript
   const authorize = require('../policies/authorize');
   const { PERMISSIONS } = require('../policies/permissions');

   router.get(
     '/reports/civic-audit',
     authenticate,
     authorize(PERMISSIONS.EXPORT_CIVIC_AUDIT_REPORT),
     reportController.exportAuditReport
   );
   ```
4. Run `npm test` to ensure `constants_sync.test.js` passes.

