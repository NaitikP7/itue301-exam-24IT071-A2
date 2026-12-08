# VIVA_NOTES.md — MediSlot File-by-File Guide

## Backend

- `backend/server.js`: Entry point that loads `.env`, registers `reminderListener` once at startup, connects to MongoDB, attaches `requestLogger` globally first, configures CORS (exposing `X-Cache`), mounts `/api/v1/auth`, `/api/v1/doctors`, and `/api/v1/appointments`, and registers `notFoundHandler` and `globalErrorHandler` last.
- `backend/config/db.js`: Connects Mongoose to `MONGO_URI` from `.env`, logs the connected host on success, and calls `process.exit(1)` on failure so the server never runs without a database.
- `backend/utils/constants.js`: Holds shared domain constants (`ALLOWED_SLOTS`, `VISIT_TYPES`, `APPOINTMENT_STATUSES`, `STATUS_FLOW`, `DOCTORS_CACHE_KEY`) and `calculateFee()` (20% discount rounded via `Math.round` for `video` visits) so business rules stay in one place.
- `backend/utils/asyncHandler.js`: Wraps async Express controllers and forwards any rejected promise to `next(err)` so `globalErrorHandler` catches errors without repetitive `try/catch` blocks.
- `backend/utils/generateAppointmentNo.js`: Generates a unique booking reference (`MS` + epoch milliseconds + 3 random digits) on the server during appointment creation.
- `backend/utils/cache.js`: Exports a single shared `NodeCache` instance with `stdTTL: 60` seconds for caching `GET /api/v1/doctors`.
- `backend/models/User.js`: Mongoose schema for `User` with `timestamps: true`, required `name` and unique lowercase `email`, `password` (`select: false`), 10-digit `phone` regex `match`, and `role` enum (`patient | doctor | admin`).
- `backend/models/Doctor.js`: Mongoose schema for `Doctor` with `timestamps: true`, required `name` and `specialization`, `consultationFee` (`min: 100`, `max: 5000`), and `isAvailable` boolean.
- `backend/models/Appointment.js`: Mongoose schema for `Appointment` with `timestamps: true`, unique `appointmentNo`, `patientId` (`ref: 'User'`), `doctorId` (`ref: 'Doctor'`), `date`, `timeSlot` enum, `visitType` enum, `fee` (`min: 0`), `status` enum, and two non-unique compound indexes (`{ doctorId: 1, date: 1, timeSlot: 1 }` and `{ patientId: 1, date: -1 }`).
- `backend/middleware/requestLogger.js`: Global middleware that records request start time and logs `[METHOD] [PATH] [STATUS] [RESPONSE-TIME ms]` inside `res.on('finish')` so the final status code is captured.
- `backend/middleware/authGuard.js`: Extracts the `Bearer` JWT from `Authorization`, verifies it with `JWT_SECRET`, sets `req.user = { id, role }`, and returns `401` if missing, invalid, or expired.
- `backend/middleware/authorize.js`: Higher-order middleware returning `403` when `req.user.role` is not in the allowed roles list.
- `backend/middleware/validateAppointment.js`: Validates `doctorId` (`isValidObjectId`), `date` (valid calendar date not in the past, normalized to midnight UTC), `timeSlot`, and `visitType` before any database call, returning `400` on invalid input.
- `backend/middleware/notFoundHandler.js`: Catches unmatched routes and returns `404` `{ success: false, message }` without a stack trace.
- `backend/middleware/globalErrorHandler.js`: Registered last; maps Mongoose `ValidationError` (`400` with `errors` list), `CastError` (`400`), duplicate key `11000` (`409`), malformed JSON (`400`), and JWT errors (`401`) while hiding stack traces from clients.
- `backend/controllers/authController.js`: Implements `register` (hashes password with `bcrypt`, forces `role: 'patient'`) and `login` (`.select('+password')`, `bcrypt.compare`, signs 1-hour JWT with `{ id, role }`, returns identical `401` message for bad email/password).
- `backend/controllers/doctorController.js`: Implements `getDoctors` (serves from `node-cache` with `X-Cache: HIT` or queries MongoDB and sets `X-Cache: MISS`) and `updateDoctorAvailability` (updates `isAvailable` and calls `cache.del('doctors:all')`).
- `backend/controllers/appointmentController.js`: Implements `createAppointment` (checks availability, clash check, server-side fee, emits `appointment-booked`, returns `201` immediately), `getMyAppointments` (filtered by `req.user.id`, sorted newest first, populated `doctorId`), `cancelAppointment` (owner + `booked` status check), and `updateAppointmentStatus` (forward-only `STATUS_FLOW`).
- `backend/routes/{authRoutes,doctorRoutes,appointmentRoutes}.js`: Wire the 8 `/api/v1/` endpoints to their controllers with `authGuard`, `authorize`, and `validateAppointment` in the required order.
- `backend/events/appointmentEvents.js`: Defines `class AppointmentEvents extends EventEmitter {}` and exports a single shared instance.
- `backend/listeners/reminderListener.js`: Subscribes to `appointment-booked`, simulates a 2-second SMS delay, logs `[REMINDER] start` and `[REMINDER] done` with ISO timestamps, and catches errors internally so the server never crashes.
- `backend/seed/seed.js`: Re-runnable seed script that clears existing data and inserts 3 doctors (including one with `isAvailable: false` and one with fee `500`) plus demo `patient`, `doctor`, and `admin` accounts.
- `backend/scripts/measure-cache.js` & `backend/scripts/smoke-test.js`: Helper scripts for measuring cache MISS/HIT timings and verifying all 8 endpoints and HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`).

## Frontend

- `frontend/src/utils/constants.js`: Mirrors `ALLOWED_SLOTS`, `VISIT_TYPES`, `APPOINTMENT_STATUSES`, and `calculateFee` for live fee preview in the UI.
- `frontend/src/utils/api.js`: Lightweight `fetch` wrapper that prepends `VITE_API_URL`, attaches `Authorization: Bearer <token>`, and throws structured errors containing `status`.
- `frontend/src/context/AuthContext.jsx`: React Context storing `{ user, token, role }` initialized from `localStorage` with `login()` and `logout()` helpers.
- `frontend/src/components/NavBar.jsx`: Uses React Router `Link` for client-side navigation based on authentication state and role, plus a Logout button.
- `frontend/src/components/ProtectedRoute.jsx`: Redirects unauthenticated users to `/` and users without `requiredRole` to `/my-appointments`.
- `frontend/src/components/AppointmentCard.jsx`: Presentational component rendering all 7 props, UTC `DD/MM/YYYY` date, colour-mapped status pill, conditional `"VIDEO"` tag, and conditional `"Cancel"` button calling `onCancel(appointmentNo)`.
- `frontend/src/pages/LoginPage.jsx`: Provides sign-in and patient registration toggle on `/`, redirecting authenticated users by role.
- `frontend/src/pages/BookAppointmentPage.jsx`: Controlled booking form fetching doctors, deriving `"Payable fee: ₹___"` during render, and submitting `POST /api/v1/appointments`.
- `frontend/src/pages/MyAppointmentsPage.jsx`: Fetches `GET /api/v1/appointments/my` in `useEffect` with `loading` and `error` states, provides combined client-side `status` and `type` filters, and updates cancelled cards in-place without re-fetching.
- `frontend/src/pages/DoctorPanel.jsx`: Lazy-loaded doctor view (`React.lazy` + `Suspense` with `"Loading doctor tools…"`) displaying a heading and placeholder for status updates.
- `frontend/src/App.jsx` & `frontend/src/main.jsx`: Configure `BrowserRouter`, `AuthProvider`, `Suspense`, and the 4 application routes (`/`, `/book`, `/my-appointments`, `/doctor`).
