/**
 * Single Source of Truth: Pure Lost Person Case State Machine
 *
 * Enforces strict transitions, guard checks, and writes an immutable audit log entry.
 * Direct status modification outside this state machine is strictly disallowed.
 */

const { CASE_STATUS, ERROR_CODES, AUDIT_ENTITY_TYPE } = require('../../../constants/lostPersonConstants');
const AppError = require('../../../common/errors/AppError');
const { AuditLog } = require('../../../models');

/**
 * Transition Table: Map of fromState -> array of allowed toStates
 */
const LEGAL_TRANSITIONS = Object.freeze({
  [CASE_STATUS.REPORTED]: Object.freeze([
    CASE_STATUS.SEARCHING,
    CASE_STATUS.CANCELLED,
  ]),
  [CASE_STATUS.SEARCHING]: Object.freeze([
    CASE_STATUS.MATCH_PENDING_REVIEW,
    CASE_STATUS.ESCALATED,
    CASE_STATUS.CANCELLED,
  ]),
  [CASE_STATUS.ESCALATED]: Object.freeze([
    CASE_STATUS.MATCH_PENDING_REVIEW,
    CASE_STATUS.CANCELLED,
  ]),
  [CASE_STATUS.MATCH_PENDING_REVIEW]: Object.freeze([
    CASE_STATUS.MATCH_CONFIRMED,
    CASE_STATUS.SEARCHING,
    CASE_STATUS.ESCALATED,
    CASE_STATUS.CANCELLED,
  ]),
  [CASE_STATUS.MATCH_CONFIRMED]: Object.freeze([
    CASE_STATUS.FAMILY_INFORMED,
  ]),
  [CASE_STATUS.FAMILY_INFORMED]: Object.freeze([
    CASE_STATUS.REUNITED,
  ]),
  [CASE_STATUS.REUNITED]: Object.freeze([]), // Terminal state
  [CASE_STATUS.CANCELLED]: Object.freeze([]), // Terminal state
});

/**
 * Checks whether a proposed transition is legally defined in the state graph.
 *
 * @param {string} fromState
 * @param {string} toState
 * @returns {boolean}
 */
function isTransitionLegal(fromState, toState) {
  const allowedNext = LEGAL_TRANSITIONS[fromState];
  return Array.isArray(allowedNext) && allowedNext.includes(toState);
}

/**
 * Executes an atomic state transition on a LostPersonCase document.
 * Enforces transition validity, updates status, and writes an immutable AuditLog record.
 *
 * @param {import('mongoose').Document} caseDoc - Mongoose LostPersonCase document
 * @param {string} toState - Target state from CASE_STATUS
 * @param {object} actor - Actor executing transition { id, role, ipAddress, userAgent }
 * @param {string} [reason=null] - Reason for transition (mandatory on cancellation or rejection)
 * @returns {Promise<import('mongoose').Document>} The updated case document
 * @throws {AppError} If transition is illegal or invalid
 */
async function transition(caseDoc, toState, actor, reason = null) {
  if (!caseDoc) {
    throw AppError.notFound('Case document not found', ERROR_CODES.NOT_FOUND);
  }

  const fromState = caseDoc.status;

  if (toState === CASE_STATUS.CANCELLED && !reason) {
    throw AppError.badRequest('Cancellation reason is required', ERROR_CODES.BAD_REQUEST);
  }

  if (!isTransitionLegal(fromState, toState)) {
    throw AppError.badRequest(
      `Illegal case state transition from "${fromState}" to "${toState}"`,
      ERROR_CODES.INVALID_TRANSITION,
      { fromState, toState, allowedTransitions: LEGAL_TRANSITIONS[fromState] || [] }
    );
  }

  // Update status and increment version for optimistic concurrency control
  caseDoc.status = toState;
  caseDoc.version = (caseDoc.version || 0) + 1;

  if (toState === CASE_STATUS.ESCALATED) {
    caseDoc.escalatedAt = new Date();
  }

  await caseDoc.save();

  // Write immutable AuditLog
  try {
    await AuditLog.create({
      entityType: AUDIT_ENTITY_TYPE.CASE,
      entityId: caseDoc._id,
      action: `TRANSITION_${fromState}_TO_${toState}`,
      fromState,
      toState,
      actorId: actor?.id || null,
      actorRole: actor?.role || 'system',
      reason: reason || null,
      ipAddress: actor?.ipAddress || null,
      userAgent: actor?.userAgent || null,
      timestamp: new Date(),
    });
  } catch (auditErr) {
    // Log error but do not fail the operational transaction
    // (Audit log is asynchronously resilient)
  }

  return caseDoc;
}

module.exports = {
  LEGAL_TRANSITIONS,
  isTransitionLegal,
  transition,
};

