/**
 * Lost Report Sighting Source
 * Triggered when a lost report is created.
 * Compares the reported person against all open found person registry records.
 */

const SightingSource = require('./SightingSource');
const { SIGHTING_SOURCE_TYPE } = require('../../../constants/lostPersonConstants');
const { LostPersonCase, FoundPerson } = require('../../../models');
const AppError = require('../../../common/errors/AppError');

class LostReportSightingSource extends SightingSource {
  constructor() {
    super(SIGHTING_SOURCE_TYPE.LOST_REPORT);
  }

  /**
   * Prepares probe and candidate pool for vector matching.
   *
   * @param {string|object} caseIdOrDoc
   * @returns {Promise<{ probeEmbedding: Array<number>, candidates: Array<{ id: string, embedding: Array<number> }> }>}
   */
  async prepareMatching(caseIdOrDoc) {
    let lostCase = caseIdOrDoc;
    if (typeof caseIdOrDoc === 'string' || caseIdOrDoc._bsontype) {
      lostCase = await LostPersonCase.findById(caseIdOrDoc);
    }

    if (!lostCase) {
      throw AppError.notFound('Lost person case not found');
    }

    const probeEmbedding = lostCase.faceEmbeddings?.[0] || null;

    // Query open/unmatched found persons
    const openFoundPersons = await FoundPerson.find({
      status: 'unmatched',
    }).select('_id estimatedAge gender currentCustodyPoint description location faceEmbeddings');

    const candidates = openFoundPersons.map((f) => ({
      id: f._id.toString(),
      embedding: f.faceEmbeddings?.[0] || null,
      estimatedAge: f.estimatedAge,
      gender: f.gender,
      currentCustodyPoint: f.currentCustodyPoint,
      description: f.description,
      location: f.location,
    }));

    return {
      probeEmbedding,
      candidates,
      targetEntity: lostCase,
    };
  }
}

module.exports = LostReportSightingSource;
