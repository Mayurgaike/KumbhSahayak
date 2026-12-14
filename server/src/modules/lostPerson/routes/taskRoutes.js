const express = require('express');
const router = express.Router();
const authenticate = require('../../../middleware/authenticate');
const authorizeRole = require('../../../middleware/authorize');
const taskController = require('../controllers/taskController');

router.use(authenticate);

// Super Admin assigns to Admin/Volunteer; Admin assigns to Volunteer
router.post(
  '/',
  authorizeRole('superadmin', 'admin'),
  taskController.createTask
);

// Super Admin, Admin, Volunteer list relevant tasks
router.get(
  '/',
  authorizeRole('superadmin', 'admin', 'volunteer'),
  taskController.listTasks
);

// Update task progress/completion
router.patch(
  '/:id/status',
  authorizeRole('superadmin', 'admin', 'volunteer'),
  taskController.updateTaskStatus
);

module.exports = router;
