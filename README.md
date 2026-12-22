# SocietyOS

Production-grade multi-tenant SaaS platform for housing society management.

**Live site:** https://society-os-coral.vercel.app/

**Local dev:** http://localhost:3000 (API: http://localhost:5000)

---

## 🚀 Deployment

Frontend deployed to Vercel automatically on `main` branch pushes via GitHub Actions.

**Required GitHub Actions secrets:**
- `VERCEL_TOKEN` — Vercel personal access token (scopes: `read:projects`, `write:projects`, `read:deployments`, `write:deployments`)
- `VERCEL_ORG_ID` — Vercel organization ID (from URL `/org/your-org-id`)
- `VERCEL_PROJECT_ID` — Vercel project ID (from URL `/project/your-project-id`)

Add these in: `https://github.com/Yashsarode933/societyOS/settings/secrets/actions`

---

## 📦 Tech Stack

- **Backend**: Node.js/Express + TypeScript + Prisma + PostgreSQL + Redis
- **Frontend**: Next.js 16 (React 19) + TailwindCSS + shadcn/ui
- **Mobile**: Expo React Native
- **Payments**: Razorpay
- **Email**: Resend
- **Realtime**: Socket.io
- **Observability**: OpenTelemetry, Sentry, Prometheus, Grafana
- **CI/CD**: GitHub Actions
- **Deployment**: Vercel (web), Render (api)

---

## 🔧 Local Development

```bash
# Clone and install
git clone https://github.com/Yashsarode933/societyOS.git
societyos
npm install

# Start infrastructure
docker compose up -d postgres redis

# Run migrations and seed
cd apps/api
npx prisma migrate deploy
npx prisma db seed

# Start dev servers
npm run dev
  - API: http://localhost:5000
  - Web: http://localhost:3000
```

---

## 📁 Project Structure

```
apps/
├── api/          # Express API (5000)
│   ├── prisma/   # Schema + migrations
│   └── src/
│       ├── modules/      # 22 feature modules
│       ├── middleware/   # Auth, rate-limit, etc.
│       ├── config/       # DB, Redis, telemetry
│       ├── tests/        # Jest integration tests
│       └── utils/        # helpers
│   └── jest.config.cjs
├── web/          # Next.js frontend (3000)
│   └── src/
│       ├── app/          # App Router pages
│       │   ├── (admin)/  # Super-admin platform
│       │   ├── (manager)/# Manager dashboard
│       │   ├── (resident)/# Resident app
│       │   └── (auth)/   # Login, register
│       ├── components/   # UI components
│       ├── hooks/        # useSocket
│       ├── lib/          # axios client
│       ├── providers/    # React Query
│       └── store/        # Zustand auth
└── mobile/       # Expo React Native app
    └── src/
        ├── contexts/    # AuthContext
        ├── screens/     # 20 screens
        └── lib/         # API client
```

---

## 📚 Documentation
- [Project Status](PROJECT_STATUS.md) — Current features, test coverage, next steps
- [Monetization Strategy](MONETIZATION.md) — SaaS pricing and GTM plan
- [Local Development Guide](apps/api/README.md) — API setup and environment variables

---

## 🚀 Quick Start

1. Clone and install dependencies
2. Start Docker: `docker compose up -d postgres redis`
3. Run migrations: `cd apps/api && npx prisma migrate deploy && npx prisma db seed`
4. Start dev: `npm run dev`
5. Open web: http://localhost:3000, API: http://localhost:5000

---

*Built with ❤️ by Yash Sarode*
