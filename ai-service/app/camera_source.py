"""
Smart Kumbh Mela Safety Platform — Camera Sighting Source Adapter Stub (Nashik 2027)

CAMERA INTEGRATION ARCHITECTURE NOTE:
Live camera ingestion (CCTV/RTSP/YOLOv8) is not enabled in this phase.
Instead, this adapter standardizes the input contract so any external CCTV edge unit,
drone feed, or checkpoint camera can push sightings directly into the matching pipeline
with ZERO changes required to the case state machine, RBAC, or control room UI.

Input Contract:
{
    "camera_id": "CAM_ZONE_1_GHAT_04",
    "timestamp": "2027-02-15T10:30:00Z",
    "face_crop": "<base64 encoded image or signed photo URL>",
    "embedding": [0.042, -0.128, ... 128 float values ...]
}
"""

import logging
from typing import Dict, Any, List, Optional
from datetime import datetime, timezone

logger = logging.getLogger(__name__)

class CameraSightingSource:
    """
    Pluggable adapter for live camera sightings.
    When live video ingestion is deployed, CCTV frames will be processed at edge nodes
    (or via an RTSP stream worker), yielding face crops and embeddings that feed into
    this adapter without modifying any core business logic.
    """

    def __init__(self, node_backend_url: str = "http://localhost:5000", service_key: Optional[str] = None):
        self.node_backend_url = node_backend_url
        self.service_key = service_key
        logger.info("CameraSightingSource adapter initialized in STUB mode (headless-safe)")

    def validate_sighting_payload(self, payload: Dict[str, Any]) -> bool:
        """
        Validates the strict camera sighting input contract:
        - camera_id: Non-empty string identifier of the camera location
        - timestamp: ISO 8601 UTC timestamp
        - face_crop: Base64 JPEG or photo URL
        - embedding: 128-dimensional float array
        """
        required_fields = ["camera_id", "timestamp", "face_crop", "embedding"]
        for field in required_fields:
            if field not in payload or payload[field] is None:
                logger.error(f"Camera sighting missing required field: {field}")
                return False

        embedding = payload.get("embedding")
        if not isinstance(embedding, list) or len(embedding) != 128:
            logger.error(f"Camera sighting embedding must be a 128D list, got length {len(embedding) if isinstance(embedding, list) else type(embedding)}")
            return False

        return True

    def process_sighting(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        """
        Ingests a verified camera sighting and structures it for the Node.js matching pipeline.
        In production, this submits a matching job with sourceType: 'camera'.
        """
        if not self.validate_sighting_payload(payload):
            raise ValueError("Invalid camera sighting payload contract")

        sighting = {
            "sourceType": "camera",
            "cameraId": payload["camera_id"],
            "timestamp": payload["timestamp"],
            "faceCrop": payload["face_crop"],
            "embedding": payload["embedding"],
            "ingestedAt": datetime.now(timezone.utc).isoformat(),
            "status": "ready_for_matching",
        }

        logger.info(f"Processed camera sighting from camera {payload['camera_id']} at {payload['timestamp']}")
        return sighting
