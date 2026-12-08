const appointmentEvents = require('../events/appointmentEvents');

// Simulate an asynchronous SMS gateway delay of 2 seconds
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

appointmentEvents.on('appointment-booked', async (payload) => {
  try {
    console.log(
      `[REMINDER] start ${new Date().toISOString()} | ${payload.appointmentNo} (${payload.doctorName}, ${payload.timeSlot})`
    );
    await wait(2000);
    console.log(
      `[REMINDER] done ${new Date().toISOString()} | ${payload.appointmentNo}`
    );
  } catch (err) {
    // Never let an async listener failure crash the Express process
    console.error(`[REMINDER] error: ${err.message}`);
  }
});
