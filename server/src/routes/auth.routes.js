const { Router } = require('express');
const validate = require('../middleware/validate');
const authenticate = require('../middleware/authenticate');
const { registerSchema, loginSchema, refreshSchema } = require('../validators/auth.validators');
const authController = require('../controllers/auth.controller');

const router = Router();

// POST /api/auth/register — visitor self-registration (no auth required)
router.post('/register', validate(registerSchema), authController.register);

// POST /api/auth/login — authenticate any user (no auth required)
router.post('/login', validate(loginSchema), authController.login);

// POST /api/auth/refresh — exchange refresh token for new access token (no auth required)
router.post('/refresh', validate(refreshSchema), authController.refresh);

// Profile routes (authenticated)
router.get('/me', authenticate, authController.getProfile);
router.patch('/me', authenticate, authController.updateProfile);
router.patch('/change-password', authenticate, authController.changePassword);

module.exports = router;
