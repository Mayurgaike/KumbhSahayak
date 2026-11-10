"""
Smart Kumbh Mela Safety Platform — AI Service Constants
Synced with Node.js backend constants (lostPersonConstants.js)
"""

from enum import Enum

class CaseStatus(str, Enum):
    REPORTED = "REPORTED"
    SEARCHING = "SEARCHING"
    MATCH_PENDING_REVIEW = "MATCH_PENDING_REVIEW"
    MATCH_CONFIRMED = "MATCH_CONFIRMED"
    FAMILY_INFORMED = "FAMILY_INFORMED"
    REUNITED = "REUNITED"
    ESCALATED = "ESCALATED"
    CANCELLED = "CANCELLED"

class MatchStatus(str, Enum):
    PENDING_REVIEW = "pending_review"
    CONFIRMED = "confirmed"
    REJECTED = "rejected"

class SightingSourceType(str, Enum):
    FOUND_PERSON = "found_person"
    LOST_REPORT = "lost_report"
    MANUAL_SEARCH = "manual_search"
    QR_SCAN = "qr_scan"
    CAMERA = "camera"

class JobStatus(str, Enum):
    PENDING = "PENDING"
    PROCESSING = "PROCESSING"
    COMPLETED = "COMPLETED"
    FAILED = "FAILED"

class JobType(str, Enum):
    LOST_TO_FOUND = "lost_to_found"
    FOUND_TO_LOST = "found_to_lost"
    MANUAL_PHOTO = "manual_photo"

class Roles(str, Enum):
    VISITOR = "visitor"
    VOLUNTEER = "volunteer"
    ADMIN = "admin"
    SUPERADMIN = "superadmin"

MATCHING_THRESHOLD_HIGH = 80.0
MATCHING_THRESHOLD_LOW = 60.0
ESCALATION_TIMEOUT_MINUTES = 30
RETENTION_DAYS_CLOSED_CASES = 30
MAX_HANDOVER_OTP_ATTEMPTS = 3
HANDOVER_OTP_EXPIRY_MINUTES = 120
REVIEWER_LOCK_TIMEOUT_SECONDS = 30
JOB_LOCK_TIMEOUT_SECONDS = 60
