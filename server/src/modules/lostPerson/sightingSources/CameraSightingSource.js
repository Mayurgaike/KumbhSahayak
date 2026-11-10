/**
 * Camera Sighting Source Adapter Stub (Nashik 2027)
 * Pluggable adapter for live CCTV, barricade cameras, or drone video feeds.
 *
 * Contract:
 * - cameraId: string
 * - timestamp: ISO string
 * - faceCrop: string (photo URL or base64)
 * - embedding: 128D array of floats
 */

const SightingSource = require('./SightingSource');
const { SIGHTING_SOURCE_TYPE, ACTIVE_CASE_STATUSES } = require('../../../constants/lostPersonConstants');
const { LostPersonCase } = require('../../../models');
const AppError = require('../../../common/errors/AppError');

class CameraSightingSource extends SightingSource {
  constructor() {
    super(SIGHTING_SOURCE_TYPE.CAMERA);
  }

  /**
   * Validates contract and prepares candidate pool.
   *
   * @param {object} payload - Camera sighting payload
   */
  async prepareMatching(payload) {
    const { camera_id, timestamp, face_crop, embedding } = payload || {};

    if (!camera_id || !timestamp || !face_crop || !embedding) {
      throw AppError.badRequest('Camera sighting payload missing required contract fields');
    }

    if (!Array.isArray(embedding) || embedding.length !== 128) {
      throw AppError.badRequest('Camera sighting embedding must be a 128-dimensional array');
    }

    // Query active cases with embeddings
    const activeCases = await LostPersonCase.find({
      status: { $in: ACTIVE_CASE_STATUSES },
      'faceEmbeddings.0': { $exists: true },
    }).select('_id faceEmbeddings');

    const candidates = activeCases
      .filter((c) => c.faceEmbeddings?.[0]?.length === 128)
      .map((c) => ({
        id: c._id.toString(),
        embedding: c.faceEmbeddings[0],
      }));

    return {
      probeEmbedding: embedding,
      candidates,
      metadata: {
        cameraId: camera_id,
        timestamp,
        faceCrop: face_crop,
      },
    };
  }
}

module.exports = CameraSightingSource;

