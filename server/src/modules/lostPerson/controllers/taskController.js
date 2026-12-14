/**
 * Task Assignment Controller
 */

const { z } = require('zod');
const { isValidObjectId } = require('mongoose');
const taskService = require('../services/taskService');
const { sendSuccess } = require('../../../common/utils/responseHelper');
const asyncHandler = require('../../../common/utils/asyncHandler');

const createTaskSchema = z.object({
  title: z.string().trim().min(3, 'Task title must be at least 3 characters').max(200),
  description: z.string().trim().max(2000).optional(),
  priority: z.enum(['low', 'medium', 'high', 'critical']).optional().default('medium'),
  assignedTo: z.string().refine((val) => isValidObjectId(val), { message: 'Valid assignee ID is required' }),
  dueAt: z.string().optional().nullable(),
});

const updateTaskStatusSchema = z.object({
  status: z.enum(['pending', 'in_progress', 'completed']),
  completionNotes: z.string().trim().max(1000).optional(),
});

const createTask = asyncHandler(async (req, res) => {
  const parsed = createTaskSchema.parse(req.body);
  const task = await taskService.createTask(parsed, req.user);
  return sendSuccess(res, task, 201, 'Task assigned successfully');
});

const listTasks = asyncHandler(async (req, res) => {
  const tasks = await taskService.listTasks(
    {
      status: req.query.status,
      assignedTo: req.query.assignedTo,
      scope: req.query.scope,
    },
    req.user
  );
  return sendSuccess(res, { tasks });
});

const updateTaskStatus = asyncHandler(async (req, res) => {
  const parsed = updateTaskStatusSchema.parse(req.body);
  const updated = await taskService.updateTaskStatus(req.params.id, parsed, req.user);
  return sendSuccess(res, updated, 200, 'Task status updated');
});

module.exports = {
  createTask,
  listTasks,
  updateTaskStatus,
};
