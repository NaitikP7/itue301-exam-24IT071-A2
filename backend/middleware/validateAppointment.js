const mongoose = require('mongoose');
const { ALLOWED_SLOTS, VISIT_TYPES } = require('../utils/constants');

// Validate appointment payload before any database query runs
const validateAppointment = (req, res, next) => {
  const { doctorId, date, timeSlot, visitType = 'in-person' } = req.body;

  if (!doctorId || !mongoose.isValidObjectId(doctorId)) {
    return res.status(400).json({
      success: false,
      message: 'Valid doctorId is required.',
    });
  }

  if (!date || typeof date !== 'string') {
    return res.status(400).json({
      success: false,
      message: 'Appointment date is required (YYYY-MM-DD).',
    });
  }

  // Extract YYYY-MM-DD and verify it parses to a real calendar date
  const datePart = date.trim().slice(0, 10);
  const parsedDate = new Date(`${datePart}T00:00:00.000Z`);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(datePart) ||
    Number.isNaN(parsedDate.getTime()) ||
    parsedDate.toISOString().slice(0, 10) !== datePart
  ) {
    return res.status(400).json({
      success: false,
      message: 'Invalid appointment date format.',
    });
  }

  // Compare date-only against today (today is allowed; past dates rejected)
  const now = new Date();
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
    2,
    '0'
  )}-${String(now.getDate()).padStart(2, '0')}`;

  if (datePart < todayStr) {
    return res.status(400).json({
      success: false,
      message: 'Appointment date cannot be in the past.',
    });
  }

  if (!timeSlot || !ALLOWED_SLOTS.includes(timeSlot)) {
    return res.status(400).json({
      success: false,
      message: `Invalid timeSlot. Allowed slots: ${ALLOWED_SLOTS.join(', ')}.`,
    });
  }

  if (!VISIT_TYPES.includes(visitType)) {
    return res.status(400).json({
      success: false,
      message: `Invalid visitType. Allowed types: ${VISIT_TYPES.join(', ')}.`,
    });
  }

  // Normalize date to midnight UTC and visitType for the controller
  req.body.normalizedDate = parsedDate;
  req.body.visitType = visitType;
  next();
};

module.exports = validateAppointment;
