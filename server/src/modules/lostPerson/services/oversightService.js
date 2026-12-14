/**
 * Oversight & Authority Service
 * Provides hierarchical performance, work history, and governance views for Zone Admins and Super Admins.
 */

const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const {
  User,
  Zone,
  ScanLog,
  FoundPerson,
  CustodyLog,
  MatchCandidate,
  LostPersonCase,
  Emergency,
  VolunteerReport,
  AuditLog,
  AssignedTask,
} = require('../../../models');
const { CASE_STATUS, MATCH_STATUS, ROLES } = require('../../../constants/lostPersonConstants');
const AppError = require('../../../common/errors/AppError');

const SALT_ROUNDS = 10;

/**
 * Aggregates operational metrics for a list of user ObjectIds.
 */
async function buildUserMetricsMap(userIds) {
  const objectIds = userIds
    .filter(Boolean)
    .map((id) => (typeof id === 'string' ? new mongoose.Types.ObjectId(id) : id));

  const map = new Map();
  for (const id of objectIds) {
    map.set(id.toString(), {
      qrScansTotal: 0,
      qrScansSuccess: 0,
      foundPersonsRegistered: 0,
      custodyActions: 0,
      matchesConfirmed: 0,
      matchesRejected: 0,
      casesSolved: 0,
      sosClaimed: 0,
      sosSolved: 0,
      tasksAssigned: 0,
      tasksCompleted: 0,
      misconductReportsOpen: 0,
      misconductReportsTotal: 0,
    });
  }

  if (objectIds.length === 0) return map;

  const [scanAgg, foundAgg, custodyAgg, matchAgg, caseSolvedAgg, sosAgg, reportAgg, taskAgg] = await Promise.all([
    ScanLog.aggregate([
      { $match: { scannedBy: { $in: objectIds } } },
      {
        $group: {
          _id: '$scannedBy',
          total: { $sum: 1 },
          success: { $sum: { $cond: [{ $eq: ['$status', 'success'] }, 1, 0] } },
        },
      },
    ]),
    FoundPerson.aggregate([
      { $match: { reportedBy: { $in: objectIds } } },
      { $group: { _id: '$reportedBy', count: { $sum: 1 } } },
    ]),
    CustodyLog.aggregate([
      { $match: { handlerId: { $in: objectIds } } },
      { $group: { _id: '$handlerId', count: { $sum: 1 } } },
    ]),
    MatchCandidate.aggregate([
      { $match: { reviewedBy: { $in: objectIds } } },
      {
        $group: {
          _id: '$reviewedBy',
          confirmed: { $sum: { $cond: [{ $eq: ['$status', MATCH_STATUS.CONFIRMED] }, 1, 0] } },
          rejected: { $sum: { $cond: [{ $eq: ['$status', MATCH_STATUS.REJECTED] }, 1, 0] } },
        },
      },
    ]),
    AuditLog.aggregate([
      { $match: { actorId: { $in: objectIds }, toState: CASE_STATUS.REUNITED } },
      { $group: { _id: '$actorId', count: { $sum: 1 } } },
    ]),
    Emergency.aggregate([
      { $match: { assignedTo: { $in: objectIds } } },
      {
        $group: {
          _id: '$assignedTo',
          claimed: { $sum: 1 },
          solved: { $sum: { $cond: [{ $eq: ['$status', 'resolved'] }, 1, 0] } },
        },
      },
    ]),
    VolunteerReport.aggregate([
      { $match: { reportedVolunteerId: { $in: objectIds } } },
      {
        $group: {
          _id: '$reportedVolunteerId',
          total: { $sum: 1 },
          open: { $sum: { $cond: [{ $eq: ['$status', 'open'] }, 1, 0] } },
        },
      },
    ]),
    AssignedTask.aggregate([
      { $match: { assignedTo: { $in: objectIds } } },
      {
        $group: {
          _id: '$assignedTo',
          total: { $sum: 1 },
          completed: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } },
        },
      },
    ]),
  ]);

  for (const r of scanAgg) {
    const entry = map.get(r._id.toString());
    if (entry) {
      entry.qrScansTotal = r.total;
      entry.qrScansSuccess = r.success;
    }
  }
  for (const r of foundAgg) {
    const entry = map.get(r._id.toString());
    if (entry) entry.foundPersonsRegistered = r.count;
  }
  for (const r of custodyAgg) {
    const entry = map.get(r._id.toString());
    if (entry) entry.custodyActions = r.count;
  }
  for (const r of matchAgg) {
    const entry = map.get(r._id.toString());
    if (entry) {
      entry.matchesConfirmed = r.confirmed;
      entry.matchesRejected = r.rejected;
    }
  }
  for (const r of caseSolvedAgg) {
    const entry = map.get(r._id.toString());
    if (entry) entry.casesSolved = r.count;
  }
  for (const r of sosAgg) {
    const entry = map.get(r._id.toString());
    if (entry) {
      entry.sosClaimed = r.claimed;
      entry.sosSolved = r.solved;
    }
  }
  for (const r of reportAgg) {
    const entry = map.get(r._id.toString());
    if (entry) {
      entry.misconductReportsTotal = r.total;
      entry.misconductReportsOpen = r.open;
    }
  }
  for (const r of taskAgg) {
    const entry = map.get(r._id.toString());
    if (entry) {
      entry.tasksAssigned = r.total;
      entry.tasksCompleted = r.completed;
    }
  }

  return map;
}

/**
 * Zone Admin Overview: lists volunteers under the admin (their zone or created by them) and all volunteer work.
 */
async function getAdminOverview(actor, requestedZoneId = null) {
  const effectiveZoneId = actor.role === ROLES.SUPERADMIN ? requestedZoneId : actor.zoneId;

  const volunteerQuery = { role: ROLES.VOLUNTEER };
  if (effectiveZoneId) {
    volunteerQuery.$or = [{ zoneId: effectiveZoneId }, { createdBy: actor.id }];
  } else if (actor.role === ROLES.ADMIN) {
    volunteerQuery.createdBy = actor.id;
  }

  const [volunteers, zoneDoc] = await Promise.all([
    User.find(volunteerQuery)
      .populate('zoneId', 'name')
      .populate('createdBy', 'name role')
      .sort({ createdAt: -1 }),
    effectiveZoneId ? Zone.findById(effectiveZoneId).select('name') : null,
  ]);

  const volunteerIds = volunteers.map((v) => v._id);
  const metricsMap = await buildUserMetricsMap(volunteerIds);

  const volunteerRecords = volunteers.map((v) => {
    const metrics = metricsMap.get(v._id.toString()) || {};
    const totalActions =
      (metrics.qrScansTotal || 0) +
      (metrics.foundPersonsRegistered || 0) +
      (metrics.matchesConfirmed || 0) +
      (metrics.casesSolved || 0) +
      (metrics.sosClaimed || 0);

    return {
      _id: v._id,
      name: v.name,
      phone: v.phone,
      email: v.email || null,
      department: v.department,
      isActive: v.isActive !== false,
      zone: v.zoneId ? { _id: v.zoneId._id, name: v.zoneId.name } : null,
      createdBy: v.createdBy ? { _id: v.createdBy._id, name: v.createdBy.name, role: v.createdBy.role } : null,
      createdAt: v.createdAt,
      metrics: { ...metrics, totalActions },
    };
  });

  // Recent work done across these volunteers & zone
  const [recentScans, recentFound, recentSos, reports, recentCaseActions] = await Promise.all([
    volunteerIds.length
      ? ScanLog.find({ scannedBy: { $in: volunteerIds } })
          .populate('scannedBy', 'name phone')
          .populate('familyMemberId', 'name age')
          .sort({ timestamp: -1 })
          .limit(15)
      : [],
    volunteerIds.length
      ? FoundPerson.find({ reportedBy: { $in: volunteerIds } })
          .populate('reportedBy', 'name')
          .populate('currentCustodyPoint', 'name')
          .sort({ createdAt: -1 })
          .limit(15)
      : [],
    effectiveZoneId
      ? Emergency.find({ zoneId: effectiveZoneId })
          .populate('raisedBy', 'name phone')
          .populate('assignedTo', 'name')
          .populate('zoneId', 'name')
          .sort({ createdAt: -1 })
          .limit(15)
      : [],
    volunteerIds.length
      ? VolunteerReport.find({ reportedVolunteerId: { $in: volunteerIds } })
          .populate('reportedVolunteerId', 'name phone')
          .populate('reportedBy', 'name')
          .sort({ createdAt: -1 })
          .limit(20)
      : [],
    volunteerIds.length
      ? AuditLog.find({ actorId: { $in: volunteerIds } })
          .populate('actorId', 'name role')
          .sort({ timestamp: -1 })
          .limit(20)
      : [],
  ]);

  const summary = {
    zoneName: zoneDoc?.name || (actor.role === ROLES.SUPERADMIN ? 'All Zones' : 'Unassigned Zone'),
    totalVolunteers: volunteerRecords.length,
    activeVolunteers: volunteerRecords.filter((v) => v.isActive).length,
    totalQrScans: volunteerRecords.reduce((acc, v) => acc + v.metrics.qrScansTotal, 0),
    totalFoundRegistered: volunteerRecords.reduce((acc, v) => acc + v.metrics.foundPersonsRegistered, 0),
    totalCasesSolved: volunteerRecords.reduce((acc, v) => acc + v.metrics.casesSolved, 0),
    totalSosSolved: volunteerRecords.reduce((acc, v) => acc + v.metrics.sosSolved, 0),
    openReports: volunteerRecords.reduce((acc, v) => acc + v.metrics.misconductReportsOpen, 0),
  };

  return {
    summary,
    volunteers: volunteerRecords,
    recentScans,
    recentFound,
    recentSos,
    reports,
    recentCaseActions,
  };
}

/**
 * Full individual Volunteer drill-down record.
 */
async function getVolunteerDetail(volunteerId, actor) {
  const volunteer = await User.findById(volunteerId)
    .populate('zoneId', 'name')
    .populate('createdBy', 'name phone role');

  if (!volunteer || volunteer.role !== ROLES.VOLUNTEER) {
    throw AppError.notFound('Volunteer record not found');
  }

  if (actor.role === ROLES.ADMIN) {
    const sameZone = volunteer.zoneId && String(volunteer.zoneId._id) === String(actor.zoneId);
    const createdByAdmin = volunteer.createdBy && String(volunteer.createdBy._id) === String(actor.id);
    if (!sameZone && !createdByAdmin) {
      throw AppError.forbidden('Access denied: volunteer belongs to a different zone');
    }
  }

  const metricsMap = await buildUserMetricsMap([volunteer._id]);
  const metrics = metricsMap.get(volunteer._id.toString());

  const [scanLogs, foundPersons, custodyLogs, reviewedMatches, sosHandled, reports, auditActions] = await Promise.all([
    ScanLog.find({ scannedBy: volunteer._id })
      .populate('familyMemberId', 'name age')
      .sort({ timestamp: -1 })
      .limit(25),
    FoundPerson.find({ reportedBy: volunteer._id })
      .populate('currentCustodyPoint', 'name')
      .sort({ createdAt: -1 })
      .limit(25),
    CustodyLog.find({ handlerId: volunteer._id })
      .populate('zoneId', 'name')
      .sort({ timestamp: -1 })
      .limit(25),
    MatchCandidate.find({ reviewedBy: volunteer._id })
      .populate('caseId', 'name status age')
      .sort({ reviewedAt: -1 })
      .limit(25),
    Emergency.find({ assignedTo: volunteer._id })
      .populate('zoneId', 'name')
      .populate('raisedBy', 'name phone')
      .sort({ createdAt: -1 })
      .limit(25),
    VolunteerReport.find({ reportedVolunteerId: volunteer._id })
      .populate('reportedBy', 'name phone')
      .sort({ createdAt: -1 }),
    AuditLog.find({ actorId: volunteer._id })
      .sort({ timestamp: -1 })
      .limit(30),
  ]);

  return {
    volunteer: {
      _id: volunteer._id,
      name: volunteer.name,
      phone: volunteer.phone,
      email: volunteer.email || null,
      department: volunteer.department,
      isActive: volunteer.isActive !== false,
      zone: volunteer.zoneId ? { _id: volunteer.zoneId._id, name: volunteer.zoneId.name } : null,
      createdBy: volunteer.createdBy,
      createdAt: volunteer.createdAt,
    },
    metrics,
    records: {
      scanLogs,
      foundPersons,
      custodyLogs,
      reviewedMatches,
      sosHandled,
      reports,
      auditActions,
    },
  };
}

/**
 * Super Admin Global Oversight: all Admins created under Super Admin, their zones, volunteers, and solved work.
 */
async function getSuperAdminOverview(superAdminActor) {
  const [admins, volunteers, zones, totalCases, reunitedCases, activeCases, totalSos, resolvedSos, openReports] =
    await Promise.all([
      User.find({ role: ROLES.ADMIN })
        .populate('zoneId', 'name')
        .populate('createdBy', 'name phone role')
        .sort({ createdAt: -1 }),
      User.find({ role: ROLES.VOLUNTEER })
        .populate('zoneId', 'name')
        .populate('createdBy', 'name role')
        .sort({ createdAt: -1 }),
      Zone.find({}).select('name zoneAdminId').sort({ name: 1 }),
      LostPersonCase.countDocuments({}),
      LostPersonCase.countDocuments({ status: CASE_STATUS.REUNITED }),
      LostPersonCase.countDocuments({ status: { $nin: [CASE_STATUS.REUNITED, CASE_STATUS.CANCELLED] } }),
      Emergency.countDocuments({}),
      Emergency.countDocuments({ status: 'resolved' }),
      VolunteerReport.countDocuments({ status: 'open' }),
    ]);

  const allStaffIds = [...admins.map((a) => a._id), ...volunteers.map((v) => v._id)];
  const metricsMap = await buildUserMetricsMap(allStaffIds);

  const adminRecords = admins.map((admin) => {
    const adminZoneId = admin.zoneId?._id?.toString() || null;
    const teamVolunteers = volunteers.filter((v) => {
      const vZoneId = v.zoneId?._id?.toString() || null;
      const vCreatorId = v.createdBy?._id?.toString() || null;
      return (adminZoneId && vZoneId === adminZoneId) || vCreatorId === admin._id.toString();
    });

    const ownMetrics = metricsMap.get(admin._id.toString()) || {};

    const teamStats = teamVolunteers.reduce(
      (acc, v) => {
        const vm = metricsMap.get(v._id.toString()) || {};
        acc.qrScans += vm.qrScansTotal || 0;
        acc.foundPersons += vm.foundPersonsRegistered || 0;
        acc.casesSolved += vm.casesSolved || 0;
        acc.sosSolved += vm.sosSolved || 0;
        acc.matchesConfirmed += vm.matchesConfirmed || 0;
        acc.openReports += vm.misconductReportsOpen || 0;
        return acc;
      },
      { qrScans: 0, foundPersons: 0, casesSolved: 0, sosSolved: 0, matchesConfirmed: 0, openReports: 0 }
    );

    const createdByThisSuperAdmin =
      Boolean(admin.createdBy?._id) && admin.createdBy._id.toString() === superAdminActor.id.toString();

    return {
      _id: admin._id,
      name: admin.name,
      phone: admin.phone,
      email: admin.email || null,
      department: admin.department,
      isActive: admin.isActive !== false,
      zone: admin.zoneId ? { _id: admin.zoneId._id, name: admin.zoneId.name } : null,
      createdBy: admin.createdBy || null,
      createdByMe: createdByThisSuperAdmin,
      createdAt: admin.createdAt,
      volunteerCount: teamVolunteers.length,
      volunteersPreview: teamVolunteers.slice(0, 4).map((v) => ({ _id: v._id, name: v.name, isActive: v.isActive !== false })),
      ownMetrics,
      teamStats,
      totalWorkDone:
        (ownMetrics.casesSolved || 0) +
        (ownMetrics.matchesConfirmed || 0) +
        (ownMetrics.sosSolved || 0) +
        teamStats.casesSolved +
        teamStats.foundPersons +
        teamStats.sosSolved +
        teamStats.qrScans,
    };
  });

  const volunteerSummaries = volunteers.map((v) => ({
    _id: v._id,
    name: v.name,
    phone: v.phone,
    department: v.department,
    isActive: v.isActive !== false,
    zone: v.zoneId ? { _id: v.zoneId._id, name: v.zoneId.name } : null,
    createdBy: v.createdBy || null,
    metrics: metricsMap.get(v._id.toString()) || {},
  }));

  return {
    summary: {
      totalAdmins: adminRecords.length,
      createdUnderMe: adminRecords.filter((a) => a.createdByMe).length,
      totalVolunteers: volunteers.length,
      totalZones: zones.length,
      totalCases,
      casesSolved: reunitedCases,
      activeCases,
      totalSos,
      sosSolved,
      openReports,
    },
    admins: adminRecords,
    volunteers: volunteerSummaries,
    zones,
  };
}

/**
 * Full drill-down record of a single Admin, their volunteers, and all solved queries/records.
 */
async function getAdminDetail(adminId) {
  const admin = await User.findById(adminId)
    .populate('zoneId', 'name')
    .populate('createdBy', 'name phone role');

  if (!admin || admin.role !== ROLES.ADMIN) {
    throw AppError.notFound('Zone Admin not found');
  }

  const volunteerQuery = { role: ROLES.VOLUNTEER };
  if (admin.zoneId?._id) {
    volunteerQuery.$or = [{ zoneId: admin.zoneId._id }, { createdBy: admin._id }];
  } else {
    volunteerQuery.createdBy = admin._id;
  }

  const teamVolunteers = await User.find(volunteerQuery).populate('zoneId', 'name').sort({ createdAt: -1 });
  const ids = [admin._id, ...teamVolunteers.map((v) => v._id)];
  const metricsMap = await buildUserMetricsMap(ids);

  const [adminActions, adminMatches, zoneEmergencies, zoneCases, teamReports] = await Promise.all([
    AuditLog.find({ actorId: admin._id }).sort({ timestamp: -1 }).limit(30),
    MatchCandidate.find({ reviewedBy: admin._id })
      .populate('caseId', 'name status age')
      .sort({ reviewedAt: -1 })
      .limit(20),
    admin.zoneId?._id
      ? Emergency.find({ zoneId: admin.zoneId._id })
          .populate('raisedBy', 'name phone')
          .populate('assignedTo', 'name')
          .sort({ createdAt: -1 })
          .limit(25)
      : [],
    admin.zoneId?._id
      ? LostPersonCase.find({ matchedZone: admin.zoneId._id })
          .select('name age gender status createdAt reunitedAt')
          .sort({ createdAt: -1 })
          .limit(25)
      : [],
    teamVolunteers.length
      ? VolunteerReport.find({ reportedVolunteerId: { $in: teamVolunteers.map((v) => v._id) } })
          .populate('reportedVolunteerId', 'name phone')
          .populate('reportedBy', 'name')
          .sort({ createdAt: -1 })
      : [],
  ]);

  return {
    admin: {
      _id: admin._id,
      name: admin.name,
      phone: admin.phone,
      email: admin.email || null,
      department: admin.department,
      isActive: admin.isActive !== false,
      zone: admin.zoneId ? { _id: admin.zoneId._id, name: admin.zoneId.name } : null,
      createdBy: admin.createdBy || null,
      createdAt: admin.createdAt,
      metrics: metricsMap.get(admin._id.toString()),
    },
    volunteers: teamVolunteers.map((v) => ({
      _id: v._id,
      name: v.name,
      phone: v.phone,
      department: v.department,
      isActive: v.isActive !== false,
      zone: v.zoneId ? { _id: v.zoneId._id, name: v.zoneId.name } : null,
      createdAt: v.createdAt,
      metrics: metricsMap.get(v._id.toString()),
    })),
    records: {
      adminActions,
      adminMatches,
      zoneEmergencies,
      zoneCases,
      teamReports,
    },
  };
}

/**
 * Super Admin creates a Zone Admin under their authority.
 */
async function createZoneAdmin(payload, superAdminActor) {
  const { name, phone, email, password, zoneId, department } = payload;

  const zone = await Zone.findById(zoneId);
  if (!zone) {
    throw AppError.notFound('Selected zone not found');
  }

  const existingPhone = await User.findOne({ phone: phone.trim() });
  if (existingPhone) {
    throw AppError.conflict('Phone number already registered');
  }

  if (email && email.trim()) {
    const existingEmail = await User.findOne({ email: email.trim().toLowerCase() });
    if (existingEmail) {
      throw AppError.conflict('Email address already registered');
    }
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  const newAdmin = await User.create({
    role: ROLES.ADMIN,
    name: name.trim(),
    phone: phone.trim(),
    email: email && email.trim() ? email.trim().toLowerCase() : undefined,
    passwordHash,
    zoneId: zone._id,
    department: department || 'general',
    createdBy: superAdminActor.id,
    isActive: true,
  });

  if (!zone.zoneAdminId) {
    zone.zoneAdminId = newAdmin._id;
    await zone.save();
  }

  return {
    _id: newAdmin._id,
    name: newAdmin.name,
    phone: newAdmin.phone,
    email: newAdmin.email || null,
    role: newAdmin.role,
    department: newAdmin.department,
    zone: { _id: zone._id, name: zone.name },
    createdBy: superAdminActor.id,
  };
}

/**
 * Toggles active/inactive status for an Admin or Volunteer.
 */
async function setUserActiveStatus(targetUserId, expectedRole, isActive, actor) {
  const user = await User.findById(targetUserId);
  if (!user || user.role !== expectedRole) {
    throw AppError.notFound(`${expectedRole} account not found`);
  }

  if (actor.role === ROLES.ADMIN && expectedRole === ROLES.VOLUNTEER) {
    const sameZone = user.zoneId && String(user.zoneId) === String(actor.zoneId);
    const createdByAdmin = user.createdBy && String(user.createdBy) === String(actor.id);
    if (!sameZone && !createdByAdmin) {
      throw AppError.forbidden('You can only manage volunteers assigned to your zone');
    }
  }

  user.isActive = Boolean(isActive);
  await user.save();

  return {
    _id: user._id,
    name: user.name,
    role: user.role,
    isActive: user.isActive,
  };
}

module.exports = {
  getAdminOverview,
  getVolunteerDetail,
  getSuperAdminOverview,
  getAdminDetail,
  createZoneAdmin,
  setUserActiveStatus,
};
