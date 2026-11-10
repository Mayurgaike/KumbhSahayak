require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { connectDB } = require('../config/db');
const { User, Zone } = require('../models');

async function createAdminAndVolunteer() {
  await connectDB();

  // Find Zone A or the first zone available
  let zone = await Zone.findOne({ name: /Main Gate/i });
  if (!zone) {
    zone = await Zone.findOne();
  }

  if (!zone) {
    console.error('No zones found in database! Please ensure zones exist first.');
    process.exit(1);
  }

  console.log(`Using Zone: "${zone.name}" (ID: ${zone._id})`);

  // Admin credentials
  const adminPassword = 'Admin@123';
  const adminPasswordHash = await bcrypt.hash(adminPassword, 10);
  const adminData = {
    role: 'admin',
    name: 'Kumbh Admin',
    phone: '+919876500001',
    email: 'admin@kumbhsahayak.com',
    passwordHash: adminPasswordHash,
    zoneId: zone._id,
    department: 'general',
    isActive: true,
  };

  const admin = await User.findOneAndUpdate(
    { phone: adminData.phone },
    adminData,
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  // Volunteer credentials
  const volunteerPassword = 'Volunteer@123';
  const volunteerPasswordHash = await bcrypt.hash(volunteerPassword, 10);
  const volunteerData = {
    role: 'volunteer',
    name: 'Kumbh Volunteer',
    phone: '+919876500002',
    email: 'volunteer@kumbhsahayak.com',
    passwordHash: volunteerPasswordHash,
    zoneId: zone._id,
    department: 'general',
    isActive: true,
  };

  const volunteer = await User.findOneAndUpdate(
    { phone: volunteerData.phone },
    volunteerData,
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  console.log('----------------------------------------------------');
  console.log('SUCCESS: Admin and Volunteer created in MongoDB:');
  console.log('----------------------------------------------------');
  console.log('ADMIN:');
  console.log('  Role:    ', admin.role);
  console.log('  Name:    ', admin.name);
  console.log('  Phone:   ', admin.phone);
  console.log('  Email:   ', admin.email);
  console.log('  Password:', adminPassword);
  console.log('  Zone:    ', zone.name, `(${admin.zoneId})`);
  console.log('----------------------------------------------------');
  console.log('VOLUNTEER:');
  console.log('  Role:    ', volunteer.role);
  console.log('  Name:    ', volunteer.name);
  console.log('  Phone:   ', volunteer.phone);
  console.log('  Email:   ', volunteer.email);
  console.log('  Password:', volunteerPassword);
  console.log('  Zone:    ', zone.name, `(${volunteer.zoneId})`);
  console.log('----------------------------------------------------');

  await mongoose.connection.close();
}

createAdminAndVolunteer().catch((err) => {
  console.error('Error creating users:', err);
  process.exit(1);
});

