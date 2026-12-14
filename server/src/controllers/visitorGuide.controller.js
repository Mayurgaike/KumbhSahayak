const { z } = require('zod');
const asyncHandler = require('../common/utils/asyncHandler');
const { sendSuccess } = require('../common/utils/responseHelper');
const visitorGuideService = require('../services/visitorGuide.service');

const itemSchema = z.object({
  category: z.enum(['hotel', 'temple', 'event', 'transport', 'facility']),
  title: z.string().trim().min(2, 'Title is required').max(180),
  area: z
    .enum(['panchvati', 'trimbak', 'nashik_city', 'nashik_road', 'tapovan', 'ramkund', 'all'])
    .optional()
    .default('panchvati'),
  subtitle: z.string().trim().max(160).optional().default(''),
  description: z.string().trim().max(1000).optional().default(''),
  address: z.string().trim().max(250).optional().default(''),
  latitude: z.union([z.coerce.number().min(-90).max(90), z.literal(''), z.null()]).optional().transform((v) => (v === '' || v === undefined ? null : v)),
  longitude: z.union([z.coerce.number().min(-180).max(180), z.literal(''), z.null()]).optional().transform((v) => (v === '' || v === undefined ? null : v)),
  contactPhone: z.string().trim().max(40).optional().default(''),
  priceRange: z.string().trim().max(80).optional().default(''),
  timings: z.string().trim().max(120).optional().default(''),
  routeNumber: z.string().trim().max(60).optional().default(''),
  stopsSummary: z.string().trim().max(300).optional().default(''),
  eventDate: z.string().trim().max(100).optional().default(''),
  isHighlight: z.boolean().optional().default(false),
});

const getGuideItems = asyncHandler(async (req, res) => {
  const { category, area, q } = req.query;
  const items = await visitorGuideService.listGuideItems({ category, area, search: q });
  return sendSuccess(res, { items });
});

const createGuideItem = asyncHandler(async (req, res) => {
  const parsed = itemSchema.parse(req.body);
  const item = await visitorGuideService.createGuideItem(parsed, req.user);
  return sendSuccess(res, { item }, 201, 'Visitor guide entry created');
});

const updateGuideItem = asyncHandler(async (req, res) => {
  const parsed = itemSchema.partial().parse(req.body);
  const item = await visitorGuideService.updateGuideItem(req.params.id, parsed);
  return sendSuccess(res, { item }, 200, 'Visitor guide entry updated');
});

const deleteGuideItem = asyncHandler(async (req, res) => {
  await visitorGuideService.deleteGuideItem(req.params.id);
  return sendSuccess(res, { deletedId: req.params.id }, 200, 'Visitor guide entry removed');
});

module.exports = {
  getGuideItems,
  createGuideItem,
  updateGuideItem,
  deleteGuideItem,
};
