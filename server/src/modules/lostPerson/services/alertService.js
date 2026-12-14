/**
 * Emergency Broadcast Alert Service
 * Allows management roles (Super Admin, Zone Admin, Volunteer) to trigger
 * sound/siren emergency notifications to Pilgrims/Visitors.
 */

const { EmergencyBroadcast, Zone, AssignedTask, Emergency, NotificationOutbox } = require('../../../models');
const AppError = require('../../../common/errors/AppError');
const { getIO } = require('../../../sockets');
const logger = require('../../../config/logger');

async function createEmergencyBroadcast(payload, actor) {
  const { title, message, severity, zoneId, playSiren = true, durationMinutes = 60 } = payload;

  let zoneName = 'All Mela Sectors';
  if (zoneId) {
    const zone = await Zone.findById(zoneId).select('name');
    if (!zone) {
      throw AppError.notFound('Selected zone not found');
    }
    zoneName = zone.name;
  }

  const expiresAt = new Date(Date.now() + Number(durationMinutes || 60) * 60 * 1000);

  const broadcast = await EmergencyBroadcast.create({
    title: title.trim(),
    message: message.trim(),
    severity: severity || 'critical',
    zoneId: zoneId || null,
    playSiren: Boolean(playSiren),
    issuedBy: actor.id,
    issuedByRole: actor.role,
    isActive: true,
    expiresAt,
  });

  const populated = await EmergencyBroadcast.findById(broadcast._id)
    .populate('zoneId', 'name')
    .populate('issuedBy', 'name role');

  const socketPayload = {
    _id: populated._id,
    title: populated.title,
    message: populated.message,
    severity: populated.severity,
    zoneId: populated.zoneId?._id || null,
    zoneName,
    playSiren: populated.playSiren,
    issuedById: actor.id,
    issuedByName: populated.issuedBy?.name || 'Control Room',
    issuedByRole: populated.issuedByRole,
    createdAt: populated.createdAt,
  };

  try {
    const io = getIO();
    // Broadcast to visitors room and all connected clients
    io.to('visitors').emit('emergency:broadcast', socketPayload);
    io.emit('emergency:broadcast', socketPayload);
  } catch (socketErr) {
    logger.warn('Socket emit skipped for emergency:broadcast', { error: socketErr.message });
  }

  logger.warn('Management emergency broadcast issued', {
    broadcastId: populated._id,
    issuedBy: actor.id,
    role: actor.role,
    severity: populated.severity,
    zoneName,
  });

  return populated;
}

async function listActiveBroadcasts() {
  const now = new Date();
  return EmergencyBroadcast.find({
    isActive: true,
    expiresAt: { $gt: now },
  })
    .populate('zoneId', 'name')
    .populate('issuedBy', 'name role')
    .sort({ createdAt: -1 })
    .limit(20);
}

async function listRecentBroadcasts() {
  return EmergencyBroadcast.find({})
    .populate('zoneId', 'name')
    .populate('issuedBy', 'name role')
    .sort({ createdAt: -1 })
    .limit(30);
}

async function deactivateBroadcast(broadcastId, actor) {
  const doc = await EmergencyBroadcast.findById(broadcastId);
  if (!doc) {
    throw AppError.notFound('Emergency broadcast not found');
  }

  doc.isActive = false;
  await doc.save();

  try {
    const io = getIO();
    io.emit('emergency:cleared', { broadcastId: doc._id, clearedBy: actor.id });
  } catch (socketErr) {
    logger.warn('Socket emit skipped for emergency:cleared', { error: socketErr.message });
  }

  return doc;
}

async function getUserNotifications(actor) {
  const items = [];
  const now = new Date();

  const broadcasts = await EmergencyBroadcast.find({
    isActive: true,
    expiresAt: { $gt: now },
  })
    .populate('zoneId', 'name')
    .populate('issuedBy', 'name role')
    .sort({ createdAt: -1 })
    .limit(10);

  for (const b of broadcasts) {
    items.push({
      id: `broadcast_${b._id}`,
      type: 'emergency',
      title: b.title,
      message: `${b.message} (${b.zoneId?.name || 'All Sectors'})`,
      timestamp: b.createdAt,
      link: actor.role === 'visitor' ? '/visitor' : '/public/status',
    });
  }

  if (actor.role === 'visitor') {
    const outboxAlerts = await NotificationOutbox.find({
      recipientUserId: actor.id,
      channel: 'in_app',
    })
      .sort({ createdAt: -1 })
      .limit(10);

    for (const o of outboxAlerts) {
      items.push({
        id: `outbox_${o._id}`,
        type: 'match',
        title: 'Lost Person Match Update',
        message: o.payload?.message || 'Match confirmed for your missing report.',
        timestamp: o.createdAt,
        link: '/visitor',
      });
    }
  } else {
    const tasks = await AssignedTask.find({
      assignedTo: actor.id,
      status: { $ne: 'completed' },
    })
      .populate('assignedBy', 'name')
      .sort({ createdAt: -1 })
      .limit(10);

    for (const t of tasks) {
      items.push({
        id: `task_${t._id}`,
        type: 'task',
        title: `Task: ${t.title}`,
        message: `Assigned by ${t.assignedBy?.name || 'Supervisor'} • Priority: ${t.priority}`,
        timestamp: t.createdAt,
        link: actor.role === 'volunteer' ? '/volunteer/tasks' : '/admin/tasks',
      });
    }

    const sosQuery = { status: 'open' };
    if (actor.role !== 'superadmin' && actor.zoneId) {
      sosQuery.zoneId = actor.zoneId;
    }
    const openSos = await Emergency.find(sosQuery)
      .populate('zoneId', 'name')
      .sort({ createdAt: -1 })
      .limit(10);

    for (const s of openSos) {
      items.push({
        id: `sos_${s._id}`,
        type: 'sos',
        title: `${s.type.toUpperCase()} SOS Alert`,
        message: `Active emergency at ${s.zoneId?.name || 'Sector'}`,
        timestamp: s.createdAt,
        link: actor.role === 'volunteer' ? '/volunteer/sos' : '/admin/sos',
      });
    }
  }

  items.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  return items.slice(0, 25);
}

module.exports = {
  createEmergencyBroadcast,
  listActiveBroadcasts,
  listRecentBroadcasts,
  deactivateBroadcast,
  getUserNotifications,
};
