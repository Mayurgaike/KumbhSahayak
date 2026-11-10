require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { connectDB } = require('../config/db');
const { User } = require('../models');

async function createSuperAdmin() {
  await connectDB();

  const superAdminPassword = 'SuperAdmin@123';
  const passwordHash = await bcrypt.hash(superAdminPassword, 10);

  const superAdminData = {
    role: 'superadmin',
    name: 'Kumbh Super Admin',
    phone: '+919876500000',
    email: 'superadmin@kumbhsahayak.com',
    passwordHash: passwordHash,
    zoneId: null,
    department: 'general',
    isActive: true,
  };

  const superAdmin = await User.findOneAndUpdate(
    { phone: superAdminData.phone },
    superAdminData,
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  console.log('----------------------------------------------------');
  console.log('SUCCESS: Super Admin created in MongoDB:');
  console.log('----------------------------------------------------');
  console.log('SUPER ADMIN:');
  console.log('  Role:    ', superAdmin.role);
  console.log('  Name:    ', superAdmin.name);
  console.log('  Phone:   ', superAdmin.phone);
  console.log('  Email:   ', superAdmin.email);
  console.log('  Password:', superAdminPassword);
  console.log('  Zone:     Global Access (All Zones)');
  console.log('----------------------------------------------------');

  await mongoose.connection.close();
}

createSuperAdmin().catch((err) => {
  console.error('Error creating super admin:', err);
  process.exit(1);
});

