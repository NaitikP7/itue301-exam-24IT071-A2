# MediSlot Clinic Appointment Booking System

**Course:** ITUE301: Advanced Web Development Frameworks — Open-Book Practical Examination (SET B)

MediSlot is a full-stack clinic appointment booking system built with **React (Vite)**, **Express.js**, and **MongoDB with Mongoose**. It prevents double-booked time slots, lets patients view and filter their bookings, and speeds up doctor lookups with in-memory caching.

## Prerequisites
- Node.js v18+ and npm
- MongoDB (local `mongod` or MongoDB Atlas cluster)

## MongoDB Setup Steps
1. Create a MongoDB Atlas cluster (or start local `mongod` on port `27017`).
2. Copy `backend/.env.example` to `backend/.env`.
3. Set `MONGO_URI`, `JWT_SECRET`, and `PORT` in `backend/.env`.

## Backend Run Instructions
```bash
cd backend
npm install
npm run seed
```
Start the backend with either command:
```bash
node server.js
# or
npm start
```

### Demo Credentials (Password: `Password123`)
- **Patient:** `patient@medislot.in`
- **Doctor:** `doctor@medislot.in`
- **Admin:** `admin@medislot.in`

## Frontend Run Instructions
1. Copy `frontend/.env.example` to `frontend/.env` (`VITE_API_URL=http://localhost:5000/api/v1`).
2. Install and run:
```bash
cd frontend
npm install
npm run dev
```

## Endpoints (`/api/v1/`)
| Method | Endpoint | Access |
|---|---|---|
| POST | `/api/v1/auth/register` | Public |
| POST | `/api/v1/auth/login` | Public |
| GET | `/api/v1/doctors` | Public |
| PATCH | `/api/v1/doctors/:id` | Doctor |
| POST | `/api/v1/appointments` | Patient |
| GET | `/api/v1/appointments/my` | Patient |
| PATCH | `/api/v1/appointments/:id/cancel` | Owner only |
| PATCH | `/api/v1/appointments/:id/status` | Doctor |

## Richardson Maturity Model
MediSlot implements **Level 2** of the Richardson Maturity Model because it models distinct domain resources (`/api/v1/doctors`, `/api/v1/appointments`) and uses standard HTTP verbs (`GET`, `POST`, `PATCH`) paired with semantic HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`). It does not reach Level 3 because responses do not embed HATEOAS hypermedia links for state transitions.

## Performance Evidence

### Bundle-Size Table
| Build | Main JS bundle (kB) | gzip (kB) |
|---|---|---|
| Before lazy loading | 174.50 | 56.64 |
| After lazy loading | 175.45 | 57.13 |

Lazy loading `DoctorPanel` with `React.lazy` + `Suspense` splits it into a separate chunk (`DoctorPanel-D8A_UCUH.js`, **0.29 kB** / **0.24 kB** gzip) that is downloaded only when `/doctor` is opened.

### Cache Timing Table (`GET /api/v1/doctors`)
| Run | MISS (`X-Cache: MISS`) (ms) | HIT (`X-Cache: HIT`) (ms) |
|---|---|---|
| 1 | TODO (measure in Postman) | TODO (measure in Postman) |
| 2 | TODO (measure in Postman) | TODO (measure in Postman) |
| 3 | TODO (measure in Postman) | TODO (measure in Postman) |
| **Average** | **TODO** | **TODO** |

*(Helper script `backend/scripts/measure-cache.js` measured local averages of **28.88 ms** on MISS vs **2.41 ms** on HIT.)*
Cache HITs are significantly faster because `node-cache` serves the doctor list directly from process RAM instead of executing a network round-trip and query against MongoDB.

## Scaling Analysis (3 Instances Behind a Load Balancer)
With 3 backend instances behind a load balancer, `node-cache` is per-process, so invalidating `'doctors:all'` on one instance leaves the other two serving stale data for up to 60 seconds (fix by using a shared Redis cache or pub/sub invalidation). The in-process `EventEmitter` only exists inside the instance handling the `POST` request, so a crash loses the reminder without retries (fix with a durable message broker such as BullMQ + Redis, RabbitMQ, or SQS). Finally, the `findOne`-then-`create` slot-clash check is a check-then-act race across instances (fix with a MongoDB unique partial compound index on `{ doctorId, date, timeSlot }` where `status !== 'cancelled'` and map `11000` to `409`). Keeping each instance stateless (like JWT auth already is) and moving cache, queues, and uniqueness guarantees to shared stores ensures horizontal scalability.
