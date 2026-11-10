/**
 * Found Person Registry Service
 * Handles registration, custody intake, and transfer of unaccompanied individuals.
 */

const { FoundPerson, Photo, MatchCandidate, LostPersonCase } = require('../../../models');
const {
  CUSTODY_ACTION,
  JOB_TYPE,
  ROLES,
  ACTIVE_CASE_STATUSES,
} = require('../../../constants/lostPersonConstants');
const { recordCustodyAction } = require('./custodyService');
const { enqueueJob } = require('./matchingJobService');
const { createPhotoRecord } = require('../../../services/photo.service');
const config = require('../../../common/config/appConfig');
const AppError = require('../../../common/errors/AppError');
const logger = require('../../../config/logger');

/**
 * Registers an unaccompanied found person and initializes custody tracking.
 *
 * @param {object} payload
 * @param {object} volunteer - Reporting volunteer or officer
 * @param {object} [file] - Sanitized photo file
 * @returns {Promise<import('mongoose').Document>}
 */
async function registerFoundPerson(payload, volunteer, file = null) {
  const {
    estimatedAge,
    gender,
    description,
    currentCustodyPoint,
    locationDescription,
    latitude,
    longitude,
  } = payload;

  let photoId = null;

  if (file) {
    const photoDoc = await createPhotoRecord({
      filename: file.filename,
      originalName: file.originalname,
      mimeType: file.mimetype,
      sizeBytes: file.size,
      storagePath: file.path,
      ownerId: volunteer.id,
      entityType: 'found_person',
      accessRoles: [ROLES.VOLUNTEER, ROLES.ADMIN, ROLES.SUPERADMIN],
      isPublic: false,
    });
    photoId = photoDoc._id;
  }

  const foundPerson = await FoundPerson.create({
    reportedBy: volunteer.id,
    photoId,
    photoUrl: photoId ? `/api/photos/${photoId}` : null,
    estimatedAge: estimatedAge !== undefined ? estimatedAge : null,
    gender: gender || 'other',
    description,
    currentCustodyPoint,
    custodyOfficerId: volunteer.id,
    status: 'unmatched',
    location: {
      type: 'Point',
      coordinates: [
        longitude !== undefined ? longitude : 73.785,
        latitude !== undefined ? latitude : 19.998,
      ],
      description: locationDescription || null,
    },
  });

  // 1. Log chain-of-custody intake
  await recordCustodyAction({
    foundPersonId: foundPerson._id,
    handlerId: volunteer.id,
    custodyLocation: locationDescription || 'Registration Point',
    zoneId: currentCustodyPoint,
    action: CUSTODY_ACTION.INTAKE,
    notes: `Initial intake by ${volunteer.role} ${volunteer.name || volunteer.id}`,
  });

  // 2. Perform instant matching against active missing complaints
  try {
    const { processMatchingForSource } = require('./matchService');
    const { FoundPersonSightingSource } = require('../sightingSources');
    const sourceInstance = new FoundPersonSightingSource();
    await processMatchingForSource(sourceInstance, foundPerson._id);
  } catch (matchErr) {
    logger.warn('Instant matching execution skipped or failed', { error: matchErr.message });
  }

  // 3. Enqueue vector matching job for durable background tracking
  await enqueueJob(JOB_TYPE.FOUND_TO_LOST, foundPerson._id, 10, 'found_person');

  logger.info('Registered found person and initiated matching', {
    foundPersonId: foundPerson._id,
    reportedBy: volunteer.id,
    currentCustodyPoint,
  });

  // 4. Populate immediate candidates for synchronous API return
  const candidates = await MatchCandidate.find({ foundPersonId: foundPerson._id })
    .populate({
      path: 'caseId',
      select: '_id name age gender contactPhone referenceImage photoId clothingDescription lastSeenLocation status createdAt matchedZone familyMemberId',
      populate: [
        { path: 'familyMemberId', select: 'name age gender photoUrl guardianContact' },
        { path: 'matchedZone', select: 'name code' },
        { path: 'photoId', select: '_id filename' },
      ],
    })
    .sort({ confidenceScore: -1 });

  foundPerson.candidates = candidates;

  return foundPerson;
}

/**
 * Retrieves match candidates and open missing complaints for a specific found person.
 */
async function getFoundPersonMatches(foundPersonId) {
  const foundPerson = await FoundPerson.findById(foundPersonId)
    .populate('photoId', 'filename mimeType sizeBytes')
    .populate('currentCustodyPoint', 'name code');

  if (!foundPerson) {
    throw AppError.notFound('Found person record not found');
  }

  const candidates = await MatchCandidate.find({ foundPersonId })
    .populate({
      path: 'caseId',
      select: '_id name age gender contactPhone referenceImage photoId clothingDescription lastSeenLocation status createdAt matchedZone familyMemberId',
      populate: [
        { path: 'familyMemberId', select: 'name age gender photoUrl guardianContact' },
        { path: 'matchedZone', select: 'name code' },
        { path: 'photoId', select: '_id filename' },
      ],
    })
    .sort({ confidenceScore: -1 });

  const activeCases = await LostPersonCase.find({
    status: { $in: ACTIVE_CASE_STATUSES },
  })
    .select('_id name age gender contactPhone referenceImage photoId clothingDescription lastSeenLocation status createdAt matchedZone familyMemberId')
    .populate('familyMemberId', 'name age gender photoUrl guardianContact')
    .populate('matchedZone', 'name code')
    .populate('photoId', '_id filename')
    .sort({ createdAt: -1 })
    .limit(20);

  return {
    foundPerson,
    candidates,
    activeCases,
  };
}

/**
 * Re-runs matching evaluation for an existing found person record.
 */
async function recompareFoundPerson(foundPersonId) {
  const { processMatchingForSource } = require('./matchService');
  const { FoundPersonSightingSource } = require('../sightingSources');
  const sourceInstance = new FoundPersonSightingSource();
  await processMatchingForSource(sourceInstance, foundPersonId);
  return getFoundPersonMatches(foundPersonId);
}

/**
 * Lists found individuals with status filtering and pagination.
 */
async function listFoundPersons(filter = {}, pagination = {}) {
  const page = Math.max(1, parseInt(pagination.page, 10) || config.pagination.defaultPage);
  const limit = Math.min(
    config.pagination.maxLimit,
    Math.max(1, parseInt(pagination.limit, 10) || config.pagination.defaultLimit)
  );
  const skip = (page - 1) * limit;

  const query = {};
  if (filter.status) query.status = filter.status;
  if (filter.custodyPoint) query.currentCustodyPoint = filter.custodyPoint;

  const [items, total] = await Promise.all([
    FoundPerson.find(query)
      .populate('photoId', 'filename mimeType sizeBytes')
      .populate('currentCustodyPoint', 'name code')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    FoundPerson.countDocuments(query),
  ]);

  return { items, total, page, limit };
}

/**
 * Transfers custody of a found person to another officer, station, or camp.
 */
async function transferCustody(foundPersonId, transferPayload, actor) {
  const { newCustodyLocation, newZoneId, transferredToUserId, notes } = transferPayload;

  const foundPerson = await FoundPerson.findById(foundPersonId);
  if (!foundPerson) {
    throw AppError.notFound('Found person record not found');
  }

  if (newZoneId) foundPerson.currentCustodyPoint = newZoneId;
  if (transferredToUserId) foundPerson.custodyOfficerId = transferredToUserId;
  await foundPerson.save();

  // Record transfer in custody log
  await recordCustodyAction({
    foundPersonId: foundPerson._id,
    handlerId: actor.id,
    custodyLocation: newCustodyLocation,
    zoneId: newZoneId || foundPerson.currentCustodyPoint,
    transferredTo: transferredToUserId || null,
    action: CUSTODY_ACTION.TRANSFER,
    notes: notes || `Custody transferred by ${actor.role} ${actor.id}`,
  });

  return foundPerson;
}

module.exports = {
  registerFoundPerson,
  listFoundPersons,
  transferCustody,
  getFoundPersonMatches,
  recompareFoundPerson,
};

