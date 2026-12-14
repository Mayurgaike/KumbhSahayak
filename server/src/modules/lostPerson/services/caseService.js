/**
 * Case Management Service
 * Business logic for lost person reporting, querying, and case cancellation.
 */

const { LostPersonCase, FamilyMember, Photo, MatchCandidate, FoundPerson } = require('../../../models');
const {
  CASE_STATUS,
  ACTIVE_CASE_STATUSES,
  JOB_TYPE,
  ERROR_CODES,
  ROLES,
  SOCKET_EVENTS,
  MATCH_STATUS,
  CUSTODY_ACTION,
} = require('../../../constants/lostPersonConstants');
const { transition } = require('../stateMachine/caseStateMachine');
const { enqueueJob } = require('./matchingJobService');
const { recordCustodyAction } = require('./custodyService');
const { createPhotoRecord } = require('../../../services/photo.service');
const config = require('../../../common/config/appConfig');
const AppError = require('../../../common/errors/AppError');
const logger = require('../../../config/logger');
const { getIO } = require('../../../sockets');

/**
 * Creates and raises a new lost person case.
 * Enforces partial unique active case checks and idempotency.
 *
 * @param {object} payload
 * @param {object} user - Authenticated user
 * @param {object} [file] - Uploaded sanitized photo
 * @returns {Promise<import('mongoose').Document>}
 */
async function createCase(payload, user, file = null) {
  const {
    familyMemberId,
    name,
    age,
    gender,
    clothingDescription,
    contactPhone,
    lastSeenLocationDescription,
    latitude,
    longitude,
    idempotencyKey,
  } = payload;

  let member = null;
  let photoId = null;
  let faceEmbeddings = [];

  // 1. If linking to pre-registered family member
  if (familyMemberId) {
    member = await FamilyMember.findById(familyMemberId);
    if (!member) {
      throw AppError.notFound('Pre-registered family member not found');
    }

    // Check partial unique constraint: only 1 active case allowed per person
    const existingActiveCase = await LostPersonCase.findOne({
      familyMemberId: member._id,
      status: { $in: ACTIVE_CASE_STATUSES },
    });

    if (existingActiveCase) {
      throw AppError.conflict(
        'An active lost person case already exists for this family member.',
        ERROR_CODES.CASE_ALREADY_ACTIVE,
        { existingCaseId: existingActiveCase._id, status: existingActiveCase.status }
      );
    }

    if (member.photoId) {
      photoId = member.photoId;
    }
    if (member.faceEmbeddings && member.faceEmbeddings.length > 0) {
      faceEmbeddings = member.faceEmbeddings;
    }
  }

  // 2. Handle photo upload if provided
  if (file) {
    const photoDoc = await createPhotoRecord({
      filename: file.filename,
      originalName: file.originalname,
      mimeType: file.mimetype,
      sizeBytes: file.size,
      storagePath: file.path,
      ownerId: user.id,
      entityType: 'lost_case',
      accessRoles: [ROLES.VOLUNTEER, ROLES.ADMIN, ROLES.SUPERADMIN],
      isPublic: false,
    });
    photoId = photoDoc._id;
  }

  // 3. Create Case record
  const caseData = {
    familyMemberId: member ? member._id : null,
    raisedBy: user.id,
    name: name || member?.name || 'Unknown',
    age: age !== undefined ? age : member?.age || null,
    gender: gender || member?.gender || 'other',
    clothingDescription: clothingDescription || null,
    contactPhone: contactPhone || member?.guardianContact || user.phone || null,
    photoId,
    referenceImage: photoId ? `/api/photos/${photoId}` : null,
    faceEmbeddings,
    idempotencyKey: idempotencyKey || null,
    status: CASE_STATUS.REPORTED,
    lastSeenLocation: {
      type: 'Point',
      coordinates: [
        longitude !== undefined ? longitude : 73.785,
        latitude !== undefined ? latitude : 19.998,
      ],
      description: lastSeenLocationDescription || null,
    },
    lastSeenTime: new Date(),
  };

  const lostCase = await LostPersonCase.create(caseData);

  // 4. Automatically transition: REPORTED -> SEARCHING
  const actor = { id: user.id, role: user.role };
  await transition(lostCase, CASE_STATUS.SEARCHING, actor, 'Case registered and moved to active search');

  // 5. Enqueue durable matching job for active matching
  await enqueueJob(JOB_TYPE.LOST_TO_FOUND, lostCase._id, 10, 'case');

  // 6. Real-time broadcast
  try {
    const io = getIO();
    io.to('control_room').emit(SOCKET_EVENTS.CASE_CREATED, {
      caseId: lostCase._id,
      name: lostCase.name,
      status: lostCase.status,
      raisedBy: user.id,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    logger.warn('Socket emit error for case:created', { error: err.message });
  }

  return lostCase;
}

/**
 * Retrieves a single case by ID with RBAC check.
 *
 * @param {string|import('mongoose').Types.ObjectId} caseId
 * @param {object} user
 * @returns {Promise<import('mongoose').Document>}
 */
async function getCaseById(caseId, user) {
  const caseDoc = await LostPersonCase.findById(caseId)
    .populate('familyMemberId', 'name age gender guardianName guardianContact address medicalNotes')
    .populate('photoId', 'filename mimeType sizeBytes isPublic');

  if (!caseDoc) {
    throw AppError.notFound('Lost person case not found');
  }

  // Visitors may only view cases they raised
  if (user.role === ROLES.VISITOR && caseDoc.raisedBy.toString() !== user.id) {
    throw AppError.forbidden('You do not have permission to view this case');
  }

  return caseDoc;
}

/**
 * Lists cases with filtering and pagination.
 *
 * @param {object} filter
 * @param {object} pagination - { page, limit }
 * @param {object} user
 * @returns {Promise<{ cases: Array<import('mongoose').Document>, total: number }>}
 */
async function listCases(filter = {}, pagination = {}, user) {
  const page = Math.max(1, parseInt(pagination.page, 10) || config.pagination.defaultPage);
  const limit = Math.min(
    config.pagination.maxLimit,
    Math.max(1, parseInt(pagination.limit, 10) || config.pagination.defaultLimit)
  );
  const skip = (page - 1) * limit;

  const query = {};

  // Role scoping: Visitors see only their own cases
  if (user.role === ROLES.VISITOR) {
    query.raisedBy = user.id;
  }

  if (filter.status === 'active') {
    query.status = { $in: ACTIVE_CASE_STATUSES };
  } else if (filter.status) {
    query.status = filter.status;
  }
  if (filter.search) {
    query.name = { $regex: filter.search, $options: 'i' };
  }

  const [cases, total] = await Promise.all([
    LostPersonCase.find(query)
      .populate('familyMemberId', 'name age gender guardianContact photoUrl photoId')
      .populate('photoId', '_id filename')
      .populate('matchedZone', 'name code')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    LostPersonCase.countDocuments(query),
  ]);

  return { cases, total, page, limit };
}

/**
 * Cancels a case with a mandatory reason.
 *
 * @param {string|import('mongoose').Types.ObjectId} caseId
 * @param {string} reason
 * @param {object} actor - { id, role }
 * @returns {Promise<import('mongoose').Document>}
 */
async function cancelCase(caseId, reason, actor) {
  const caseDoc = await LostPersonCase.findById(caseId);
  if (!caseDoc) {
    throw AppError.notFound('Lost person case not found');
  }

  // Permission check: Visitors can only cancel cases they raised
  if (actor.role === ROLES.VISITOR && caseDoc.raisedBy.toString() !== actor.id) {
    throw AppError.forbidden('You can only cancel cases that you raised');
  }

  caseDoc.cancellationReason = reason;
  await transition(caseDoc, CASE_STATUS.CANCELLED, actor, reason);

  return caseDoc;
}

/**
 * Transitions case from MATCH_CONFIRMED to FAMILY_INFORMED upon notification dispatch.
 *
 * @param {string|import('mongoose').Types.ObjectId} caseId
 * @param {object} actor
 * @returns {Promise<import('mongoose').Document>}
 */
async function markFamilyInformed(caseId, actor) {
  const caseDoc = await LostPersonCase.findById(caseId);
  if (!caseDoc) {
    throw AppError.notFound('Lost person case not found');
  }

  await transition(
    caseDoc,
    CASE_STATUS.FAMILY_INFORMED,
    actor,
    'Family informed via in-app alert and SMS'
  );

  return caseDoc;
}

/**
 * Marks an active lost person case as found and reunited through legal state transitions.
 *
 * @param {string|import('mongoose').Types.ObjectId} caseId
 * @param {string} reason
 * @param {object} actor - { id, role }
 * @returns {Promise<import('mongoose').Document>}
 */
async function resolveCaseFound(caseId, reason, actor) {
  const caseDoc = await LostPersonCase.findById(caseId);
  if (!caseDoc) {
    throw AppError.notFound('Lost person case not found');
  }

  if (caseDoc.status === CASE_STATUS.REUNITED || caseDoc.status === CASE_STATUS.CANCELLED) {
    throw AppError.badRequest(`Case is already closed with status "${caseDoc.status}"`, ERROR_CODES.INVALID_TRANSITION);
  }

  const note = reason || 'Confirmed found and reunited by field volunteer/officer';

  if (caseDoc.status === CASE_STATUS.REPORTED) {
    await transition(caseDoc, CASE_STATUS.SEARCHING, actor, note);
  }
  if (caseDoc.status === CASE_STATUS.SEARCHING || caseDoc.status === CASE_STATUS.ESCALATED) {
    await transition(caseDoc, CASE_STATUS.MATCH_PENDING_REVIEW, actor, note);
  }
  if (caseDoc.status === CASE_STATUS.MATCH_PENDING_REVIEW) {
    await transition(caseDoc, CASE_STATUS.MATCH_CONFIRMED, actor, note);
  }
  if (caseDoc.status === CASE_STATUS.MATCH_CONFIRMED) {
    await transition(caseDoc, CASE_STATUS.FAMILY_INFORMED, actor, note);
  }

  caseDoc.reunitedAt = new Date();
  await transition(caseDoc, CASE_STATUS.REUNITED, actor, note);

  const confirmedMatch = await MatchCandidate.findOne({
    caseId: caseDoc._id,
    status: MATCH_STATUS.CONFIRMED,
  });

  if (confirmedMatch?.foundPersonId) {
    await FoundPerson.findByIdAndUpdate(confirmedMatch.foundPersonId, {
      status: 'handed_over',
    });

    await recordCustodyAction({
      caseId: caseDoc._id,
      foundPersonId: confirmedMatch.foundPersonId,
      handlerId: actor.id,
      custodyLocation: 'Help Desk / Field Reunion',
      action: CUSTODY_ACTION.REUNION,
      notes: note,
    });
  }

  return caseDoc;
}

module.exports = {
  createCase,
  getCaseById,
  listCases,
  cancelCase,
  markFamilyInformed,
  resolveCaseFound,
};

