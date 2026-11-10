/**
 * Custody Management Service
 * Tracks chain-of-custody movements (intake, transfer, reunion) for found individuals.
 */

const { CustodyLog } = require('../../../models');
const { CUSTODY_ACTION } = require('../../../constants/lostPersonConstants');
const AppError = require('../../../common/errors/AppError');
const logger = require('../../../config/logger');

/**
 * Creates an immutable custody log entry.
 *
 * @param {object} params
 * @param {string} [params.caseId]
 * @param {string} [params.foundPersonId]
 * @param {string} params.handlerId - Officer or volunteer handling custody
 * @param {string} params.custodyLocation - Camp, station, or booth name
 * @param {string} [params.zoneId] - Zone ObjectId
 * @param {string} [params.transferredTo] - Next handler's user ID if transferring
 * @param {string} params.action - 'intake' | 'transfer' | 'reunion'
 * @param {string} [params.notes]
 * @returns {Promise<import('mongoose').Document>}
 */
async function recordCustodyAction({
  caseId = null,
  foundPersonId = null,
  handlerId,
  custodyLocation,
  zoneId = null,
  transferredTo = null,
  action,
  notes = null,
}) {
  if (!handlerId || !custodyLocation || !action) {
    throw AppError.badRequest('Handler, location, and custody action are mandatory');
  }

  const logEntry = await CustodyLog.create({
    caseId,
    foundPersonId,
    handlerId,
    custodyLocation,
    zoneId,
    transferredTo,
    action,
    notes,
    timestamp: new Date(),
  });

  logger.info('Custody movement recorded', {
    logId: logEntry._id,
    action,
    handlerId,
    custodyLocation,
    caseId,
    foundPersonId,
  });

  return logEntry;
}

/**
 * Retrieves custody movement history for a case or found person.
 *
 * @param {object} filter
 * @param {string} [filter.caseId]
 * @param {string} [filter.foundPersonId]
 * @returns {Promise<Array<import('mongoose').Document>>}
 */
async function getCustodyHistory({ caseId = null, foundPersonId = null }) {
  const query = {};
  if (caseId) query.caseId = caseId;
  if (foundPersonId) query.foundPersonId = foundPersonId;

  if (Object.keys(query).length === 0) {
    throw AppError.badRequest('Must provide either caseId or foundPersonId');
  }

  return await CustodyLog.find(query)
    .populate('handlerId', 'name role phone')
    .populate('transferredTo', 'name role phone')
    .sort({ timestamp: -1 });
}

module.exports = {
  recordCustodyAction,
  getCustodyHistory,
};

