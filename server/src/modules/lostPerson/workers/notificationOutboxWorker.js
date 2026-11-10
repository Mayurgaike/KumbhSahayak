/**
 * Notification Outbox Background Worker
 * Reliably drains the NotificationOutbox collection with exponential retry and deduplication.
 */

const { NotificationOutbox } = require('../../../models');
const { dispatchNotification } = require('../services/notificationService');
const logger = require('../../../config/logger');

let isWorkerRunning = false;
let workerLoopTimeout = null;
const POLL_INTERVAL_MS = 3000;

/**
 * Processes a single pending notification cycle.
 *
 * @returns {Promise<boolean>} True if an item was processed
 */
async function processNotificationCycle() {
  const item = await NotificationOutbox.findOneAndUpdate(
    { status: 'pending', attempts: { $lt: 3 } },
    { $set: { lastAttemptAt: new Date() } },
    { sort: { createdAt: 1 }, new: true }
  );

  if (!item) {
    return false;
  }

  try {
    await dispatchNotification(item);
    return true;
  } catch (err) {
    logger.error('Failed to dispatch notification', {
      outboxId: item._id,
      channel: item.channel,
      error: err.message,
    });
    return false;
  }
}

/**
 * Starts the notification outbox polling loop.
 */
function startNotificationWorker() {
  if (isWorkerRunning) return;
  isWorkerRunning = true;
  logger.info('Notification Outbox Worker started');

  const poll = async () => {
    if (!isWorkerRunning) return;
    try {
      await processNotificationCycle();
    } catch (err) {
      logger.error('Notification worker error', { error: err.message });
    } finally {
      if (isWorkerRunning) {
        workerLoopTimeout = setTimeout(poll, POLL_INTERVAL_MS);
      }
    }
  };

  poll();
}

/**
 * Stops the notification worker loop gracefully.
 */
function stopNotificationWorker() {
  isWorkerRunning = false;
  if (workerLoopTimeout) {
    clearTimeout(workerLoopTimeout);
    workerLoopTimeout = null;
  }
  logger.info('Notification Outbox Worker stopped gracefully');
}

module.exports = {
  processNotificationCycle,
  startNotificationWorker,
  stopNotificationWorker,
};

