/**
 * Emergency Broadcast Alert Controller
 */

const { z } = require('zod');
const { isValidObjectId } = require('mongoose');
const alertService = require('../services/alertService');
const { sendSuccess } = require('../../../common/utils/responseHelper');
const asyncHandler = require('../../../common/utils/asyncHandler');

const broadcastSchema = z.object({
  title: z.string().trim().min(1, 'Alert title is required').max(160),
  message: z.string().trim().min(1, 'Alert instructions are required').max(1000),
  severity: z.enum(['warning', 'critical', 'evacuation']).optional().default('critical'),
  zoneId: z
    .string()
    .optional()
    .nullable()
    .refine((val) => !val || isValidObjectId(val), { message: 'Invalid zone ID' }),
  playSiren: z.boolean().optional().default(true),
  durationMinutes: z.coerce.number().min(5).max(1440).optional().default(60),
});

const sendBroadcast = asyncHandler(async (req, res) => {
  const parsed = broadcastSchema.parse(req.body);
  const broadcast = await alertService.createEmergencyBroadcast(parsed, req.user);
  return sendSuccess(res, broadcast, 201, 'Emergency siren alert dispatched to visitors');
});

const getActiveBroadcasts = asyncHandler(async (req, res) => {
  const broadcasts = await alertService.listActiveBroadcasts();
  return sendSuccess(res, { broadcasts });
});

const getHistoryBroadcasts = asyncHandler(async (req, res) => {
  const broadcasts = await alertService.listRecentBroadcasts();
  return sendSuccess(res, { broadcasts });
});

const stopBroadcast = asyncHandler(async (req, res) => {
  const updated = await alertService.deactivateBroadcast(req.params.id, req.user);
  return sendSuccess(res, updated, 200, 'Emergency broadcast stopped');
});

const getMyNotifications = asyncHandler(async (req, res) => {
  const notifications = await alertService.getUserNotifications(req.user);
  return sendSuccess(res, { notifications });
});

module.exports = {
  sendBroadcast,
  getActiveBroadcasts,
  getHistoryBroadcasts,
  stopBroadcast,
  getMyNotifications,
};
