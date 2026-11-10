"""
Smart Kumbh Mela Safety Platform — AI Vector & Computer Vision Microservice (Nashik 2027)
FastAPI implementation with Service-to-Service (S2S) Authentication.
"""

import os
import logging
from typing import List, Dict, Any, Optional
from fastapi import FastAPI, File, UploadFile, Header, HTTPException, Request, Depends, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field
from dotenv import load_dotenv

from .face_matcher import face_engine
from .camera_source import CameraSightingSource

load_dotenv()

# Configure Logging
logging.basicConfig(level=logging.INFO, format="%(asctime)s info: %(message)s")
logger = logging.getLogger("kumbh-ai-service")

INTERNAL_SERVICE_KEY = os.environ.get("INTERNAL_SERVICE_KEY", "kumbh_internal_service_mesh_key_2027")

app = FastAPI(
    title="Smart Kumbh Mela Safety Platform — AI Biometric Engine",
    description="Vector face matching, photo quality inspection, and camera sighting adapter",
    version="2.0.0",
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Pluggable Camera Source Adapter Stub
camera_source_adapter = CameraSightingSource(
    node_backend_url=os.environ.get("NODE_BACKEND_URL", "http://localhost:5000"),
    service_key=INTERNAL_SERVICE_KEY,
)

# --- Service-to-Service (S2S) Auth Middleware ---
EXEMPT_PATHS = {"/health", "/docs", "/redoc", "/openapi.json"}

@app.middleware("http")
async def verify_s2s_auth(request: Request, call_next):
    if request.url.path in EXEMPT_PATHS or request.method == "OPTIONS":
        return await call_next(request)

    service_key = request.headers.get("X-Service-Key")
    if not service_key or service_key != INTERNAL_SERVICE_KEY:
        logger.warning(f"Unauthorized S2S request to {request.url.path} from {request.client.host if request.client else 'unknown'}")
        return JSONResponse(
            status_code=status.HTTP_401_UNAUTHORIZED,
            content={"detail": "Unauthorized: Invalid or missing X-Service-Key header"},
        )

    return await call_next(request)


# --- Pydantic Schemas ---
class CandidateItem(BaseModel):
    id: str
    embedding: List[float]

class CompareRequest(BaseModel):
    probe_embedding: List[float] = Field(..., description="128-dimensional probe face embedding")
    candidates: List[CandidateItem] = Field(..., description="Array of candidates with id and embedding")
    high_threshold: float = Field(80.0, description="High confidence threshold (default 80%)")
    low_threshold: float = Field(60.0, description="Low/weak confidence threshold (default 60%)")

class CameraSightingPayload(BaseModel):
    camera_id: str
    timestamp: str
    face_crop: str
    embedding: List[float]


# --- Routes ---

@app.get("/health")
async def health_check():
    """Health check endpoint for service monitoring."""
    return {
        "status": "ok",
        "service": "kumbh-ai-biometric-engine",
        "version": "2.0.0",
        "active_sighting_sources": ["found_person", "lost_report", "manual_photo", "qr_scan", "camera_stub"],
    }


@app.post("/api/v1/faces/quality-check")
async def quality_check(photo: UploadFile = File(...)):
    """
    Quality inspection endpoint for photo pre-registration and lost person reports.
    Rejects photos with 0 faces, multiple faces, blurriness, or improper illumination.
    """
    try:
        image_bytes = await photo.read()
        if not image_bytes:
            raise HTTPException(status_code=400, detail="Empty photo file provided")

        result = face_engine.assess_quality(image_bytes)
        return result
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error during face quality inspection: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to inspect photo quality: {str(e)}")


@app.post("/api/v1/faces/extract-embeddings")
async def extract_embeddings(photo: UploadFile = File(...)):
    """
    Extracts 128-dimensional biometric face embeddings from a single person's photo.
    """
    try:
        image_bytes = await photo.read()
        if not image_bytes:
            raise HTTPException(status_code=400, detail="Empty photo file provided")

        embedding = face_engine.extract_embedding(image_bytes)
        if embedding is None:
            raise HTTPException(status_code=422, detail="No face detected or could not extract embeddings")

        return {
            "success": True,
            "embedding": embedding,
            "dimensions": len(embedding),
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error extracting embedding: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to extract face embedding: {str(e)}")


@app.post("/api/v1/faces/compare")
async def compare_faces(payload: CompareRequest):
    """
    Compares a probe face vector against a set of candidate vectors.
    Returns ranked candidates with calibrated confidence scores and band classification.
    """
    try:
        candidate_dicts = [{"id": c.id, "embedding": c.embedding} for c in payload.candidates]
        matches = face_engine.compare_embeddings(
            probe_embedding=payload.probe_embedding,
            candidates=candidate_dicts,
            high_threshold=payload.high_threshold,
            low_threshold=payload.low_threshold,
        )

        return {
            "total_candidates": len(payload.candidates),
            "match_count": len(matches),
            "matches": matches,
        }
    except Exception as e:
        logger.error(f"Error comparing faces: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to compare face vectors: {str(e)}")


@app.post("/api/v1/sighting-sources/camera")
async def ingest_camera_sighting(payload: CameraSightingPayload):
    """
    Pluggable camera sighting source endpoint.
    Accepts standardized sighting contracts from edge CCTV nodes without modifying case state machines.
    """
    try:
        payload_data = payload.model_dump() if hasattr(payload, 'model_dump') else payload.dict()
        processed = camera_source_adapter.process_sighting(payload_data)
        return {
            "success": True,
            "message": "Camera sighting ingested successfully into pipeline",
            "sighting": processed,
        }
    except ValueError as val_err:
        raise HTTPException(status_code=400, detail=str(val_err))
    except Exception as e:
        logger.error(f"Error ingesting camera sighting: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to process camera sighting: {str(e)}")
