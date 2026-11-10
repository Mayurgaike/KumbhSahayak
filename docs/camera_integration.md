# Camera Sighting Source Integration Guide (Kumbh Mela 2027)

## Architectural Principle
In the Smart Kumbh Mela Safety Platform, a live camera feed is modeled purely as an independent, pluggable **Sighting Source**. 

Live camera ingestion (CCTV streams, RTSP links, edge YOLOv8 nodes) is purposely decoupled from the case lifecycle. Plug-in integration requires **ZERO modifications** to:
1. The case state machine (`REPORTED -> SEARCHING -> MATCH_PENDING_REVIEW -> ...`)
2. Role-Based Access Control (RBAC) rules
3. Volunteer and Control Room UI dashboards

---

## 1. Input Contract Specification
Any external edge processor (e.g. Jetson Orin at Ram Ghat, mobile police drone, or entry barricade CCTV) posts sightings via HTTP or internal worker to:

`POST /api/v1/sighting-sources/camera` (AI service) or `POST /api/sighting-sources/camera` (Node.js API)

### Header:
```http
X-Service-Key: <INTERNAL_SERVICE_KEY>
Content-Type: application/json
```

### JSON Payload:
```json
{
  "camera_id": "CAM_RAM_GHAT_04",
  "timestamp": "2027-02-15T14:22:10.000Z",
  "face_crop": "/api/photos/6ae76ab2e1e4fceef852cd9c",
  "embedding": [
    -0.0821,
    0.1425,
    ...
    -0.0319
  ]
}
```

### Contract Rules:
- `camera_id` (string, required): Zone-specific camera identifier.
- `timestamp` (ISO 8601 UTC string, required): Exact timestamp when the sighting frame was captured.
- `face_crop` (string, required): Opaque signed photo URL or secure identifier of the detected face thumbnail.
- `embedding` (array of 128 floats, required): 128D biometric face vector computed by dlib/FaceNet.

---

## 2. Ingestion & Matching Lifecycle
```
[Edge Camera / Drone / CCTV]
       │
       ▼ (YOLOv8 Detection + FaceNet Embedding)
[POST /api/v1/sighting-sources/camera]
       │
       ▼ (Validates Contract & S2S Key)
[MatchingJob (jobType: 'camera_sighting', priority: 2)]
       │
       ▼ (Node.js Worker atomic claim)
[FastAPI /api/v1/faces/compare]
       │
       ├─ If Confidence >= 80%: Creates MatchCandidate + emits 'match_pending_review'
       └─ If Confidence 60-79%: Stores weak candidate (visible to Control Room admins only)
```

---

## 3. How to Plug In Camera Hardware Later
1. **Deploy Edge Unit**: Deploy the RTSP edge node running OpenCV/YOLO face detector.
2. **Configure S2S Secret**: Set `INTERNAL_SERVICE_KEY` on the edge unit matching the platform's `.env`.
3. **Dispatch Sightings**: Upon detecting a face in a designated zone, compute the 128D embedding and send `POST /api/v1/sighting-sources/camera`.
4. No backend state changes or database migrations are required.

