const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const { Photo } = require('../models');
const { ROLES } = require('../constants/lostPersonConstants');
const {
  verifyPhotoToken,
  generateSignedPhotoUrl,
  createPhotoRecord,
  UPLOADS_DIR,
} = require('../services/photo.service');
const logger = require('../config/logger');

const INTERNAL_KEY = process.env.INTERNAL_SERVICE_KEY || 'kumbh_internal_service_mesh_key_2027';

/**
 * Stream photo with strict authentication, RBAC, and security headers.
 * Supports:
 * 1. Query parameter ?token=<signedToken> (for <img> tags)
 * 2. Header Authorization: Bearer <accessToken>
 * 3. Header X-Service-Key: <internalKey> (for FastAPI service mesh)
 */
async function getPhoto(req, res, next) {
  try {
    const { photoId } = req.params;

    // 1. Locate Photo in Database
    let photo = null;
    if (mongoose.Types.ObjectId.isValid(photoId)) {
      photo = await Photo.findById(photoId);
    }
    if (!photo) {
      photo = await Photo.findOne({ filename: photoId });
    }

    if (!photo) {
      return res.status(404).json({
        error: { code: 'NOT_FOUND', message: 'Photo not found' },
      });
    }

    // 2. Authorize Request
    let authorized = false;
    let actorUserId = null;
    let actorRole = null;

    // Check S2S internal key
    const incomingServiceKey = req.headers['x-service-key'];
    if (incomingServiceKey && incomingServiceKey === INTERNAL_KEY) {
      authorized = true;
      actorRole = 'service';
    }

    // Check query token (for <img src="/api/photos/:id?token=...">)
    if (!authorized && req.query.token) {
      const tokenVerification = verifyPhotoToken(photo._id.toString(), req.query.token);
      if (tokenVerification.valid) {
        actorUserId = tokenVerification.userId;
        actorRole = tokenVerification.userRole;
      } else {
        // Fallback: check if query token is a valid session JWT token
        try {
          const decoded = jwt.verify(req.query.token, process.env.JWT_SECRET || 'your_jwt_secret_here');
          actorUserId = decoded.id;
          actorRole = decoded.role;
        } catch {
          return res.status(401).json({
            error: { code: 'INVALID_TOKEN', message: tokenVerification.error },
          });
        }
      }
    }

    // Check Bearer authorization header
    if (!authorized && !actorUserId && req.headers.authorization?.startsWith('Bearer ')) {
      const bearerToken = req.headers.authorization.split(' ')[1];
      try {
        const decoded = jwt.verify(bearerToken, process.env.JWT_SECRET || 'your_jwt_secret_here');
        actorUserId = decoded.id;
        actorRole = decoded.role;
      } catch (jwtErr) {
        return res.status(401).json({
          error: { code: 'INVALID_TOKEN', message: 'Invalid or expired bearer token' },
        });
      }
    }

    // Check permissions if not already authorized via internal service mesh
    if (!authorized) {
      if (!actorRole) {
        return res.status(401).json({
          error: {
            code: 'UNAUTHORIZED',
            message: 'Authentication required. Provide a valid ?token= query parameter or Authorization Bearer header',
          },
        });
      }

      // SuperAdmin and Admin have unrestricted access to photos
      if ([ROLES.ADMIN, ROLES.SUPERADMIN].includes(actorRole)) {
        authorized = true;
      }
      // Public photos are accessible to all authenticated users
      else if (photo.isPublic) {
        authorized = true;
      }
      // Owner of the photo has access
      else if (photo.ownerId && photo.ownerId.toString() === actorUserId) {
        authorized = true;
      }
      // Access roles check (e.g. volunteer)
      else if (photo.accessRoles && photo.accessRoles.includes(actorRole)) {
        authorized = true;
      }

      if (!authorized) {
        return res.status(403).json({
          error: { code: 'FORBIDDEN', message: 'You do not have permission to view this photo' },
        });
      }
    }

    // 3. Resolve storage file
    const filePath = photo.storagePath && fs.existsSync(photo.storagePath)
      ? photo.storagePath
      : path.join(UPLOADS_DIR, photo.filename);

    if (!fs.existsSync(filePath)) {
      logger.error('Photo metadata exists in DB but file missing from disk', {
        photoId: photo._id,
        filename: photo.filename,
        expectedPath: filePath,
      });
      return res.status(404).json({
        error: { code: 'FILE_NOT_FOUND', message: 'Image file not found on disk' },
      });
    }

    // 4. Send with hardening headers
    res.setHeader('Content-Type', photo.mimeType || 'image/jpeg');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, max-age=900');
    res.setHeader('Content-Security-Policy', "default-src 'none'");
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');

    const fileStream = fs.createReadStream(filePath);
    fileStream.pipe(res);
  } catch (err) {
    next(err);
  }
}

/**
 * Generate a signed photo URL for an authenticated user.
 */
async function getSignedUrl(req, res, next) {
  try {
    const { photoId, ttlSeconds = 900 } = req.body;
    if (!photoId) {
      return res.status(400).json({ error: { code: 'BAD_REQUEST', message: 'photoId is required' } });
    }

    const photo = await Photo.findById(photoId);
    if (!photo) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Photo not found' } });
    }

    // Permission check
    const user = req.user;
    const isOwner = photo.ownerId && photo.ownerId.toString() === user.id;
    const isPrivileged = [ROLES.ADMIN, ROLES.SUPERADMIN].includes(user.role);
    const hasRoleAccess = photo.accessRoles && photo.accessRoles.includes(user.role);

    if (!photo.isPublic && !isOwner && !isPrivileged && !hasRoleAccess) {
      return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Access denied to this photo' } });
    }

    const signedUrl = generateSignedPhotoUrl(photo._id, user.id, user.role, ttlSeconds);

    res.json({
      success: true,
      data: {
        photoId: photo._id,
        signedUrl,
        expiresInSeconds: ttlSeconds,
      },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Upload a photo directly, strip EXIF, and return Photo document + signed URL.
 */
async function uploadPhoto(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({ error: { code: 'NO_FILE', message: 'No photo uploaded' } });
    }

    const { entityType = 'lost_case', entityId = null, isPublic = false } = req.body;

    const photo = await createPhotoRecord({
      filename: req.file.filename,
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
      sizeBytes: req.file.size,
      storagePath: req.file.path,
      ownerId: req.user.id,
      entityType,
      entityId: entityId && mongoose.Types.ObjectId.isValid(entityId) ? entityId : null,
      accessRoles: [ROLES.VOLUNTEER, ROLES.ADMIN, ROLES.SUPERADMIN],
      isPublic: isPublic === true || isPublic === 'true',
    });

    const signedUrl = generateSignedPhotoUrl(photo._id, req.user.id, req.user.role);

    res.status(201).json({
      success: true,
      data: {
        photo,
        signedUrl,
      },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getPhoto,
  getSignedUrl,
  uploadPhoto,
};

