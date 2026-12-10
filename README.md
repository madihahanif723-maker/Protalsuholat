# Sahulat — MERN + Socket.IO

A full-stack services marketplace built against the supplied Sahulat MWAD-F task paper.

## Included
- Public Sahulat landing page and searchable, city-filtered service marketplace with light/dark mode.
- Customer / Provider / Admin authentication with bcrypt + JWT.
- Shared profile editing with JPG, PNG and WebP profile-photo uploads.
- A single seeded Admin account; public admin registration is disabled and the database enforces uniqueness.
- Server-side role and ownership checks.
- Provider application, document upload, admin verification.
- Service catalogue and booking lifecycle:
  `Requested → Accepted → On the way → In Progress → Completed` (or `Cancelled`).
- Immutable booking status history.
- JWT-authenticated Socket.IO; live booking updates, provider new-job alerts.
- MongoDB-persisted notifications, unread count and mark-as-read.
- Simulated wallet with idempotent payment keys and booking receipts.
- Admin workspace with dashboard, customer/provider access, provider verification, categories, services, bookings, wallet transactions, analytics, reviews, announcements, support tickets, settings, audit logs, CSV and PDF reports.
- Repeat-safe demo fixtures for mixed booking states, payments, provider applications, reviews, support tickets, notifications and audit activity.
- Provider availability slot conflict checks and customer reviews.
- Public limited booking tracking endpoint and QR on receipt.

## Requirements
Node.js 20+, MongoDB 7+ (local or Atlas).

## Setup
1. Copy `server/.env.example` to `server/.env` and fill in values.
2. Install dependencies:
   ```bash
   npm run install:all
   ```
3. Seed demo accounts and services:
   ```bash
   npm run seed
   ```
   Optional: create repeat-safe sample booking and payment history:
   ```bash
   npm run seed:demo --prefix server
   ```
   Run this only against a demo database; it inserts seven sample bookings and paid records, plus repeat-safe wallet, review, support, notification and audit fixtures.
4. Start both applications:
   ```bash
   npm run dev
   ```
5. Open `http://localhost:5173`. API runs at `http://localhost:5000`.

### If the backend does not start
- Start it from the repository root with `npm run dev --prefix server` (or start both apps with `npm run dev`).
- Confirm `server/.env` exists and has a valid `MONGO_URI` and `JWT_SECRET`. The API waits for MongoDB before listening; a missing URI, invalid Atlas credentials, or blocked Atlas network access prevents startup.
- Check `http://localhost:5000/api/health` after the server reports that it is listening.

### Deploy to Vercel
Import the repository into Vercel with the **repository root (`.`)** as the project root. The root `vercel.json` builds the Vite client and deploys `api/[...path].js` as the API function on the **same domain**. Do not select `client` or `server` as the Vercel project's root directory.

Add these server-side environment variables in Vercel under **Settings → Environment Variables** for Production (and Preview if you use preview deployments):
- `MONGO_URI`: MongoDB Atlas connection string for the Sahulat database.
- `JWT_SECRET`: a unique, long random secret; generate it in Vercel rather than copying a real credential into this repository.
- `IMAGEKIT_PRIVATE_KEY`: required for profile/document uploads on Vercel because serverless filesystems are temporary.

In MongoDB Atlas, allow connections from your Vercel deployment using the network-access option appropriate for your Atlas/Vercel plans. Confirm the Atlas database user and connection string are valid. Never put these secrets in a `VITE_*` variable or commit them.

The client uses same-origin `/api` URLs in production. Remove any old `VITE_API_URL`, `VITE_SERVER_URL`, or `VITE_SOCKET_URL` overrides from the Vercel project, then redeploy so the built client and API use the same domain. Socket.IO's persistent connections are not supported by Vercel serverless functions; live sockets are disabled in production, while notifications remain available through the API.

After deployment, visit `https://<your-domain>/api/health`. It must return JSON such as `{"status":"ok","service":"Sahulat API"}`—not the React app HTML. If it reports missing `MONGO_URI`/`JWT_SECRET`, set those variables and redeploy. If it reports a database connection failure, check the Atlas URI and Network Access settings. Then run `npm run seed` locally with `MONGO_URI` temporarily set to the intended demo database if you want the sample accounts. The demo Admin login is `admin@sahulat.pk` / `Sahulat@123`; do not use demo credentials for real accounts.

## Demo accounts
The seed script creates synthetic demo users and services (the separate Sahulat Data Pack was not included with the uploaded task paper). All demo accounts use password `Sahulat@123`:
- Admin: `admin@sahulat.pk`
- Customer: `customer@sahulat.pk`
- Additional customers: `hamza.customer@sahulat.pk`, `mariam.customer@sahulat.pk`
- Provider: `provider@sahulat.pk`
- Additional verified providers: `sana.provider@sahulat.pk`
- Pending provider applications: `ahmed.provider@sahulat.pk`, `tutor.provider@sahulat.pk`

The demo administrator is provisioned by the seed script (`admin@sahulat.pk`). Public admin registration is disabled, and the database enforces at most one Admin account.

## Environment
See `server/.env.example`. Never commit real credentials. Provider documents use ImageKit when `IMAGEKIT_PRIVATE_KEY` is configured; otherwise the app falls back to local uploads. Keep the ImageKit private key on the server only. Services can be scoped to selected cities; an empty city list means the service is available everywhere.

## API
Base URL: `/api`
- `POST /auth/register`, `POST /auth/login`, `GET /auth/me`, `PATCH /auth/me` (multipart profile update)
- `POST /providers/apply`, `GET /providers/me`, `GET /providers/pending`, `PATCH /providers/:id/decision`
- `GET /services`, `POST /services` (Admin)
- `POST /bookings`, `GET /bookings`, `GET /bookings/:id`, `PATCH /bookings/:id/status`
- `POST /payments`, `GET /payments/:bookingId`
- `GET /wallet`, `POST /wallet/topup` (demo simulation)
- `GET /wallet/transactions`, `POST /support/tickets`, `GET /support/tickets`
- `GET /notifications`, `PATCH /notifications/read`
- `/admin/*` role-protected workspace APIs for accounts, categories, services, bookings, transactions, analytics, reviews, announcements, support, settings and audit logs.
- `GET /admin/dashboard`, `GET /admin/export.csv`, `GET /admin/export.pdf`
- `GET /tracking/:trackingNumber` (limited public fields)
- `POST /reviews`, `GET /reviews/service/:serviceId`
- `GET /availability/:providerId`, `POST /availability`

## Socket.IO events
Client sends authenticated handshake `{ auth: { token } }`.
- Server → customer: `booking:updated`
- Server → provider: `booking:new`
- Server → user: `notification:new`
- Server → user: `notification:unread-count`
The client joins its own `user:<id>` room and providers also join `providers`.

## Important task-paper rule
The supplied paper says prebuilt projects are disqualified and participants must write their code during the event. Use this repository as a learning/reference implementation; do not submit it as work written during the event. Make sure you can explain every feature and follow your instructor/event rules.

AI assistance declaration: This starter was generated with OpenAI ChatGPT assistance. Update this declaration if you use additional AI tools.

## Security and implementation notes
- Passwords are hashed with bcrypt.
- JWT is verified by HTTP middleware and Socket.IO middleware.
- Protected mutations check role and resource ownership on the server.
- Booking history is append-only; clients cannot submit history.
- Payment idempotency is enforced with a unique key and transaction-safe wallet update.
- This is a learning/demo product. Wallet top-ups and payments are simulated, not real financial transactions.
- Uploads are limited by file size and MIME type. For production use private object storage and malware scanning.
- Add your own AI-tool declaration before submitting if you used an AI coding assistant, as required by the task paper.
