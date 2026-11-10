/**
 * Matching Worker (Node.js Background Process)
 * Continuously claims jobs from the durable MatchingJob collection and executes vector comparisons.
 */

const { claimNextJob, completeJob, failJob } = require('../services/matchingJobService');
const { processMatchingForSource } = require('../services/matchService');
const {
  FoundPersonSightingSource,
  LostReportSightingSource,
  ManualPhotoSightingSource,
} = require('../sightingSources');
const { JOB_TYPE } = require('../../../constants/lostPersonConstants');
const config = require('../../../common/config/appConfig');
const logger = require('../../../config/logger');

let isWorkerRunning = false;
let workerLoopTimeout = null;

const sources = {
  foundPersonSource: new FoundPersonSightingSource(),
  lostReportSource: new LostReportSightingSource(),
  manualPhotoSource: new ManualPhotoSightingSource(),
};

/**
 * Executes a single claimed job cycle.
 *
 * @param {string} [workerId]
 * @returns {Promise<boolean>} True if a job was claimed and processed
 */
async function processNextJobCycle(workerId = `worker_${process.pid}`) {
  const job = await claimNextJob(workerId);
  if (!job) {
    return false; // No work available in this tick
  }

  try {
    let result = null;

    if (job.jobType === JOB_TYPE.FOUND_TO_LOST) {
      result = await processMatchingForSource(sources.foundPersonSource, job.targetId);
    } else if (job.jobType === JOB_TYPE.LOST_TO_FOUND) {
      result = await processMatchingForSource(sources.lostReportSource, job.targetId);
    } else if (job.jobType === JOB_TYPE.MANUAL_PHOTO) {
      result = await processMatchingForSource(sources.manualPhotoSource, job.targetId);
    } else {
      throw new Error(`Unsupported matching job type: ${job.jobType}`);
    }

    await completeJob(job._id, result);
    return true;
  } catch (err) {
    logger.error('Failed to process matching job', {
      jobId: job._id,
      jobType: job.jobType,
      error: err.message,
    });
    await failJob(job._id, err.message);
    return false;
  }
}

/**
 * Starts the worker polling loop.
 */
function startMatchingWorker() {
  if (isWorkerRunning) return;
  isWorkerRunning = true;
  logger.info('Matching Worker started with atomic job-claiming');

  const poll = async () => {
    if (!isWorkerRunning) return;
    try {
      await processNextJobCycle();
    } catch (err) {
      logger.error('Matching worker loop error', { error: err.message });
    } finally {
      if (isWorkerRunning) {
        workerLoopTimeout = setTimeout(poll, config.matching.workerPollIntervalMs);
      }
    }
  };

  poll();
}

/**
 * Stops the worker polling loop gracefully.
 */
function stopMatchingWorker() {
  isWorkerRunning = false;
  if (workerLoopTimeout) {
    clearTimeout(workerLoopTimeout);
    workerLoopTimeout = null;
  }
  logger.info('Matching Worker stopped gracefully');
}

module.exports = {
  processNextJobCycle,
  startMatchingWorker,
  stopMatchingWorker,
};

