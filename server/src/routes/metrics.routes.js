/**
 * Operational Metrics Endpoint
 *
 * Exposes real-time crowd-safety telemetry, queue depths, matching latency,
 * and state distribution for monitoring dashboards and civic observability.
 */

const express = require('express');
const router = express.Router();
const {
  LostPersonCase,
  FoundPerson,
  MatchCandidate,
  MatchingJob,
} = require('../models');
const {
  ACTIVE_CASE_STATUSES,
  MATCH_STATUS,
  JOB_STATUS,
  CASE_STATUS,
} = require('../constants/lostPersonConstants');
const asyncHandler = require('../common/utils/asyncHandler');
const { sendSuccess } = require('../common/utils/responseHelper');

router.get(
  '/',
  asyncHandler(async (req, res) => {
    // 1. Lost Person Cases metrics
    const [
      activeCasesCount,
      totalCasesCount,
      casesByStatusRaw,
      reunitedCount,
      anonymizedCount,
    ] = await Promise.all([
      LostPersonCase.countDocuments({ status: { $in: ACTIVE_CASE_STATUSES } }),
      LostPersonCase.countDocuments({}),
      LostPersonCase.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      LostPersonCase.countDocuments({ status: CASE_STATUS.REUNITED }),
      LostPersonCase.countDocuments({ isAnonymized: true }),
    ]);

    const casesByStatus = {};
    for (const status of Object.values(CASE_STATUS)) {
      casesByStatus[status] = 0;
    }
    for (const item of casesByStatusRaw) {
      if (item._id) casesByStatus[item._id] = item.count;
    }

    // 2. Found Persons metrics
    const [
      totalFoundPersons,
      unmatchedFoundPersons,
      matchedFoundPersons,
      handedOverFoundPersons,
    ] = await Promise.all([
      FoundPerson.countDocuments({}),
      FoundPerson.countDocuments({ status: 'unmatched' }),
      FoundPerson.countDocuments({ status: 'matched' }),
      FoundPerson.countDocuments({ status: 'handed_over' }),
    ]);

    // 3. Match Candidates & Confidence
    const [
      totalMatches,
      pendingReviewMatches,
      confirmedMatches,
      rejectedMatches,
      avgConfidenceAgg,
    ] = await Promise.all([
      MatchCandidate.countDocuments({}),
      MatchCandidate.countDocuments({ status: MATCH_STATUS.PENDING }),
      MatchCandidate.countDocuments({ status: MATCH_STATUS.CONFIRMED }),
      MatchCandidate.countDocuments({ status: MATCH_STATUS.REJECTED }),
      MatchCandidate.aggregate([
        { $match: { status: MATCH_STATUS.CONFIRMED } },
        { $group: { _id: null, avgScore: { $avg: '$confidenceScore' } } },
      ]),
    ]);

    const avgMatchConfidence = avgConfidenceAgg.length > 0 && avgConfidenceAgg[0].avgScore
      ? Math.round(avgConfidenceAgg[0].avgScore * 100) / 100
      : null;

    // 4. Biometric Matching Queue Depth & Latency
    const [
      pendingJobs,
      processingJobs,
      completedJobs,
      failedJobs,
      jobLatencyAgg,
    ] = await Promise.all([
      MatchingJob.countDocuments({ status: JOB_STATUS.PENDING }),
      MatchingJob.countDocuments({ status: JOB_STATUS.PROCESSING }),
      MatchingJob.countDocuments({ status: JOB_STATUS.COMPLETED }),
      MatchingJob.countDocuments({ status: JOB_STATUS.FAILED }),
      MatchingJob.aggregate([
        { $match: { status: JOB_STATUS.COMPLETED, completedAt: { $exists: true } } },
        {
          $project: {
            durationMs: { $subtract: ['$completedAt', '$createdAt'] },
          },
        },
        { $group: { _id: null, avgDurationMs: { $avg: '$durationMs' } } },
      ]),
    ]);

    const avgMatchingDurationMs = jobLatencyAgg.length > 0 && jobLatencyAgg[0].avgDurationMs
      ? Math.round(jobLatencyAgg[0].avgDurationMs)
      : null;

    const memory = process.memoryUsage();

    const metricsData = {
      timestamp: new Date().toISOString(),
      cases: {
        active: activeCasesCount,
        total: totalCasesCount,
        reunited: reunitedCount,
        anonymized: anonymizedCount,
        byStatus: casesByStatus,
      },
      foundPersons: {
        total: totalFoundPersons,
        unmatched: unmatchedFoundPersons,
        matched: matchedFoundPersons,
        handedOver: handedOverFoundPersons,
      },
      matchingQueue: {
        depth: pendingJobs + processingJobs,
        pending: pendingJobs,
        processing: processingJobs,
        completed: completedJobs,
        failed: failedJobs,
        avgLatencyMs: avgMatchingDurationMs,
      },
      reviewQueue: {
        totalGenerated: totalMatches,
        pendingReview: pendingReviewMatches,
        confirmed: confirmedMatches,
        rejected: rejectedMatches,
        avgConfirmedConfidenceScore: avgMatchConfidence,
      },
      system: {
        uptimeSeconds: Math.floor(process.uptime()),
        memoryRssMb: Math.round((memory.rss / 1024 / 1024) * 100) / 100,
        heapUsedMb: Math.round((memory.heapUsed / 1024 / 1024) * 100) / 100,
      },
    };

    // If client requested prometheus format (?format=prometheus)
    if (req.query.format === 'prometheus') {
      res.setHeader('Content-Type', 'text/plain; version=0.0.4');
      const lines = [
        '# HELP kumbh_active_cases_count Current active lost person cases',
        '# TYPE kumbh_active_cases_count gauge',
        `kumbh_active_cases_count ${activeCasesCount}`,
        '# HELP kumbh_matching_queue_depth Pending and processing biometric matching jobs',
        '# TYPE kumbh_matching_queue_depth gauge',
        `kumbh_matching_queue_depth ${pendingJobs + processingJobs}`,
        '# HELP kumbh_reunited_total Cumulative reunited individuals',
        '# TYPE kumbh_reunited_total counter',
        `kumbh_reunited_total ${reunitedCount}`,
        '# HELP kumbh_matches_pending_review Cases waiting for reviewer confirmation',
        '# TYPE kumbh_matches_pending_review gauge',
        `kumbh_matches_pending_review ${pendingReviewMatches}`,
      ];
      return res.send(lines.join('\n') + '\n');
    }

    return sendSuccess(res, metricsData);
  })
);

module.exports = router;

