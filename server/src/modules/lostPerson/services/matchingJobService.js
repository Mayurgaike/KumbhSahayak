/**
 * Durable Matching Job Service
 * Manages atomic MongoDB-backed queue operations with distributed lock semantics.
 */

const { MatchingJob } = require('../../../models');
const { JOB_STATUS, JOB_TYPE } = require('../../../constants/lostPersonConstants');
const config = require('../../../common/config/appConfig');
const logger = require('../../../config/logger');

/**
 * Enqueues a new biometric matching job.
 *
 * @param {string} jobType - JOB_TYPE ('lost_to_found', 'found_to_lost', 'manual_photo')
 * @param {string|import('mongoose').Types.ObjectId} targetId - ID of LostPersonCase or FoundPerson
 * @param {number} [priority=0] - Higher values processed first
 * @param {string} [targetType] - 'LostPersonCase' | 'FoundPerson' | 'Photo'
 * @returns {Promise<import('mongoose').Document>}
 */
async function enqueueJob(jobType, targetId, priority = 0, targetType = null) {
  let resolvedTargetType = targetType;
  if (!resolvedTargetType) {
    if (jobType === JOB_TYPE.FOUND_TO_LOST) {
      resolvedTargetType = 'found_person';
    } else if (jobType === JOB_TYPE.MANUAL_PHOTO) {
      resolvedTargetType = 'photo';
    } else {
      resolvedTargetType = 'case';
    }
  }

  const job = await MatchingJob.create({
    jobType,
    targetId,
    targetType: resolvedTargetType,
    priority,
    status: JOB_STATUS.PENDING,
    attempts: 0,
    lockedAt: null,
    lockedUntil: null,
    workerId: null,
  });

  logger.info('Enqueued biometric matching job', {
    jobId: job._id,
    jobType,
    targetId,
    priority,
  });

  return job;
}

/**
 * Atomically claims the next eligible job from the queue.
 * Claims either:
 * 1. A PENDING job with no active lock
 * 2. A PROCESSING job whose lock expired (lockedUntil < now)
 *
 * Honors max attempts (default 3); jobs exceeding max attempts are marked FAILED.
 *
 * @param {string} workerId - Unique worker process identifier
 * @param {number} [lockTimeoutMs] - Lock duration in milliseconds
 * @returns {Promise<import('mongoose').Document|null>}
 */
async function claimNextJob(workerId = `worker_${process.pid}`, lockTimeoutMs = config.matching.jobLockTimeoutMs) {
  const now = new Date();

  // First, fail any jobs that exceeded max attempts
  await MatchingJob.updateMany(
    {
      status: { $in: [JOB_STATUS.PENDING, JOB_STATUS.PROCESSING] },
      attempts: { $gte: config.matching.maxJobAttempts },
    },
    {
      $set: {
        status: JOB_STATUS.FAILED,
        error: `Exceeded max retry attempts (${config.matching.maxJobAttempts})`,
        lockedUntil: null,
      },
    }
  );

  const claimedJob = await MatchingJob.findOneAndUpdate(
    {
      $or: [
        { status: JOB_STATUS.PENDING },
        { status: JOB_STATUS.PROCESSING, lockedUntil: { $lt: now } },
      ],
      attempts: { $lt: config.matching.maxJobAttempts },
    },
    {
      $set: {
        status: JOB_STATUS.PROCESSING,
        lockedAt: now,
        lockedUntil: new Date(now.getTime() + lockTimeoutMs),
        workerId,
      },
      $inc: { attempts: 1 },
    },
    {
      sort: { priority: -1, createdAt: 1 },
      new: true,
    }
  );

  if (claimedJob) {
    logger.info('Worker claimed matching job', {
      jobId: claimedJob._id,
      workerId,
      attempt: claimedJob.attempts,
      lockedUntil: claimedJob.lockedUntil,
    });
  }

  return claimedJob;
}

/**
 * Marks a matching job as successfully completed.
 *
 * @param {string|import('mongoose').Types.ObjectId} jobId
 * @param {object} [resultData=null]
 */
async function completeJob(jobId, resultData = null) {
  return await MatchingJob.findByIdAndUpdate(
    jobId,
    {
      $set: {
        status: JOB_STATUS.COMPLETED,
        result: resultData,
        lockedUntil: null,
      },
    },
    { new: true }
  );
}

/**
 * Marks a matching job as failed with an error message.
 *
 * @param {string|import('mongoose').Types.ObjectId} jobId
 * @param {string} errorMessage
 */
async function failJob(jobId, errorMessage) {
  return await MatchingJob.findByIdAndUpdate(
    jobId,
    {
      $set: {
        status: JOB_STATUS.FAILED,
        error: errorMessage,
        lockedUntil: null,
      },
    },
    { new: true }
  );
}

module.exports = {
  enqueueJob,
  claimNextJob,
  completeJob,
  failJob,
};
