/**
 * Oversight Controller (Thin request handler for Admin & Super Admin hierarchy views)
 */

const { z } = require('zod');
const { isValidObjectId } = require('mongoose');
const oversightService = require('../services/oversightService');
const { sendSuccess } = require('../../../common/utils/responseHelper');
const asyncHandler = require('../../../common/utils/asyncHandler');

const createAdminSchema = z.object({
  name: z.string().trim().min(2, 'Admin name must be at least 2 characters'),
  phone: z
    .string()
    .trim()
    .min(10, 'Phone number must be at least 10 digits')
    .regex(/^\+?[0-9]+$/, 'Phone must contain digits and optional leading +'),
  email: z.string().email('Invalid email address').optional().or(z.literal('')),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  zoneId: z.string().refine((val) => isValidObjectId(val), { message: 'Valid zone is required' }),
  department: z.enum(['medical', 'police', 'general']).optional(),
});

const statusToggleSchema = z.object({
  isActive: z.boolean(),
});

const getAdminOverview = asyncHandler(async (req, res) => {
  const data = await oversightService.getAdminOverview(req.user, req.query.zoneId || null);
  return sendSuccess(res, data);
});

const getVolunteerDetail = asyncHandler(async (req, res) => {
  const data = await oversightService.getVolunteerDetail(req.params.id, req.user);
  return sendSuccess(res, data);
});

const getSuperAdminOverview = asyncHandler(async (req, res) => {
  const data = await oversightService.getSuperAdminOverview(req.user);
  return sendSuccess(res, data);
});

const getAdminDetail = asyncHandler(async (req, res) => {
  const data = await oversightService.getAdminDetail(req.params.id);
  return sendSuccess(res, data);
});

const createZoneAdmin = asyncHandler(async (req, res) => {
  const parsed = createAdminSchema.parse(req.body);
  const admin = await oversightService.createZoneAdmin(parsed, req.user);
  return sendSuccess(res, admin, 201, 'Zone Admin provisioned successfully');
});

const updateAdminStatus = asyncHandler(async (req, res) => {
  const { isActive } = statusToggleSchema.parse(req.body);
  const result = await oversightService.setUserActiveStatus(req.params.id, 'admin', isActive, req.user);
  return sendSuccess(res, result, 200, `Admin ${isActive ? 'activated' : 'deactivated'}`);
});

const updateVolunteerStatus = asyncHandler(async (req, res) => {
  const { isActive } = statusToggleSchema.parse(req.body);
  const result = await oversightService.setUserActiveStatus(req.params.id, 'volunteer', isActive, req.user);
  return sendSuccess(res, result, 200, `Volunteer ${isActive ? 'activated' : 'deactivated'}`);
});

module.exports = {
  getAdminOverview,
  getVolunteerDetail,
  getSuperAdminOverview,
  getAdminDetail,
  createZoneAdmin,
  updateAdminStatus,
  updateVolunteerStatus,
};
