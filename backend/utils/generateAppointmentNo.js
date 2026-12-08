// Generate unique appointment number: MS + epoch ms + 3 random digits
const generateAppointmentNo = () => {
  const randomDigits = Math.floor(100 + Math.random() * 900);
  return `MS${Date.now()}${randomDigits}`;
};

module.exports = generateAppointmentNo;
