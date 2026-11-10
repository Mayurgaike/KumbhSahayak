/**
 * Manual Photo Sighting Source
 * Triggered when an admin or volunteer uploads a photo for manual search in the control room.
 * Compares against both open lost cases and the found person registry.
 */

const SightingSource = require('./SightingSource');
const { SIGHTING_SOURCE_TYPE, ACTIVE_CASE_STATUSES } = require('../../../constants/lostPersonConstants');
const { LostPersonCase, FoundPerson } = require('../../../models');
const AppError = require('../../../common/errors/AppError');

class ManualPhotoSightingSource extends SightingSource {
  constructor() {
    super(SIGHTING_SOURCE_TYPE.MANUAL_SEARCH);
  }

  /**
   * Prepares probe and candidate pool for vector matching.
   *
   * @param {Array<number>} probeEmbedding - 128D face vector
   * @returns {Promise<{ probeEmbedding: Array<number>, candidates: Array<{ id: string, entityType: string, embedding: Array<number> }> }>}
   */
  async prepareMatching(probeEmbedding) {
    if (!probeEmbedding || !Array.isArray(probeEmbedding) || probeEmbedding.length !== 128) {
      throw AppError.badRequest('Probe embedding must be a 128-dimensional array of floats');
    }

    const [activeCases, openFound] = await Promise.all([
      LostPersonCase.find({
        status: { $in: ACTIVE_CASE_STATUSES },
        'faceEmbeddings.0': { $exists: true },
      }).select('_id name age gender faceEmbeddings'),
      FoundPerson.find({
        status: 'unmatched',
        'faceEmbeddings.0': { $exists: true },
      }).select('_id description estimatedAge gender faceEmbeddings'),
    ]);

    const candidates = [
      ...activeCases.filter((c) => c.faceEmbeddings?.[0]?.length === 128).map((c) => ({
        id: c._id.toString(),
        entityType: 'lost_case',
        embedding: c.faceEmbeddings[0],
      })),
      ...openFound.filter((f) => f.faceEmbeddings?.[0]?.length === 128).map((f) => ({
        id: f._id.toString(),
        entityType: 'found_person',
        embedding: f.faceEmbeddings[0],
      })),
    ];

    return {
      probeEmbedding,
      candidates,
    };
  }
}

module.exports = ManualPhotoSightingSource;
