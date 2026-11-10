const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const { FamilyMember } = require('../models');
const { generateDigitalQR, generateOpaqueQRToken } = require('../services/qr.service');
const { createPhotoRecord, generateSignedPhotoUrl } = require('../services/photo.service');
const { CONSENT_STATUS, GENDER, ROLES } = require('../constants/lostPersonConstants');
const logger = require('../config/logger');

/**
 * GET /api/family-members
 * Retrieves all family members registered by the current user.
 */
async function getFamilyMembers(req, res, next) {
  try {
    const familyMembers = await FamilyMember.find({ registeredBy: req.user.id })
      .sort({ createdAt: -1 });
    
    return res.status(200).json({ familyMembers });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/family-members
 * Adds a new family member, generating a digital QR code synchronously.
 * Handles optional photo uploads (multipart/form-data).
 */
async function addFamilyMember(req, res, next) {
  try {
    const {
      name,
      age,
      gender,
      guardianName,
      guardianContact,
      address,
      medicalNotes,
      passphrase,
      consentGiven
    } = req.body;
    let photoUrl = null;
    let photoId = null;

    const familyMemberId = new mongoose.Types.ObjectId();

    if (req.file) {
      const photoDoc = await createPhotoRecord({
        filename: req.file.filename,
        originalName: req.file.originalname,
        mimeType: req.file.mimetype,
        sizeBytes: req.file.size,
        storagePath: req.file.path,
        ownerId: req.user.id,
        entityType: 'family_member',
        entityId: familyMemberId,
        accessRoles: [ROLES.VOLUNTEER, ROLES.ADMIN, ROLES.SUPERADMIN],
        isPublic: false,
      });
      photoId = photoDoc._id;
      photoUrl = `/api/photos/${photoDoc._id}`;
    }

    const digitalQR = generateDigitalQR(familyMemberId);
    const opaqueToken = generateOpaqueQRToken();

    // Securely hash passphrase if provided
    let passphraseHash = null;
    if (passphrase) {
      passphraseHash = await bcrypt.hash(passphrase, 10);
    }

    const hasVerifiedConsent = consentGiven === true || consentGiven === 'true';

    const familyMember = await FamilyMember.create({
      _id: familyMemberId,
      registeredBy: req.user.id,
      name,
      age: Number(age),
      gender: gender || GENDER.OTHER,
      guardianName: guardianName || req.user.name || null,
      guardianContact,
      address,
      medicalNotes: medicalNotes || null,
      passphrase: passphraseHash,
      consent: {
        status: hasVerifiedConsent ? CONSENT_STATUS.VERIFIED : CONSENT_STATUS.LEGACY_UNVERIFIED,
        given: hasVerifiedConsent,
        timestamp: hasVerifiedConsent ? new Date() : null,
        guardianName: guardianName || req.user.name || null,
      },
      photoUrl,
      photoId,
      digitalQR,
      opaqueToken,
    });

    logger.info('Family member registered', { 
      familyMemberId: familyMember._id, 
      registeredBy: req.user.id 
    });

    const returnedMember = familyMember.toObject();
    delete returnedMember.passphrase;

    return res.status(201).json({ familyMember: returnedMember });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/family-members/:id/issue-band
 * Volunteer/Admin/Superadmin only: Mark the physical band as issued.
 */
async function issueBand(req, res, next) {
  try {
    const { id } = req.params;

    const familyMember = await FamilyMember.findById(id);
    if (!familyMember) {
      return res.status(404).json({
        error: { code: 'NOT_FOUND', message: 'Family member not found' },
      });
    }

    if (familyMember.physicalBandIssued) {
      return res.status(400).json({
        error: { code: 'ALREADY_ISSUED', message: 'Physical band has already been issued' },
      });
    }

    // Require verified guardian consent before band issuance
    const isConsentVerified = familyMember.consent && familyMember.consent.status === 'verified' && familyMember.consent.given;
    if (!isConsentVerified) {
      const { consentGiven, guardianName } = req.body;
      if (consentGiven === true && guardianName) {
        familyMember.consent = {
          status: 'verified',
          given: true,
          timestamp: new Date(),
          guardianName: guardianName.trim(),
        };
      } else {
        return res.status(400).json({
          error: {
            code: 'CONSENT_REQUIRED',
            message: 'Guardian consent must be verified before a physical wristband or QR token can be issued.',
          },
        });
      }
    }

    familyMember.physicalBandIssued = true;
    await familyMember.save();

    logger.info('Physical band issued', {
      familyMemberId: id,
      issuedBy: req.user.id,
    });

    return res.status(200).json({
      message: 'Physical band marked as issued',
      physicalBandIssued: true,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/family-members/qr/:qrCode
 * Returns basic info for a volunteer to verify before issuing a band.
 */
async function getFamilyMemberByQR(req, res, next) {
  try {
    const { qrCode } = req.params;
    let decoded;
    try {
      const { verifyDigitalQR } = require('../services/qr.service');
      decoded = verifyDigitalQR(qrCode);
    } catch (err) {
      return res.status(400).json({ error: { code: 'INVALID_QR', message: 'The provided QR code is invalid' } });
    }

    const familyMember = await FamilyMember.findById(decoded.id).select('name age physicalBandIssued photoUrl');
    if (!familyMember) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Family member not found' } });
    }

    return res.status(200).json({ familyMember });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getFamilyMembers,
  addFamilyMember,
  issueBand,
  getFamilyMemberByQR,
};
