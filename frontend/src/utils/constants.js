export const ALLOWED_SLOTS = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '12:30',
];

export const VISIT_TYPES = ['in-person', 'video'];

export const APPOINTMENT_STATUSES = [
  'booked',
  'checked-in',
  'in-consultation',
  'completed',
  'cancelled',
];

// Video visits are 80% of the doctor's consultation fee, rounded to nearest rupee
export const calculateFee = (consultationFee, visitType) => {
  if (!consultationFee) return 0;
  if (visitType === 'video') {
    return Math.round(consultationFee * 0.8);
  }
  return consultationFee;
};
