const { LostPersonCase, SystemConfig } = require('../models');
const { CASE_STATUS, DEFAULT_CONFIG, SOCKET_EVENTS } = require('../constants/lostPersonConstants');
const { transition } = require('../modules/lostPerson/stateMachine/caseStateMachine');
const logger = require('../config/logger');

let expiryInterval;

function startExpiryWorker(io) {
  logger.info('Starting LostPersonCase escalation worker.');

  // Run every minute
  expiryInterval = setInterval(async () => {
    try {
      const sysConfig = await SystemConfig.getGlobalConfig();
      const escalationMinutes =
        sysConfig?.escalationTimeoutMinutes ||
        Number(process.env.CASE_EXPIRY_MINUTES) ||
        DEFAULT_CONFIG.ESCALATION_TIMEOUT_MINUTES;

      const escalationThreshold = new Date(Date.now() - escalationMinutes * 60 * 1000);

      const timedOutCases = await LostPersonCase.find({
        status: CASE_STATUS.SEARCHING,
        createdAt: { $lt: escalationThreshold },
      });

      if (timedOutCases.length > 0) {
        logger.info(`Found ${timedOutCases.length} timed-out searching cases. Escalating.`);

        for (const caseDoc of timedOutCases) {
          await transition(
            caseDoc,
            CASE_STATUS.ESCALATED,
            { id: null, role: 'system' },
            `Auto-escalated after ${escalationMinutes} minutes in active search`
          );

          if (io) {
            io.to('control_room').emit(SOCKET_EVENTS.CASE_ESCALATED, {
              caseId: caseDoc._id,
              name: caseDoc.name,
              timestamp: new Date().toISOString(),
            });
          }
        }
      }
    } catch (err) {
      logger.error(`Error in escalation worker: ${err.message}`);
    }
  }, 60 * 1000); // 1 minute
}

function stopExpiryWorker() {
  if (expiryInterval) {
    clearInterval(expiryInterval);
    logger.info('Stopped expiry worker.');
  }
}

module.exports = { startExpiryWorker, stopExpiryWorker };
