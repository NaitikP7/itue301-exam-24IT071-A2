const mongoose = require('mongoose');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const asyncHandler = require('../utils/asyncHandler');
const generateAppointmentNo = require('../utils/generateAppointmentNo');
const appointmentEvents = require('../events/appointmentEvents');
const { STATUS_FLOW, calculateFee } = require('../utils/constants');

// POST /api/v1/appointments
const createAppointment = asyncHandler(async (req, res) => {
  const { doctorId, normalizedDate, timeSlot, visitType } = req.body;

  const doctor = await Doctor.findById(doctorId);
  if (!doctor || !doctor.isAvailable) {
    return res.status(400).json({
      success: false,
      message: 'Selected doctor does not exist or is currently unavailable.',
    });
  }

  // Prevent double-booking on non-cancelled slots
  const existing = await Appointment.findOne({
    doctorId,
    date: normalizedDate,
    timeSlot,
    status: { $ne: 'cancelled' },
  });

  if (existing) {
    return res.status(409).json({
      success: false,
      message: 'Slot already taken for this doctor on the selected date.',
    });
  }

  // Always calculate fee and derive patientId on the server
  const fee = calculateFee(doctor.consultationFee, visitType);
  const appointmentNo = generateAppointmentNo();

  const appointment = await Appointment.create({
    appointmentNo,
    patientId: req.user.id,
    doctorId: doctor._id,
    date: normalizedDate,
    timeSlot,
    visitType,
    fee,
    status: 'booked',
  });

  const populated = await Appointment.findById(appointment._id).populate(
    'doctorId',
    'name specialization'
  );

  // Fire-and-forget async reminder event; never delay or fail the 201 response
  try {
    appointmentEvents.emit('appointment-booked', {
      appointmentNo: appointment.appointmentNo,
      doctorName: doctor.name,
      date: normalizedDate.toISOString().slice(0, 10),
      timeSlot,
    });
  } catch (err) {
    console.error('Failed to emit appointment-booked event:', err.message);
  }

  res.status(201).json({
    success: true,
    data: populated,
  });
});

// GET /api/v1/appointments/my
const getMyAppointments = asyncHandler(async (req, res) => {
  const appointments = await Appointment.find({ patientId: req.user.id })
    .sort({ date: -1 })
    .populate('doctorId', 'name specialization');

  res.status(200).json({
    success: true,
    data: appointments,
  });
});

// PATCH /api/v1/appointments/:id/cancel
const cancelAppointment = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid appointment ID.',
    });
  }

  const appointment = await Appointment.findById(id);
  if (!appointment) {
    return res.status(404).json({
      success: false,
      message: 'Appointment not found.',
    });
  }

  if (appointment.patientId.toString() !== req.user.id) {
    return res.status(403).json({
      success: false,
      message: 'Forbidden: you can only cancel your own appointments.',
    });
  }

  if (appointment.status !== 'booked') {
    return res.status(400).json({
      success: false,
      message: `Cannot cancel an appointment with status '${appointment.status}'.`,
    });
  }

  appointment.status = 'cancelled';
  await appointment.save();

  const populated = await Appointment.findById(appointment._id).populate(
    'doctorId',
    'name specialization'
  );

  res.status(200).json({
    success: true,
    data: populated,
  });
});

// PATCH /api/v1/appointments/:id/status
const updateAppointmentStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid appointment ID.',
    });
  }

  const appointment = await Appointment.findById(id);
  if (!appointment) {
    return res.status(404).json({
      success: false,
      message: 'Appointment not found.',
    });
  }

  const currentIndex = STATUS_FLOW.indexOf(appointment.status);
  if (currentIndex === -1 || currentIndex === STATUS_FLOW.length - 1) {
    return res.status(400).json({
      success: false,
      message: `Cannot advance status from '${appointment.status}'.`,
    });
  }

  const nextStatus = STATUS_FLOW[currentIndex + 1];
  const requestedStatus = req.body ? req.body.status : undefined;

  if (requestedStatus !== undefined && requestedStatus !== nextStatus) {
    return res.status(400).json({
      success: false,
      message: `Invalid status transition. Next allowed status is '${nextStatus}'.`,
    });
  }

  appointment.status = nextStatus;
  await appointment.save();

  const populated = await Appointment.findById(appointment._id).populate(
    'doctorId',
    'name specialization'
  );

  res.status(200).json({
    success: true,
    data: populated,
  });
});

module.exports = {
  createAppointment,
  getMyAppointments,
  cancelAppointment,
  updateAppointmentStatus,
};
