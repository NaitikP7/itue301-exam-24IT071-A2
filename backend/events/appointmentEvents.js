const EventEmitter = require('events');

class AppointmentEvents extends EventEmitter {}

// Single shared event bus for appointment lifecycle events
module.exports = new AppointmentEvents();
