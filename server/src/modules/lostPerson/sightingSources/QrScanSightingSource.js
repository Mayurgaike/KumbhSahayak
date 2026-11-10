/**
 * QR Wristband Scan Sighting Source
 * Direct, deterministic lookup from a physical wristband scan.
 */

const SightingSource = require('./SightingSource');
const { SIGHTING_SOURCE_TYPE, ACTIVE_CASE_STATUSES } = require('../../../constants/lostPersonConstants');
const { FamilyMember, LostPersonCase } = require('../../../models');
const { verifyOpaqueQRToken } = require('../../../services/qr.service');
const AppError = require('../../../common/errors/AppError');

class QrScanSightingSource extends SightingSource {
  constructor() {
    super(SIGHTING_SOURCE_TYPE.QR_SCAN);
  }

  /**
   * Performs direct verification and lookup for a wristband scan.
   *
   * @param {string} opaqueToken - Wristband opaque token string
   * @returns {Promise<{ member: object, activeCase: object|null }>}
   */
  async resolveScan(opaqueToken) {
    if (!opaqueToken) {
      throw AppError.badRequest('Opaque QR token is required');
    }

    // Verify token cryptographic signature
    verifyOpaqueQRToken(opaqueToken);

    const member = await FamilyMember.findOne({ opaqueToken })
      .select('-passphrase');

    if (!member) {
      throw AppError.notFound('Wristband not registered or invalid token');
    }

    // Check if there is an active lost case for this member
    const activeCase = await LostPersonCase.findOne({
      familyMemberId: member._id,
      status: { $in: ACTIVE_CASE_STATUSES },
    });

    return {
      member,
      activeCase,
    };
  }
}

module.exports = QrScanSightingSource;

