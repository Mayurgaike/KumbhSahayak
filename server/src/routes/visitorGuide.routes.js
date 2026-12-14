const { Router } = require('express');
const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');
const visitorGuideController = require('../controllers/visitorGuide.controller');

const router = Router();

router.use(authenticate);

// All logged-in users (visitors, volunteers, admins, superadmins) can browse the guide
router.get('/', visitorGuideController.getGuideItems);

// Admin & SuperAdmin dynamic CMS controls
router.post('/', authorize('admin', 'superadmin'), visitorGuideController.createGuideItem);
router.patch('/:id', authorize('admin', 'superadmin'), visitorGuideController.updateGuideItem);
router.delete('/:id', authorize('admin', 'superadmin'), visitorGuideController.deleteGuideItem);

module.exports = router;
