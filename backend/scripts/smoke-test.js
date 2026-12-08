// Automated smoke test for all 8 endpoints and status codes: 200, 201, 400, 401, 403, 404, 409
const assert = require('assert');

const BASE_URL = process.env.API_URL || 'http://localhost:5000/api/v1';

const request = async (path, options = {}) => {
  const { token, body, method = 'GET' } = options;
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  return { status: res.status, headers: res.headers, json };
};

const todayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(
    2,
    '0'
  )}-${String(d.getDate()).padStart(2, '0')}`;
};

const run = async () => {
  // 1. Register new patient (role forced to patient even if 'admin' sent)
  const uniqueEmail = `smoke_${Date.now()}@medislot.in`;
  const reg = await request('/auth/register', {
    method: 'POST',
    body: {
      name: 'Smoke Patient',
      email: uniqueEmail,
      password: 'Password123',
      phone: '9988776655',
      role: 'admin',
    },
  });
  assert.strictEqual(reg.status, 201);
  assert.strictEqual(reg.json.data.role, 'patient');
  assert.strictEqual(reg.json.data.password, undefined);

  // Duplicate email -> 409
  const dupReg = await request('/auth/register', {
    method: 'POST',
    body: {
      name: 'Smoke Patient',
      email: uniqueEmail,
      password: 'Password123',
      phone: '9988776655',
    },
  });
  assert.strictEqual(dupReg.status, 409);

  // ValidationError (missing name) -> 400 with errors list
  const badReg = await request('/auth/register', {
    method: 'POST',
    body: { email: `bad_${Date.now()}@medislot.in`, password: 'Password123' },
  });
  assert.strictEqual(badReg.status, 400);
  assert(Array.isArray(badReg.json.errors));

  // 2. Login patient & doctor; bad login -> 401
  const badLogin = await request('/auth/login', {
    method: 'POST',
    body: { email: uniqueEmail, password: 'WrongPassword' },
  });
  assert.strictEqual(badLogin.status, 401);

  const pLogin = await request('/auth/login', {
    method: 'POST',
    body: { email: uniqueEmail, password: 'Password123' },
  });
  assert.strictEqual(pLogin.status, 200);
  const patientToken = pLogin.json.data.token;

  const dLogin = await request('/auth/login', {
    method: 'POST',
    body: { email: 'doctor@medislot.in', password: 'Password123' },
  });
  assert.strictEqual(dLogin.status, 200);
  const doctorToken = dLogin.json.data.token;

  // 3. GET /doctors -> MISS then HIT
  const docs1 = await request('/doctors');
  assert.strictEqual(docs1.status, 200);
  const availableDoc = docs1.json.data.find((d) => d.isAvailable);
  const unavailableDoc = docs1.json.data.find((d) => !d.isAvailable);
  assert(availableDoc && unavailableDoc);

  const docs2 = await request('/doctors');
  assert.strictEqual(docs2.headers.get('x-cache'), 'HIT');

  // 4. PATCH /doctors/:id (patient -> 403, invalid id -> 400, not found -> 404, doctor -> 200 & invalidates cache)
  const docForbidden = await request(`/doctors/${availableDoc._id}`, {
    method: 'PATCH',
    token: patientToken,
  });
  assert.strictEqual(docForbidden.status, 403);

  const docBadId = await request('/doctors/not-an-object-id', {
    method: 'PATCH',
    token: doctorToken,
  });
  assert.strictEqual(docBadId.status, 400);

  const docNotFound = await request('/doctors/650000000000000000000000', {
    method: 'PATCH',
    token: doctorToken,
  });
  assert.strictEqual(docNotFound.status, 404);

  const docPatch = await request(`/doctors/${availableDoc._id}`, {
    method: 'PATCH',
    token: doctorToken,
    body: { isAvailable: true },
  });
  assert.strictEqual(docPatch.status, 200);

  const docsAfterPatch = await request('/doctors');
  assert.strictEqual(docsAfterPatch.headers.get('x-cache'), 'MISS');

  // 5. POST /appointments (no token -> 401, unavailable doctor -> 400, valid -> 201, clash -> 409)
  const noAuth = await request('/appointments', { method: 'POST', body: {} });
  assert.strictEqual(noAuth.status, 401);

  const unavailAppt = await request('/appointments', {
    method: 'POST',
    token: patientToken,
    body: {
      doctorId: unavailableDoc._id,
      date: todayStr(),
      timeSlot: '09:00',
      visitType: 'in-person',
    },
  });
  assert.strictEqual(unavailAppt.status, 400);

  const createAppt = await request('/appointments', {
    method: 'POST',
    token: patientToken,
    body: {
      doctorId: availableDoc._id,
      date: todayStr(),
      timeSlot: '10:00',
      visitType: 'video',
      fee: 1, // Must be ignored by server
    },
  });
  assert.strictEqual(createAppt.status, 201);
  assert.strictEqual(
    createAppt.json.data.fee,
    Math.round(availableDoc.consultationFee * 0.8)
  );
  const apptId = createAppt.json.data._id;

  const clashAppt = await request('/appointments', {
    method: 'POST',
    token: patientToken,
    body: {
      doctorId: availableDoc._id,
      date: todayStr(),
      timeSlot: '10:00',
      visitType: 'in-person',
    },
  });
  assert.strictEqual(clashAppt.status, 409);

  // 6. GET /appointments/my
  const myAppts = await request('/appointments/my', { token: patientToken });
  assert.strictEqual(myAppts.status, 200);
  assert(myAppts.json.data.some((a) => a._id === apptId));

  // 7. PATCH /appointments/:id/status (forward-only, skip -> 400)
  const skipStatus = await request(`/appointments/${apptId}/status`, {
    method: 'PATCH',
    token: doctorToken,
    body: { status: 'completed' },
  });
  assert.strictEqual(skipStatus.status, 400);

  const step1 = await request(`/appointments/${apptId}/status`, {
    method: 'PATCH',
    token: doctorToken,
  });
  assert.strictEqual(step1.status, 200);
  assert.strictEqual(step1.json.data.status, 'checked-in');

  // Cannot cancel after checked-in -> 400
  const cancelCheckedIn = await request(`/appointments/${apptId}/cancel`, {
    method: 'PATCH',
    token: patientToken,
  });
  assert.strictEqual(cancelCheckedIn.status, 400);

  // 8. Book another slot and cancel it, then verify another patient can rebook it
  const appt2 = await request('/appointments', {
    method: 'POST',
    token: patientToken,
    body: {
      doctorId: availableDoc._id,
      date: todayStr(),
      timeSlot: '11:00',
      visitType: 'in-person',
    },
  });
  assert.strictEqual(appt2.status, 201);

  // Non-owner cancel -> 403
  const demoLogin = await request('/auth/login', {
    method: 'POST',
    body: { email: 'patient@medislot.in', password: 'Password123' },
  });
  const demoToken = demoLogin.json.data.token;

  const otherCancel = await request(
    `/appointments/${appt2.json.data._id}/cancel`,
    { method: 'PATCH', token: demoToken }
  );
  assert.strictEqual(otherCancel.status, 403);

  const ownerCancel = await request(
    `/appointments/${appt2.json.data._id}/cancel`,
    { method: 'PATCH', token: patientToken }
  );
  assert.strictEqual(ownerCancel.status, 200);
  assert.strictEqual(ownerCancel.json.data.status, 'cancelled');

  // Rebook cancelled slot -> 201
  const rebook = await request('/appointments', {
    method: 'POST',
    token: demoToken,
    body: {
      doctorId: availableDoc._id,
      date: todayStr(),
      timeSlot: '11:00',
      visitType: 'in-person',
    },
  });
  assert.strictEqual(rebook.status, 201);

  // Unknown route -> 404
  const notFoundRes = await request('/unknown-route');
  assert.strictEqual(notFoundRes.status, 404);

  console.log('ALL SMOKE TESTS PASSED');
};

run().catch((err) => {
  console.error('SMOKE TEST FAILED:', err);
  process.exit(1);
});
