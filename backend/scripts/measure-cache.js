// Task 5(b): Helper script to measure 3 MISS and 3 HIT response times for GET /api/v1/doctors
const BASE_URL = process.env.API_URL || 'http://localhost:5000/api/v1';

const timedGetDoctors = async () => {
  const start = performance.now();
  const res = await fetch(`${BASE_URL}/doctors`);
  await res.json();
  const ms = +(performance.now() - start).toFixed(2);
  return { xCache: res.headers.get('x-cache'), ms };
};

const run = async () => {
  // Login as seeded doctor to invalidate cache before each MISS
  const loginRes = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'doctor@medislot.in',
      password: 'Password123',
    }),
  });
  const loginJson = await loginRes.json();
  const doctorToken = loginJson.data.token;

  const docsRes = await fetch(`${BASE_URL}/doctors`);
  const docsJson = await docsRes.json();
  const firstDoctor = docsJson.data[0];

  const misses = [];
  const hits = [];

  for (let i = 1; i <= 3; i += 1) {
    // Invalidate cache via PATCH /api/v1/doctors/:id
    await fetch(`${BASE_URL}/doctors/${firstDoctor._id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${doctorToken}`,
      },
      body: JSON.stringify({ isAvailable: firstDoctor.isAvailable }),
    });

    const miss = await timedGetDoctors();
    misses.push(miss.ms);
    const hit = await timedGetDoctors();
    hits.push(hit.ms);

    console.log(
      `Run ${i}: MISS (${miss.xCache}) = ${miss.ms} ms | HIT (${hit.xCache}) = ${hit.ms} ms`
    );
  }

  const avg = (arr) =>
    +(arr.reduce((sum, v) => sum + v, 0) / arr.length).toFixed(2);
  console.log(`Average MISS: ${avg(misses)} ms`);
  console.log(`Average HIT:  ${avg(hits)} ms`);
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
