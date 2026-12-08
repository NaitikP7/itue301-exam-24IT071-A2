# MediSlot Report Screenshot Checklist (`[RollNo]_SetB_Report.pdf`)

1. **MyAppointmentsPage showing AppointmentCards with status badges and both filters**
   - Log in as `patient@medislot.in` (`Password123`), book 2+ appointments (including one `video` visit), open `/my-appointments`, and capture the cards with status pills and both Status + Visit Type dropdowns visible.
2. **Postman showing POST /api/v1/appointments returning 201**
   - Log in via `POST /api/v1/auth/login`, send `POST /api/v1/appointments` with a valid `doctorId`, future/today `date`, `timeSlot`, and `visitType`, and capture the `201 Created` response with `appointmentNo` and server-computed `fee`.
3. **Postman showing the 409 response for a double-booked slot**
   - Re-send the exact same `POST /api/v1/appointments` request (same `doctorId`, `date`, `timeSlot`) and capture the `409 Conflict` response.
4. **Build output with the separate DoctorPanel chunk and the Network tab under Slow 3G**
   - Capture terminal output of `cd frontend && npm run build` showing `DoctorPanel-*.js` as a separate chunk (`docs/evidence/build-after.txt`).
   - Open Chrome DevTools -> **Network** tab -> check **Disable cache** -> set throttling to **Slow 3G**.
   - Log in as `doctor@medislot.in` (`Password123`), navigate to `/doctor`, and capture the Network tab showing the `DoctorPanel-*.js` chunk downloading only when `/doctor` is opened.
5. **Postman headers showing X-Cache: MISS then HIT**
   - Invalidate cache with `PATCH /api/v1/doctors/:id` (doctor token), send `GET /api/v1/doctors` -> capture `X-Cache: MISS` header and response time, then immediately send `GET /api/v1/doctors` again -> capture `X-Cache: HIT` header and faster response time.
6. **console log showing the POST response logged before [REMINDER] done**
   - Capture the backend terminal after `POST /api/v1/appointments` showing `[REMINDER] start ...`, then `[POST] [/api/v1/appointments] [201] [... ms]`, and ~2 seconds later `[REMINDER] done ...` (also saved in `docs/evidence/reminder-log.txt`).
7. **MongoDB Compass/Atlas showing a saved Appointment document**
   - Open MongoDB Atlas / Compass -> `medislot` database -> `appointments` collection and capture a saved document showing `appointmentNo`, `patientId`, `doctorId`, `date`, `timeSlot`, `visitType`, `fee`, `status`, `createdAt`, `updatedAt`.
8. **One mapped database error (ValidationError / duplicate key / CastError), as Task 4 asks**
   - Capture `POST /api/v1/auth/register` with an already-registered email returning `409` (`email already exists`), OR `POST /api/v1/auth/register` with missing `name` returning `400` (`ValidationError` `errors` list).
