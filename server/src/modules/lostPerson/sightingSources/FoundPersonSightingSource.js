/**
 * Found Person Sighting Source
 * Triggered when a volunteer registers a found person.
 * Compares the found person's face against all active lost cases (SEARCHING, ESCALATED, REPORTED).
 */

const SightingSource = require('./SightingSource');
const { SIGHTING_SOURCE_TYPE, ACTIVE_CASE_STATUSES } = require('../../../constants/lostPersonConstants');
const { LostPersonCase, FoundPerson } = require('../../../models');
const AppError = require('../../../common/errors/AppError');

class FoundPersonSightingSource extends SightingSource {
  constructor() {
    super(SIGHTING_SOURCE_TYPE.FOUND_PERSON);
  }

  /**
   * Prepares probe and candidate pool for vector matching.
   *
   * @param {string|object} foundPersonIdOrDoc
   * @returns {Promise<{ probeEmbedding: Array<number>, candidates: Array<{ id: string, embedding: Array<number> }> }>}
   */
  async prepareMatching(foundPersonIdOrDoc) {
    let foundPerson = foundPersonIdOrDoc;
    if (typeof foundPersonIdOrDoc === 'string' || foundPersonIdOrDoc._bsontype) {
      foundPerson = await FoundPerson.findById(foundPersonIdOrDoc);
    }

    if (!foundPerson) {
      throw AppError.notFound('Found person record not found');
    }

    const probeEmbedding = foundPerson.faceEmbeddings?.[0] || null;

    // Query active cases
    const activeCases = await LostPersonCase.find({
      status: { $in: ACTIVE_CASE_STATUSES },
    })
      .select('_id name age gender contactPhone referenceImage photoId matchedZone clothingDescription lastSeenLocation faceEmbeddings familyMemberId createdAt status')
      .populate('familyMemberId', 'name age gender photoUrl guardianContact')
      .populate('matchedZone', 'name code')
      .populate('photoId', '_id filename');

    const candidates = activeCases.map((c) => ({
      id: c._id.toString(),
      embedding: c.faceEmbeddings?.[0] || null,
      name: c.name || c.familyMemberId?.name || 'Unnamed',
      age: c.age !== undefined && c.age !== null ? c.age : c.familyMemberId?.age,
      gender: c.gender || c.familyMemberId?.gender || 'other',
      matchedZone: c.matchedZone?._id || c.matchedZone,
      zoneName: c.matchedZone?.name || null,
      clothingDescription: c.clothingDescription,
      lastSeenLocation: c.lastSeenLocation,
      contactPhone: c.contactPhone || c.familyMemberId?.guardianContact,
      photoUrl: c.photoId ? `/api/photos/${c.photoId._id || c.photoId}` : (c.referenceImage || c.familyMemberId?.photoUrl || null),
      status: c.status,
      createdAt: c.createdAt,
    }));

    return {
      probeEmbedding,
      candidates,
      targetEntity: foundPerson,
    };
  }
}

module.exports = FoundPersonSightingSource;

