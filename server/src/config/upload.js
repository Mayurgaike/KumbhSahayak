const multer = require('multer');
const { stripExifAndSave } = require('../services/photo.service');

const memoryUpload = multer({
  storage: multer.memoryStorage(),
  fileFilter: (req, file, cb) => {
    const allowedMimeTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (allowedMimeTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      const err = new Error('Invalid file type. Only JPEG, PNG, and WebP are allowed.');
      err.code = 'INVALID_FILE_TYPE';
      cb(err, false);
    }
  },
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
});

async function sanitizeMiddleware(req, res, next) {
  try {
    if (!req.file && (!req.files || (Array.isArray(req.files) && req.files.length === 0))) {
      return next();
    }

    const processFile = async (f) => {
      const sanitized = await stripExifAndSave(f.buffer, f.originalname, f.mimetype);
      f.filename = sanitized.filename;
      f.path = sanitized.storagePath;
      f.size = sanitized.sizeBytes;
      f.width = sanitized.width;
      f.height = sanitized.height;
      delete f.buffer; // Free memory immediately
      return f;
    };

    if (req.file) {
      await processFile(req.file);
      return next();
    }

    if (req.files) {
      if (Array.isArray(req.files)) {
        await Promise.all(req.files.map(processFile));
      } else if (typeof req.files === 'object') {
        const filePromises = [];
        for (const field of Object.keys(req.files)) {
          for (const f of req.files[field]) {
            filePromises.push(processFile(f));
          }
        }
        await Promise.all(filePromises);
      }
      return next();
    }

    next();
  } catch (err) {
    next(err);
  }
}

function composeUpload(multerMiddleware) {
  return (req, res, next) => {
    multerMiddleware(req, res, (err) => {
      if (err) {
        if (!err.statusCode) err.statusCode = 400;
        return next(err);
      }
      sanitizeMiddleware(req, res, next);
    });
  };
}

const upload = {
  single: (fieldName) => composeUpload(memoryUpload.single(fieldName)),
  array: (fieldName, maxCount) => composeUpload(memoryUpload.array(fieldName, maxCount)),
  fields: (fields) => composeUpload(memoryUpload.fields(fields)),
  none: () => memoryUpload.none(),
};

module.exports = upload;
module.exports.sanitizeMiddleware = sanitizeMiddleware;
