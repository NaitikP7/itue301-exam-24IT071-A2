const ALLOWED_SLOTS = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '12:30',
];

const VISIT_TYPES = ['in-person', 'video'];

const APPOINTMENT_STATUSES = [
  'booked',
  'checked-in',
  'in-consultation',
  'completed',
  'cancelled',
];

// Forward-only progression for doctor status updates (cancelled is terminal)
const STATUS_FLOW = ['booked', 'checked-in', 'in-consultation', 'completed'];

const DOCTORS_CACHE_KEY = 'doctors:all';

// Video consultations receive a 20% discount rounded to the nearest rupee
const calculateFee = (consultationFee, visitType) => {
  if (visitType === 'video') {
    return Math.round(consultationFee * 0.8);
  }
  return consultationFee;
};

module.exports = {
  ALLOWED_SLOTS,
  VISIT_TYPES,
  APPOINTMENT_STATUSES,
  STATUS_FLOW,
  DOCTORS_CACHE_KEY,
  calculateFee,
};
