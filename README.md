# Smart Kumbh Mela Platform — Lost Person & Crowd Safety Engine (Nashik 2027)

Production-hardened, high-concurrency civic safety platform engineered for the **Nashik Kumbh Mela 2027** in partnership with the Nashik Municipal Corporation (NMC). Designed to operate under massive pilgrim crowd densities (millions of concurrent attendees across Ramkund, Godavari Aarti, Sadhugram, and Tapovan sectors).

---

## 1. System Architecture

```mermaid
flowchart TD
    subgraph Clients["Clients & Edge Tier"]
        Pilgrim["Pilgrim / Visitor Mobile App\n(QR Wristband & SOS)"]
        VolunteerApp["Volunteer Field App\n(Intake & Handover OTP Desk)"]
        ControlRoom["Control Room Reviewer Dashboard\n(Lock & Match Confirmation)"]
        Cameras["CCTV / Drone Feeds\n(CameraSightingSource Adapter)"]
    end

    subgraph NodeBackend["Node.js / Express Core Service (Port 5000)"]
        Gateway["API Gateway / Rate Limiting\n(X-Correlation-ID & Security Headers)"]
        ModuleRoutes["Lost Person Module\n(/api/lost-person-cases, /matches, /custody)"]
        StateMachine["Pure State Machine\n(Atomic Legal Transitions & Guards)"]
        WorkerPool["Matching Worker Loop\n(Atomic Atomic Job-Claim Query)"]
        OutboxWorker["Notification Outbox Worker\n(Per-Match Idempotency & Backoff)"]
        RetentionWorker["GDPR Retention Worker\n(PII & Biometric Scrubbing)"]
    end

    subgraph AIService["Python FastAPI Vector Microservice (Port 8000)"]
        S2SAuth["X-Service-Key S2S Middleware"]
        QualityCheck["Face Quality Check\n(Single-face, Blur & Lighting)"]
        Extractor["Embedding Extractor\n(128D Face Vector Engine)"]
        Comparator["Vector Similarity Comparator\n(Euclidean Distance & Thresholding)"]
    end

    subgraph DataStorage["Data & State Persistence Tier"]
        MongoDB[("MongoDB Replica Set\n- Partial Unique Indexes\n- Immutable AuditLog\n- CustodyLog Chain\n- SystemConfig Singleton")]
        EncryptedStorage[("Photo Storage\n(EXIF-Stripped Sanitized Storage)")]
    end

    Pilgrim --> Gateway
    VolunteerApp --> Gateway
    ControlRoom --> Gateway
    Cameras --> Extractor

    Gateway --> ModuleRoutes
    ModuleRoutes --> StateMachine
    StateMachine --> MongoDB
    WorkerPool --> S2SAuth
    S2SAuth --> Comparator
    WorkerPool --> MongoDB
    OutboxWorker --> MongoDB
    RetentionWorker --> MongoDB
    RetentionWorker --> EncryptedStorage
```

---

## 2. Lost Person State Machine Transition Graph

Every case state transition is strictly validated through `caseStateMachine.transition(caseDoc, toState, actor, reason)`. Direct modifications to `case.status` are forbidden.

```mermaid
stateDiagram-v2
    [*] --> REPORTED: Lost person registered
    REPORTED --> SEARCHING: Activated by guardian / volunteer
    REPORTED --> CANCELLED: Cancelled before search

    SEARCHING --> ESCALATED: Escalation timeout elapsed (SystemConfig)
    SEARCHING --> MATCH_PENDING_REVIEW: Biometric candidate found (>= 80%)
    SEARCHING --> CANCELLED: Resolved independently

    ESCALATED --> MATCH_PENDING_REVIEW: Candidate found (Escalated cases keep matching)
    ESCALATED --> CANCELLED: Resolved / Cancelled by Super Admin

    MATCH_PENDING_REVIEW --> MATCH_CONFIRMED: Visual verification confirmed by reviewer
    MATCH_PENDING_REVIEW --> SEARCHING: Match rejected by reviewer (Confidence < threshold)
    MATCH_PENDING_REVIEW --> ESCALATED: Review timeout elapsed
    MATCH_PENDING_REVIEW --> CANCELLED: Cancelled

    MATCH_CONFIRMED --> FAMILY_INFORMED: 6-digit Handover OTP generated & SMS sent
    FAMILY_INFORMED --> REUNITED: Handover OTP verified at Reunion Desk (bcrypt checked)

    REUNITED --> [*]: Terminal state (PII scrubbed after retention period)
    CANCELLED --> [*]: Terminal state
```

---

## 3. Declarative RBAC Matrix

Enforced centrally through `server/src/modules/lostPerson/policies/authorize.js`:

| Action / Permission | Visitor (Pilgrim) | Volunteer | Control Room (Admin) | Super Admin |
| :--- | :---: | :---: | :---: | :---: |
| **REPORT_LOST** (Report missing person) | ✅ | ✅ | ✅ | ✅ |
| **REGISTER_FOUND** (Register found individual) | ❌ | ✅ | ✅ | ✅ |
| **SCAN_QR** (Scan wristband token) | ❌ | ✅ | ✅ | ✅ |
| **VIEW_OWN_CASES** | ✅ | ✅ | ✅ | ✅ |
| **VIEW_ALL_CASES** | ❌ | ✅ | ✅ | ✅ |
| **REVIEW_MATCH** (Lock & review candidate) | ❌ | ❌ | ✅ | ✅ |
| **CONFIRM_MATCH** (Confirm visual match) | ❌ | ❌ | ✅ | ✅ |
| **UPDATE_CUSTODY** (Log intake/transfer) | ❌ | ✅ | ✅ | ✅ |
| **VERIFY_HANDOVER** (Verify 6-digit OTP) | ❌ | ✅ | ✅ | ✅ |
| **VIEW_AUDIT_LOGS** (Query audit trail) | ❌ | ❌ | ✅ | ✅ |
| **MANAGE_SYSTEM_CONFIG** (Edit tunables) | ❌ | ❌ | ❌ | ✅ |
| **ANONYMIZE_CASE** (GDPR / Privacy wipe) | ❌ | ❌ | ❌ | ✅ |

---

## 4. Camera Sighting Adapter Integration (Pluggable CCTV / Drone Hardware)

The system features an open-closed adapter pattern (`SightingSource`). Camera systems require **zero changes** to database models or control-room logic:

1. **Payload Contract**:
   ```json
   {
     "camera_id": "RAMKUND_GATE_4_NORTH",
     "timestamp": "2027-04-12T10:15:30Z",
     "face_crop": "data:image/jpeg;base64,...",
     "embedding": [0.045, -0.128, ... 128 float values]
   }
   ```
2. **Adapter Stub**: Located at [`ai-service/app/camera_source.py`](file:///home/shruti/Desktop/kumbhsahayak/KumbhSahayak/ai-service/app/camera_source.py) and [`server/src/modules/lostPerson/sightingSources/CameraSightingSource.js`](file:///home/shruti/Desktop/kumbhsahayak/KumbhSahayak/server/src/modules/lostPerson/sightingSources/CameraSightingSource.js).
3. **Hardware Documentation**: See [`docs/camera_integration.md`](file:///home/shruti/Desktop/kumbhsahayak/KumbhSahayak/docs/camera_integration.md).

---

## 5. Security & Privacy Highlights

- **Tamper-Resistant Opaque QR Wristbands**: Format `<uuidv4>.<hmacSignature>`. Contains zero PII, zero database IDs, signed with dedicated `QR_SIGNING_SECRET`. Rejects token confusion attacks.
- **EXIF Stripping Pipeline**: All uploaded photos pass through `sharp` to wipe GPS coordinates, camera serial numbers, and device metadata before persisting to disk.
- **Short-Lived Signed Photo URLs**: `GET /api/photos/:id?token=<hmacToken>` allows `<img>` tag embedding in browsers while expiring after 5 minutes and restricting access by role.
- **Reviewer Concurrency Lock**: Dual operators in the control room cannot review the same candidate simultaneously; enforced atomically with a 30-second heartbeat.
- **Cryptographic Handover OTP**: 6-digit secure random OTP hashed with `bcrypt`, expires in 2 hours, strictly locks after 3 failed attempts.
- **GDPR / Privacy Anonymisation**: Scrubs names, contact phones, clothing notes, and face embeddings, unlinking physical photo files from disk while preserving aggregate civic metrics (age, gender, zone coordinates) for NMC crowd safety heatmaps.

---

## 6. Verification, Testing & Demo Scripts

### Running Automated Test Suites
```bash
# Node.js Server Test Suite (35 tests: unit, state machine, rbac, rate limits, audit, retention)
cd server
npm test

# Concurrency & Load Stress Test (20 simultaneous idempotent requests, worker race conditions)
npm run test:load

# Python FastAPI Microservice Test Suite (7 tests)
cd ../ai-service
PYTHONPATH=. .venv/bin/pytest
```

### Running the System Integrity Audit
Validates all 6 platform invariants (zero plaintext passphrases, zero duplicate active cases, state invariants, referential integrity, photo storage, opaque QR token format):
```bash
cd server
npm run integrity:check
```

### Running the Live Nashik 2027 Civic Demonstration
Seeds realistic safety infrastructure (Ramkund, Tapovan, Sadhugram, Godavari Aarti) and walks through the entire end-to-end simulation:
```bash
cd server
npm run demo:nashik
```

### OpenAPI Specification
The full OpenAPI 3.0.3 specification is available at [`docs/openapi.yaml`](file:///home/shruti/Desktop/kumbhsahayak/KumbhSahayak/docs/openapi.yaml).

