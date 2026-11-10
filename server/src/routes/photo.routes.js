const express = require('express');
const router = express.Router();
const authenticate = require('../middleware/authenticate');
const upload = require('../config/upload');
const photoController = require('../controllers/photo.controller');

// Stream photo (authenticated via query ?token=, Bearer header, or X-Service-Key)
router.get('/:photoId', photoController.getPhoto);

// Generate fresh signed URL (requires user auth)
router.post('/signed-url', authenticate, photoController.getSignedUrl);

// Upload photo with EXIF stripping and create Photo record
router.post('/upload', authenticate, upload.single('photo'), photoController.uploadPhoto);

module.exports = router;

