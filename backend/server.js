require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const requestLogger = require('./middleware/requestLogger');
const notFoundHandler = require('./middleware/notFoundHandler');
const globalErrorHandler = require('./middleware/globalErrorHandler');

// Task 5(c): Register event listener once at startup
require('./listeners/reminderListener');

const authRoutes = require('./routes/authRoutes');
const doctorRoutes = require('./routes/doctorRoutes');
const appointmentRoutes = require('./routes/appointmentRoutes');

const app = express();

// Task 3: requestLogger (global, applied to every request, registered first)
app.use(requestLogger);

app.use(
  cors({
    origin: 'http://localhost:5173',
    exposedHeaders: ['X-Cache'],
  })
);

app.use(express.json());

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/doctors', doctorRoutes);
app.use('/api/v1/appointments', appointmentRoutes);

// Task 3: 404 and global error handlers registered last
app.use(notFoundHandler);
app.use(globalErrorHandler);

const PORT = process.env.PORT || 5000;

connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`MediSlot backend running on port ${PORT}`);
  });
});
