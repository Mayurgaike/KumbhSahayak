const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { connectDB } = require('../src/config/db');
const {
  FoundPerson,
  LostPersonCase,
  MatchCandidate,
  Zone,
} = require('../src/models');
const {
  registerFoundPerson,
  getFoundPersonMatches,
} = require('../src/modules/lostPerson/services/foundPersonService');
const {
  confirmMatch,
} = require('../src/modules/lostPerson/services/matchReviewService');
const { CASE_STATUS, MATCH_STATUS, ROLES } = require('../src/constants/lostPersonConstants');

test('Volunteer Found Person Registration & Immediate Comparison', async (t) => {
  await connectDB();

  let testZone = null;
  let createdTestZone = false;
  let lostCase = null;
  let foundPerson = null;

  try {
    // Setup test zone & volunteer
    testZone = await Zone.findOne();
    if (!testZone) {
      testZone = await Zone.create({
        name: `Sector 5 Ramkund Test ${Date.now()}`,
        code: `S5_${Date.now()}`,
        zoneAdminId: new mongoose.Types.ObjectId(),
        boundary: {
          type: 'Polygon',
          coordinates: [
            [
              [73.78, 19.99],
              [73.79, 19.99],
              [73.79, 20.00],
              [73.78, 20.00],
              [73.78, 19.99],
            ],
          ],
        },
      });
      createdTestZone = true;
    }

    const volunteer = {
      id: new mongoose.Types.ObjectId().toString(),
      role: ROLES.VOLUNTEER,
      name: 'Test Field Volunteer',
    };

    // 1. Create an active lost person complaint in Sector 5 for an 8yo male child
    lostCase = await LostPersonCase.create({
      raisedBy: new mongoose.Types.ObjectId(),
      name: 'Aarav Sharma',
      age: 8,
      gender: 'male',
      clothingDescription: 'Yellow t-shirt, blue denim shorts',
      matchedZone: testZone._id,
      lastSeenLocation: {
        type: 'Point',
        coordinates: [73.785, 19.998],
        description: 'Near Ramkund Ghat 3',
      },
      status: CASE_STATUS.SEARCHING,
      contactPhone: '+919876543210',
      idempotencyKey: `case_fp_test_${Date.now()}`,
    });

    // 2. Volunteer registers found person with matching attributes
    foundPerson = await registerFoundPerson(
      {
        estimatedAge: 8,
        gender: 'male',
        description: 'Wearing yellow t-shirt and shorts, speaks Hindi, found crying at help booth',
        currentCustodyPoint: testZone._id.toString(),
        locationDescription: 'Ramkund Help Booth 5',
      },
      volunteer
    );

    assert.ok(foundPerson._id, 'Found person should be created');
    assert.equal(foundPerson.gender, 'male');
    assert.equal(foundPerson.estimatedAge, 8);

    // 3. Check immediate candidate matches returned
    const matchResult = await getFoundPersonMatches(foundPerson._id);
    assert.ok(matchResult.candidates, 'Candidates array should exist');
    assert.ok(matchResult.candidates.length > 0, 'Should find at least 1 demographic match candidate');

    const matchedCandidate = matchResult.candidates.find(
      (c) => (c.caseId?._id || c.caseId).toString() === lostCase._id.toString()
    );
    assert.ok(matchedCandidate, 'Candidate matching test case should exist in results');
    assert.ok(matchedCandidate.confidenceScore >= 60, `Confidence score ${matchedCandidate.confidenceScore} should meet or exceed 60%`);

    // 4. Volunteer confirms match from the scene
    const confirmResult = await confirmMatch(matchedCandidate._id, volunteer, 'Visual confirmation by volunteer');
    assert.ok(confirmResult.candidate, 'Candidate confirmed');
    assert.equal(confirmResult.candidate.status, MATCH_STATUS.CONFIRMED);
    assert.equal(confirmResult.caseDoc.status, CASE_STATUS.FAMILY_INFORMED);
    assert.ok(confirmResult.plainOtp, '6-digit handover OTP should be generated');

  } catch (err) {
    console.error('TEST ERROR STACK:', err.stack);
    throw err;
  } finally {
    // Clean up test data
    if (foundPerson?._id) {
      await FoundPerson.deleteOne({ _id: foundPerson._id });
      await MatchCandidate.deleteMany({ foundPersonId: foundPerson._id });
    }
    if (lostCase?._id) {
      await LostPersonCase.deleteOne({ _id: lostCase._id });
    }
    if (createdTestZone && testZone?._id) {
      await Zone.deleteOne({ _id: testZone._id });
    }
    await mongoose.connection.close();
  }
});
