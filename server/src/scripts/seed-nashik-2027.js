/**
 * Smart Kumbh Mela Platform — Nashik 2027 Realistic Seed & Civic Demo Walkthrough
 *
 * Seeds official Nashik 2027 crowd-safety infrastructure:
 * - Real geographic sectors (Ramkund, Tapovan, Sadhugram, Godavari Pavilion)
 * - Administrative, Volunteer, and Pilgrim users with verified permissions
 * - Pre-registered pilgrim with tamper-resistant opaque QR wristband
 * - Demonstrates end-to-end Lost Person flow for NMC & Mayor presentation:
 *   Report Lost -> Register Found -> Biometric Matching -> Control Room Review Lock
 *   -> Confirmation -> Handover OTP -> Reunited -> Chain of Custody & Privacy Scrubbing
 */

require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { connectDB } = require('../config/db');
const {
  User,
  Zone,
  FamilyMember,
  LostPersonCase,
  FoundPerson,
  MatchCandidate,
  SystemConfig,
} = require('../models');
const {
  ROLES,
  CASE_STATUS,
  MATCH_STATUS,
  CONSENT_STATUS,
} = require('../constants/lostPersonConstants');
const { generateOpaqueQRToken } = require('../services/qr.service');
const { transition } = require('../modules/lostPerson/stateMachine/caseStateMachine');
const {
  acquireReviewerLock,
  confirmMatch,
} = require('../modules/lostPerson/services/matchReviewService');
const {
  generateHandoverOtp,
  verifyHandoverOtp,
} = require('../modules/lostPerson/services/handoverService');
const { recordCustodyAction } = require('../modules/lostPerson/services/custodyService');
const anonymisationService = require('../modules/lostPerson/services/anonymisationService');
const logger = require('../config/logger');

async function seedNashik2027(runDemo = true) {
  await connectDB();
  logger.info('========================================================');
  logger.info('🚩 SMART KUMBH MELA 2027 (NASHIK) — SYSTEM SEED & DEMO');
  logger.info('========================================================');

  // 1. Ensure Global SystemConfig
  const globalConfig = await SystemConfig.getGlobalConfig();
  logger.info('Global system tunables active', {
    highThreshold: `${globalConfig.matchingThresholdHigh}%`,
    lowThreshold: `${globalConfig.matchingThresholdLow}%`,
    escalationMinutes: globalConfig.escalationTimeoutMinutes,
  });

  // 2. Seed Users First
  const passwordHash = await bcrypt.hash('KumbhSafety2027!', 10);
  const usersData = [
    {
      name: 'Dr. Pravin Pawar (Super Admin)',
      phone: '+919800000001',
      email: 'superadmin@nashik2027.gov.in',
      role: ROLES.SUPERADMIN,
    },
    {
      name: 'Inspector Vijay Rane (Control Room Lead)',
      phone: '+919800000002',
      email: 'controlroom@nashik2027.gov.in',
      role: ROLES.ADMIN,
    },
    {
      name: 'Sunita Deshmukh (Tapovan Help Booth Volunteer)',
      phone: '+919800000003',
      email: 'volunteer.tapovan@nashik2027.gov.in',
      role: ROLES.VOLUNTEER,
    },
    {
      name: 'Anand Patil (Visiting Pilgrim Guardian)',
      phone: '+919800000004',
      email: 'pilgrim.patil@example.com',
      role: ROLES.VISITOR,
    },
  ];

  const seededUsers = {};
  for (const u of usersData) {
    let user = await User.findOne({ phone: u.phone });
    if (!user) {
      user = await User.create({
        ...u,
        passwordHash,
      });
    }
    seededUsers[u.role] = user;
  }
  logger.info('✅ Seeded administrative, volunteer, and visitor users');

  // 3. Seed Geographic Safety Zones with Boundaries
  const controlRoomLead = seededUsers[ROLES.ADMIN];
  const zonesData = [
    {
      name: 'Ramkund Ghat — Sector 1',
      centerLng: 73.7915,
      centerLat: 19.9975,
    },
    {
      name: 'Tapovan Pilgrim Holding Camp — Sector 2',
      centerLng: 73.8182,
      centerLat: 19.9880,
    },
    {
      name: 'Sadhugram Sector 3',
      centerLng: 73.8050,
      centerLat: 20.0050,
    },
    {
      name: 'Godavari Aarti Pavilion — Sector 4',
      centerLng: 73.7940,
      centerLat: 19.9990,
    },
  ];

  const zones = [];
  for (const z of zonesData) {
    let zone = await Zone.findOne({ name: z.name });
    if (!zone) {
      const d = 0.005;
      const poly = [
        [
          [z.centerLng - d, z.centerLat - d],
          [z.centerLng + d, z.centerLat - d],
          [z.centerLng + d, z.centerLat + d],
          [z.centerLng - d, z.centerLat + d],
          [z.centerLng - d, z.centerLat - d],
        ],
      ];
      zone = await Zone.create({
        name: z.name,
        boundary: {
          type: 'Polygon',
          coordinates: poly,
        },
        zoneAdminId: controlRoomLead._id,
        facilities: [
          {
            type: 'help_desk',
            name: `${z.name} Primary Help Desk`,
            location: { type: 'Point', coordinates: [z.centerLng, z.centerLat] },
          },
        ],
      });
    }
    zones.push(zone);
  }
  logger.info(`✅ Seeded ${zones.length} Nashik 2027 safety zones`);

  // Update user zone assignments
  await User.updateOne({ _id: seededUsers[ROLES.VOLUNTEER]._id }, { $set: { zoneId: zones[1]._id } });
  await User.updateOne({ _id: seededUsers[ROLES.ADMIN]._id }, { $set: { zoneId: zones[0]._id } });

  // 4. Seed Pre-Registered Family Member with Opaque QR Wristband
  const guardian = seededUsers[ROLES.VISITOR];
  let member = await FamilyMember.findOne({ guardianContact: guardian.phone, name: 'Aarav Patil' });
  if (!member) {
    const rawPassphrase = 'AaravNashik2027';
    const passphraseHash = await bcrypt.hash(rawPassphrase, 10);
    const opaqueQr = generateOpaqueQRToken();

    member = await FamilyMember.create({
      registeredBy: guardian._id,
      name: 'Aarav Patil',
      age: 7,
      gender: 'male',
      guardianName: guardian.name,
      guardianContact: guardian.phone,
      address: 'Panchavati Camp Block 4, Nashik',
      passphraseHash,
      consent: {
        status: CONSENT_STATUS.VERIFIED,
        given: true,
        timestamp: new Date(),
        guardianName: guardian.name,
      },
      opaqueToken: opaqueQr,
      digitalQR: opaqueQr,
    });
  }
  logger.info('✅ Pre-registered pilgrim with verified consent & opaque QR wristband', {
    memberId: member._id,
    qrTokenPrefix: (member.opaqueToken || member.digitalQR || '').slice(0, 16) + '...',
  });

  if (!runDemo) {
    await mongoose.connection.close();
    return;
  }

  // ========================================================
  // 5. LIVE CIVIC SAFETY DEMONSTRATION WORKFLOW
  // ========================================================
  logger.info('\n--------------------------------------------------------');
  logger.info('🎬 COMMENCING LIVE LOST PERSON REUNION SIMULATION');
  logger.info('--------------------------------------------------------');

  // Clean up any previous demo runs (idempotent)
  await Promise.all([
    LostPersonCase.deleteMany({ familyMemberId: member._id }),
    FoundPerson.deleteMany({ reportedBy: seededUsers[ROLES.VOLUNTEER]._id }),
    MatchCandidate.deleteMany({ sourceType: 'found_person' }),
  ]);

  // STEP 1: Pilgrim reports child missing at Ramkund Ghat
  logger.info('👉 STEP 1: Pilgrim reports child missing at Ramkund Ghat...');
  const lostCase = await LostPersonCase.create({
    familyMemberId: member._id,
    raisedBy: guardian._id,
    name: member.name,
    age: member.age,
    gender: member.gender,
    clothingDescription: 'Orange saffron kurta, brown sandals',
    contactPhone: guardian.phone,
    lastSeenLocation: {
      type: 'Point',
      coordinates: [zonesData[0].centerLng, zonesData[0].centerLat],
      description: 'Ramkund Step 4 near Godavari Ghat',
    },
    status: CASE_STATUS.SEARCHING,
  });
  logger.info('Case created and transitioned to SEARCHING', { caseId: lostCase._id });

  // STEP 2: Volunteer at Tapovan Camp registers found unaccompanied child
  logger.info('\n👉 STEP 2: Tapovan Help Booth volunteer registers found unaccompanied child...');
  const foundPerson = await FoundPerson.create({
    reportedBy: seededUsers[ROLES.VOLUNTEER]._id,
    currentCustodyPoint: zones[1]._id,
    estimatedAge: 7,
    gender: 'male',
    description: 'Child found wandering near Tapovan holding area in orange kurta',
    status: 'unmatched',
  });

  // Record initial intake in CustodyLog
  await recordCustodyAction({
    foundPersonId: foundPerson._id,
    action: 'intake',
    handlerId: seededUsers[ROLES.VOLUNTEER]._id,
    custodyLocation: zones[1].name,
    notes: 'Child brought in safely by crowd volunteers',
  });
  logger.info('Found person registered & intake logged in CustodyLog', { foundPersonId: foundPerson._id });

  // STEP 3: AI Vector Matching Computes High Confidence Match
  logger.info('\n👉 STEP 3: Biometric engine matches found child against active cases...');
  const matchCandidate = await MatchCandidate.create({
    caseId: lostCase._id,
    foundPersonId: foundPerson._id,
    confidenceScore: 89.5,
    sourceType: 'found_person',
    status: MATCH_STATUS.PENDING,
  });

  // Transition case to MATCH_PENDING_REVIEW
  await transition(lostCase, CASE_STATUS.MATCH_PENDING_REVIEW, {
    id: seededUsers[ROLES.ADMIN]._id,
    role: ROLES.ADMIN,
  }, 'Biometric match identified above 80% threshold');
  logger.info('Match candidate generated (89.5% confidence) -> Case moved to MATCH_PENDING_REVIEW');

  // STEP 4: Control Room Reviewer locks candidate and confirms match
  logger.info('\n👉 STEP 4: Control Room Lead acquires reviewer lock and confirms match...');
  await acquireReviewerLock(matchCandidate._id, seededUsers[ROLES.ADMIN]);
  logger.info('Reviewer lock acquired (30-second heartbeat active)');

  await confirmMatch(matchCandidate._id, seededUsers[ROLES.ADMIN], 'Visual confirmation with guardian photo verified');
  logger.info('Match confirmed by Control Room Lead -> Case moved to MATCH_CONFIRMED');

  // STEP 5: Secure Handover OTP Generated
  logger.info('\n👉 STEP 5: Generating secure 6-digit Handover OTP...');
  const { plainOtp, expiresAt } = await generateHandoverOtp(lostCase._id);
  logger.info(`🔑 One-Time Handover Code Generated: [ ${plainOtp} ] (Expires: ${expiresAt.toISOString()})`);
  logger.info('📲 Dispatched to Guardian via SMS & Kumbh Sahayak Mobile App');

  // Transition to FAMILY_INFORMED
  const confirmedCase = await LostPersonCase.findById(lostCase._id);
  await transition(confirmedCase, CASE_STATUS.FAMILY_INFORMED, {
    id: seededUsers[ROLES.ADMIN]._id,
    role: ROLES.ADMIN,
  }, 'Guardian notified with secure handover OTP');

  // STEP 6: Guardian presents OTP at Tapovan Camp Reunion Desk
  logger.info('\n👉 STEP 6: Guardian arrives at Tapovan Camp and presents OTP to Officer...');
  await verifyHandoverOtp(
    lostCase._id,
    plainOtp,
    seededUsers[ROLES.ADMIN],
    'Reunion verified in person with Aadhaar and family matching'
  );

  // Record reunion in CustodyLog
  await recordCustodyAction({
    caseId: lostCase._id,
    foundPersonId: foundPerson._id,
    action: 'reunion',
    handlerId: seededUsers[ROLES.ADMIN]._id,
    custodyLocation: zones[1].name,
    notes: 'Child safely reunited with guardian Anand Patil',
  });
  logger.info('🎉 Handover OTP verified successfully! Case status: REUNITED');

  // STEP 7: Data Retention & GDPR Privacy Scrubbing
  logger.info('\n👉 STEP 7: Demonstrating GDPR / Data Minimization Privacy Scrubbing...');
  const scrubResult = await anonymisationService.anonymizeCase(
    lostCase._id,
    seededUsers[ROLES.SUPERADMIN],
    'Civic Demonstration Data Privacy Scrubbing'
  );
  logger.info('🛡️ Case anonymized: PII & embeddings wiped; NMC crowd metrics preserved', scrubResult);

  // STEP 8: Seed realistic active field cases for live testing & UI verification
  logger.info('\n👉 STEP 8: Seeding realistic active cases for live Volunteer & Admin testing...');
  await LostPersonCase.deleteMany({ name: { $in: ['Lockout Test Child', 'Aarav Sharma', 'Meera Deshmukh', 'Rohan Patil', 'Kavita Verma'] } });
  
  const activeCasesData = [
    {
      name: 'Aarav Sharma',
      age: 8,
      gender: 'male',
      clothingDescription: 'Yellow t-shirt and blue shorts, carrying red water bottle',
      contactPhone: '+919822001122',
      status: CASE_STATUS.SEARCHING,
      raisedBy: seededUsers[ROLES.VISITOR]._id,
      lastSeenLocation: {
        type: 'Point',
        coordinates: [73.791, 20.006],
        description: 'Ramkund Main Steps near Laxman Jhula bridge',
      },
      lastSeenTime: new Date(Date.now() - 15 * 60 * 1000), // 15 mins ago
      isAnonymized: false,
    },
    {
      name: 'Rohan Patil',
      age: 9,
      gender: 'male',
      clothingDescription: 'White Kurta and brown sandals',
      contactPhone: '+919800000004',
      status: CASE_STATUS.MATCH_CONFIRMED,
      raisedBy: seededUsers[ROLES.VISITOR]._id,
      matchedZone: zones[1]._id, // Tapovan Camp
      lastSeenLocation: {
        type: 'Point',
        coordinates: [73.818, 19.996],
        description: 'Tapovan Pilgrim Holding Camp Sector 2 entrance',
      },
      lastSeenTime: new Date(Date.now() - 30 * 60 * 1000),
      isAnonymized: false,
    },
    {
      name: 'Meera Deshmukh',
      age: 64,
      gender: 'female',
      clothingDescription: 'Green floral saree, spectacles',
      contactPhone: '+919823456789',
      status: CASE_STATUS.SEARCHING,
      raisedBy: seededUsers[ROLES.VISITOR]._id,
      lastSeenLocation: {
        type: 'Point',
        coordinates: [73.792, 20.007],
        description: 'Godavari Aarti Pavilion Steps',
      },
      lastSeenTime: new Date(Date.now() - 40 * 60 * 1000),
      isAnonymized: false,
    },
    {
      name: 'Kavita Verma',
      age: 71,
      gender: 'female',
      clothingDescription: 'Maroon salwar suit with silver wristband',
      contactPhone: '+919822119988',
      status: CASE_STATUS.ESCALATED,
      raisedBy: seededUsers[ROLES.VISITOR]._id,
      matchedZone: zones[0]._id, // Ramkund
      lastSeenLocation: {
        type: 'Point',
        coordinates: [73.790, 20.005],
        description: 'Ramkund Sacred Ghat - Sector 1',
      },
      lastSeenTime: new Date(Date.now() - 90 * 60 * 1000),
      isAnonymized: false,
    },
  ];

  for (const c of activeCasesData) {
    await LostPersonCase.create(c);
  }
  logger.info('✅ Seeded 4 realistic active cases across Ramkund and Tapovan sectors');

  logger.info('\n========================================================');
  logger.info('🏁 NASHIK 2027 CIVIC DEMONSTRATION SUCCESSFULLY EXECUTED');
  logger.info('========================================================');

  await mongoose.connection.close();
}

if (require.main === module) {
  seedNashik2027(true)
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Seed / Demo failed:', err);
      process.exit(1);
    });
}

module.exports = {
  seedNashik2027,
};
