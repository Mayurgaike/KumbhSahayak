/**
 * Task Assignment Service
 * Enables Super Admins to assign tasks to Admins/Volunteers,
 * and Zone Admins to assign tasks to Volunteers in their zone.
 */

const { AssignedTask, User } = require('../../../models');
const { ROLES } = require('../../../constants/lostPersonConstants');
const AppError = require('../../../common/errors/AppError');
const { getIO } = require('../../../sockets');
const logger = require('../../../config/logger');

/**
 * Assigns a new task following authority hierarchy rules.
 */
async function createTask(payload, actor) {
  const { title, description, priority, assignedTo, dueAt } = payload;

  const targetUser = await User.findById(assignedTo).select('name phone role zoneId createdBy isActive');
  if (!targetUser) {
    throw AppError.notFound('Target assignee user not found');
  }

  if (targetUser.isActive === false) {
    throw AppError.badRequest('Cannot assign task to a deactivated user');
  }

  // Enforce hierarchical delegation rules
  if (actor.role === ROLES.SUPERADMIN) {
    if (![ROLES.ADMIN, ROLES.VOLUNTEER].includes(targetUser.role)) {
      throw AppError.badRequest('Super Admin can assign tasks only to Admins or Volunteers');
    }
  } else if (actor.role === ROLES.ADMIN) {
    if (targetUser.role !== ROLES.VOLUNTEER) {
      throw AppError.forbidden('Zone Admins can assign tasks only to Volunteers');
    }
    const sameZone = targetUser.zoneId && actor.zoneId && String(targetUser.zoneId) === String(actor.zoneId);
    const createdByAdmin = targetUser.createdBy && String(targetUser.createdBy) === String(actor.id);
    if (!sameZone && !createdByAdmin) {
      throw AppError.forbidden('You can only assign tasks to volunteers working under your zone');
    }
  } else {
    throw AppError.forbidden('Only Super Admins and Admins can assign tasks');
  }

  const task = await AssignedTask.create({
    title: title.trim(),
    description: description ? description.trim() : '',
    priority: priority || 'medium',
    status: 'pending',
    assignedTo: targetUser._id,
    assignedBy: actor.id,
    zoneId: targetUser.zoneId || actor.zoneId || null,
    dueAt: dueAt ? new Date(dueAt) : null,
  });

  const populated = await AssignedTask.findById(task._id)
    .populate('assignedTo', 'name phone role zoneId')
    .populate('assignedBy', 'name phone role')
    .populate('zoneId', 'name');

  // Notify assignee via Socket.IO
  try {
    const io = getIO();
    io.to(`user:${targetUser._id.toString()}`).emit('task:assigned', {
      task: populated,
      timestamp: new Date().toISOString(),
    });
  } catch (socketErr) {
    logger.warn('Socket emit skipped for task:assigned', { error: socketErr.message });
  }

  return populated;
}

/**
 * Lists tasks visible to the authenticated user based on role.
 */
async function listTasks(filter = {}, actor) {
  const query = {};

  if (actor.role === ROLES.VOLUNTEER) {
    query.assignedTo = actor.id;
  } else if (actor.role === ROLES.ADMIN) {
    const scopeOr = [{ assignedBy: actor.id }, { assignedTo: actor.id }];
    if (actor.zoneId) {
      scopeOr.push({ zoneId: actor.zoneId });
    }
    query.$or = scopeOr;
  } else if (actor.role !== ROLES.SUPERADMIN) {
    throw AppError.forbidden('Visitors cannot view management tasks');
  }

  if (filter.status) query.status = filter.status;
  if (filter.assignedTo) query.assignedTo = filter.assignedTo;
  if (filter.scope === 'mine') query.assignedTo = actor.id;
  if (filter.scope === 'delegated') query.assignedBy = actor.id;

  const tasks = await AssignedTask.find(query)
    .populate('assignedTo', 'name phone role zoneId')
    .populate('assignedBy', 'name phone role')
    .populate('zoneId', 'name')
    .sort({ createdAt: -1 })
    .limit(100);

  return tasks;
}

/**
 * Updates a task status (pending -> in_progress -> completed).
 */
async function updateTaskStatus(taskId, { status, completionNotes }, actor) {
  const task = await AssignedTask.findById(taskId);
  if (!task) {
    throw AppError.notFound('Task not found');
  }

  const isAssignee = String(task.assignedTo) === String(actor.id);
  const isAssignor = String(task.assignedBy) === String(actor.id);
  const isSuperAdmin = actor.role === ROLES.SUPERADMIN;

  if (!isAssignee && !isAssignor && !isSuperAdmin) {
    throw AppError.forbidden('You do not have permission to update this task');
  }

  task.status = status;
  if (completionNotes !== undefined) {
    task.completionNotes = completionNotes ? completionNotes.trim() : null;
  }
  if (status === 'completed') {
    task.completedAt = new Date();
  } else {
    task.completedAt = null;
  }

  await task.save();

  return AssignedTask.findById(task._id)
    .populate('assignedTo', 'name phone role zoneId')
    .populate('assignedBy', 'name phone role')
    .populate('zoneId', 'name');
}

module.exports = {
  createTask,
  listTasks,
  updateTaskStatus,
};
