require('dotenv').config();
const bcrypt = require('bcrypt');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Doctor = require('../models/Doctor');
const Appointment = require('../models/Appointment');

const seedData = async () => {
  await connectDB();

  // Clear existing records so the seed script is safely re-runnable
  await Appointment.deleteMany({});
  await Doctor.deleteMany({});
  await User.deleteMany({});

  const hashedPassword = await bcrypt.hash('Password123', 10);

  const users = await User.insertMany([
    {
      name: 'Aarav Patel',
      email: 'patient@medislot.in',
      password: hashedPassword,
      phone: '9876543210',
      role: 'patient',
    },
    {
      name: 'Dr. Kavita Mehta',
      email: 'doctor@medislot.in',
      password: hashedPassword,
      phone: '9876543211',
      role: 'doctor',
    },
    {
      name: 'Clinic Admin',
      email: 'admin@medislot.in',
      password: hashedPassword,
      phone: '9876543212',
      role: 'admin',
    },
  ]);

  const doctors = await Doctor.insertMany([
    {
      name: 'Dr. Kavita Mehta',
      specialization: 'General Medicine',
      consultationFee: 500,
      isAvailable: true,
    },
    {
      name: 'Dr. Rohan Desai',
      specialization: 'Cardiology',
      consultationFee: 1200,
      isAvailable: true,
    },
    {
      name: 'Dr. Sneha Joshi',
      specialization: 'Dermatology',
      consultationFee: 700,
      isAvailable: false,
    },
  ]);

  console.log(`Seeded ${users.length} users and ${doctors.length} doctors.`);
  console.log('Demo credentials (password for all: Password123):');
  console.log('  Patient -> patient@medislot.in');
  console.log('  Doctor  -> doctor@medislot.in');
  console.log('  Admin   -> admin@medislot.in');

  await mongoose.connection.close();
};

seedData().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
