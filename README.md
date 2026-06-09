# SocietyOS

Production-grade multi-tenant SaaS platform for housing society management.

---

## Stack

| Layer | Technology |
|---|---|
| Backend API | Node.js · Express · TypeScript · Prisma ORM |
| Database | PostgreSQL 15 |
| Cache / Pub-sub | Redis 7 |
| Frontend | Next.js 16 (App Router) · Tailwind · shadcn/ui · Zustand |
| File uploads | Cloudinary |
| Payments | Razorpay |
| Email | Resend |
| Realtime | Socket.io |
| CI | GitHub Actions |
| Deploy | Render (API) · Vercel (Web) |

---

## Local Development

### Prerequisites

- Docker Desktop (running)
- Node.js 20+

### 1. Clone and install

```bash
git clone <repo-url>
cd societyos
npm install
```

### 2. Configure environment

```bash
cp apps/api/.env.example apps/api/.env
```

Edit `apps/api/.env`:

```env
DATABASE_URL=postgresql://REDACTED:REDACTED@127.0.0.1:5433/societyos?schema=public
REDIS_URL=redis://localhost:6379
JWT_SECRET=your-super-secret-jwt-key-min-32-chars
REFRESH_TOKEN_SECRET=your-refresh-token-secret-min-32-chars
```

Optional (leave blank to skip those features locally):

```env
RESEND_API_KEY=
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
RAZORPAY_WEBHOOK_SECRET=
```

### 3. Start infrastructure

```bash
docker compose up -d postgres redis
```

Postgres is mapped to **port 5433** (avoids conflict with a local Postgres on 5432).

### 4. Run database migrations and seed

```bash
cd apps/api
npx prisma migrate deploy
npx prisma db seed
```

### 5. Start dev servers

From the repo root:

```bash
npm run dev
```

- API: http://localhost:5000
- Web: http://localhost:3000

### Known ports

| Service | Port |
|---|---|
| API | 5000 |
| Web | 3000 |
| Postgres (Docker) | 5433 → 5432 inside container |
| Redis | 6379 |

---

## Running Tests

Requires Docker (Postgres + Redis must be running).

```bash
# Start infrastructure
docker compose up -d postgres redis

# From apps/api
cd apps/api
npm test
```

The test suite runs all integration tests in band against the local Docker Postgres and Redis. Each test file creates isolated tenants and cleans up after itself.

### Test files

| File | Coverage |
|---|---|
| `auth.test.ts` | Register, login, token refresh, expired token |
| `tenant-isolation.test.ts` | Cross-tenant complaint visibility and updates |
| `complaints.test.ts` | CRUD, RBAC, socket events, notifications |
| `amenities.test.ts` | Create, booking conflict, cancel, audit log |
| `billing.test.ts` | Due generation, role visibility, audit log |
| `notifications.test.ts` | Create, mark-read, pagination, tenant isolation |
| `analytics.test.ts` | Tenant analytics, SUPER_ADMIN platform analytics, RBAC |

---

## Common failure modes

| Symptom | Fix |
|---|---|
| `P1001 Can't reach database` | Run `docker compose up -d postgres redis` |
| `ECONNREFUSED 6379` | Redis not running — start via Docker Compose |
| `warn … package.json#prisma is deprecated` | Harmless Prisma upgrade notice; tests still pass |
| `Port 3000 already in use` | Kill the previous process: `taskkill /PID <pid> /F` |
| `Socket.io not initialized` error in tests | Check that `jest.mocks.ts` is loaded via `setupFiles` in `jest.config.cjs` |

---

## End-to-End Smoke Flow

This smoke flow validates the critical user journey end-to-end. Run it manually after a deployment or use the steps below to test locally with `curl` / Postman.

### Prerequisites

Set `BASE=http://localhost:5000/api` (or your production URL) and have a seeded society.

### Seeded demo accounts (after `npx prisma db seed`)

| Role | Email | Password | Society slug |
|---|---|---|---|
| Resident | `resident@greenvalley.com` | `Resident@123` | `green-valley` |
| Manager | `manager@greenvalley.com` | `Manager@123` | `green-valley` |
| Super Admin | `admin@societyos.com` | `SuperAdmin@123` | `platform-admin` |

Use these same values on the web login form at http://localhost:3000/login (type into the fields; do not put credentials in the URL).

### Step 1 — Login as resident

```bash
curl -sc cookies.txt -X POST $BASE/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"resident@greenvalley.com","password":"Resident@123","tenantSlug":"green-valley"}'
# → Extract accessToken from response
```

### Step 2 — Create a complaint

```bash
curl -X POST $BASE/complaints \
  -H "Authorization: Bearer $RESIDENT_TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"title":"Water leak","description":"Corridor pipe leaking","category":"Plumbing","priority":"HIGH"}'
# → Note complaintId from response
```

### Step 3 — Login as manager and list complaints

```bash
curl -X POST $BASE/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"manager@greenvalley.com","password":"Manager@123","tenantSlug":"green-valley"}'
# → Extract MANAGER_TOKEN

curl -H "Authorization: Bearer $MANAGER_TOKEN" $BASE/complaints
# → Complaint from Step 2 is visible
```

### Step 4 — Update complaint status

```bash
curl -X PATCH $BASE/complaints/$COMPLAINT_ID/status \
  -H "Authorization: Bearer $MANAGER_TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"status":"IN_PROGRESS","comment":"Plumber assigned"}'
# → status: IN_PROGRESS
```

### Step 5 — Check resident notifications

```bash
curl -H "Authorization: Bearer $RESIDENT_TOKEN" $BASE/notifications
# → At least one notification of type COMPLAINT_UPDATE
```

### Step 6 — View analytics

```bash
curl -H "Authorization: Bearer $MANAGER_TOKEN" $BASE/analytics
# → totalMembers, activeComplaints, revenueByMonth, etc.
```

### Step 7 — Health check

```bash
curl $BASE/../health
# → {"status":"ok","timestamp":"…"}
```

---

## Deployment

### Required GitHub Secrets

#### Backend (Render)

| Secret | Description |
|---|---|
| `RENDER_DEPLOY_HOOK_API` | Render deploy hook URL for the API service |
| `PRODUCTION_API_URL` | Production API base URL (e.g. `https://api.societyos.app`) used for post-deploy smoke check |

#### Frontend (Vercel)

| Secret | Description |
|---|---|
| `VERCEL_TOKEN` | Vercel personal access token |
| `VERCEL_ORG_ID` | Vercel team/org ID |
| `VERCEL_PROJECT_ID` | Vercel project ID for the web app |

### Required Environment Variables (Production)

Set these in your Render dashboard under the API service:

```
DATABASE_URL
REDIS_URL
JWT_SECRET
REFRESH_TOKEN_SECRET
NODE_ENV=production
PORT=5000
FRONTEND_URL=https://your-vercel-domain.vercel.app
RESEND_API_KEY
CLOUDINARY_CLOUD_NAME
CLOUDINARY_API_KEY
CLOUDINARY_API_SECRET
RAZORPAY_KEY_ID
RAZORPAY_KEY_SECRET
RAZORPAY_WEBHOOK_SECRET
```

Set `NEXT_PUBLIC_API_URL` in Vercel environment variables:

```
NEXT_PUBLIC_API_URL=https://your-render-api.onrender.com/api
```

---

## Project Structure

```
societyos/
├── apps/
│   ├── api/                  # Express API
│   │   ├── prisma/           # Schema + migrations + seed
│   │   ├── src/
│   │   │   ├── config/       # DB, Redis, logger, Cloudinary
│   │   │   ├── jobs/         # Cron jobs (billing)
│   │   │   ├── middleware/   # Auth, rate-limit, tenant, upload, validate
│   │   │   ├── modules/      # Feature modules (auth, complaints, amenities, billing, …)
│   │   │   ├── sockets/      # Socket.io manager + events
│   │   │   ├── tests/        # Jest integration tests
│   │   │   └── utils/        # apiResponse, cloudinary upload
│   │   └── jest.config.cjs
│   └── web/                  # Next.js frontend
│       └── src/
│           ├── app/          # App Router pages (auth, resident, manager, admin)
│           ├── components/   # UI components (layout, complaints, FileUpload, AuthGuard)
│           ├── hooks/        # useSocket
│           ├── lib/          # axios api client, socket client
│           ├── providers/    # React Query provider
│           └── store/        # Zustand auth + notification stores
├── packages/
│   ├── config/
│   └── types/
└── .github/workflows/        # CI, deploy-backend, deploy-frontend
```
