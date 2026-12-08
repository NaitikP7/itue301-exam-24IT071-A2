const mongoose = require('mongoose');
const Doctor = require('../models/Doctor');
const asyncHandler = require('../utils/asyncHandler');
const cache = require('../utils/cache');
const { DOCTORS_CACHE_KEY } = require('../utils/constants');

// GET /api/v1/doctors
const getDoctors = asyncHandler(async (req, res) => {
  const cachedDoctors = cache.get(DOCTORS_CACHE_KEY);
  if (cachedDoctors) {
    res.set('X-Cache', 'HIT');
    return res.status(200).json({
      success: true,
      data: cachedDoctors,
    });
  }

  const doctors = await Doctor.find().sort({ name: 1 }).lean();
  cache.set(DOCTORS_CACHE_KEY, doctors);
  res.set('X-Cache', 'MISS');

  res.status(200).json({
    success: true,
    data: doctors,
  });
});

// PATCH /api/v1/doctors/:id
const updateDoctorAvailability = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid doctor ID.',
    });
  }

  const doctor = await Doctor.findById(id);
  if (!doctor) {
    return res.status(404).json({
      success: false,
      message: 'Doctor not found.',
    });
  }

  if (req.body && typeof req.body.isAvailable === 'boolean') {
    doctor.isAvailable = req.body.isAvailable;
  } else {
    doctor.isAvailable = !doctor.isAvailable;
  }

  await doctor.save();
  cache.del(DOCTORS_CACHE_KEY);

  res.status(200).json({
    success: true,
    data: doctor,
  });
});

module.exports = { getDoctors, updateDoctorAvailability };
