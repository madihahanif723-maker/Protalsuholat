# Sahulat Platform

A MERN + Socket.IO services marketplace starter implementing the core Sahulat workflow for Customer, Provider and Admin roles.

## Requirements
- Node.js 18+
- MongoDB local instance or MongoDB Atlas
- ImageKit account and private API key for profile photos and provider document uploads (optional in local demo; configure to enable uploads)

## Setup
1. Extract the ZIP and open the `sahulat` folder in VS Code.
2. Run `npm install` in the root.
3. Run `npm install` inside `server` and `client` (or run `npm run install:all` from root).
4. Copy `server/.env.example` to `server/.env` and fill in your own values.
5. Copy `client/.env.example` to `client/.env`.
6. Start MongoDB.
7. Run `npm run dev` from the root. Client: http://localhost:5173, API: http://localhost:5000.

The local API allows the Vite origins `http://localhost:5173` and `http://127.0.0.1:5173`. Set `CLIENT_URL` to the deployed frontend origin(s) in production.

## Deploy the backend to Vercel
Deploy `server` as a separate Vercel project and set its **Root Directory** to `server`. Vercel uses `server/vercel.json` and the serverless function in `server/api/[...path].js`; the existing frontend project can remain unchanged.

Add these environment variables to the backend Vercel project for **Production** (and Preview if needed):
- `MONGODB_URI`: your MongoDB Atlas connection string; allow Vercel's network access in Atlas.
- `JWT_SECRET`: a long, private random value.
- `CLIENT_URL`: `https://protalsuholat.vercel.app` (comma-separated if multiple frontend origins).
- `ADMIN_INVITE_CODE`: a private code, if admin registration is used.
- `IMAGEKIT_PRIVATE_KEY`: optional, required only for profile photo and provider document uploads. Keep the private key in the backend environment; never put it in the frontend.

The frontend's production API fallback points to `https://protalsuholat-l7nc.vercel.app/api`. You can also set `VITE_API_URL` to that value in the frontend Vercel project, then redeploy the frontend. Check `https://protalsuholat-l7nc.vercel.app/api/health` for the API health response. Vercel Functions do not support persistent Socket.IO connections, so live push notifications require a separate Socket.IO host; regular API notifications remain available.

## Create an admin
Set a private `ADMIN_INVITE_CODE` and the single permitted `ADMIN_OWNER_EMAIL` in `server/.env`. Sign in as that owner and open `/admin/register` to claim admin access; the invite code and current password are required, and claiming admin changes the password and demotes all other admin accounts to customers. Choose a new password with at least 12 characters. The same page can create the owner account if it does not exist yet. Normal registration only creates customer/provider accounts. Admins get the dashboard overview, provider review, all bookings and service management.

## Core features
- Customer/provider registration and login; bcrypt password hashing, signed JWT, role checks and record ownership checks.
- Service catalogue and category browsing.
- Provider application and verification status; admin verify/reject queue and verified-provider badge on customer bookings.
- Booking tracking number and validated status lifecycle with immutable status history.
- Socket.IO authenticated private user rooms, persisted notifications and unread count.
- Demo wallet payment with idempotency key, transaction attempt and a dedicated receipt page.
- Admin overview with booking status/category/area breakdowns, search and filters.
- Responsive React UI with customer/provider/admin workspaces and Urdu/English language toggle.

## Demo workflow
1. Create a provider account and submit provider application.
2. Sign in as admin and verify the provider.
3. Create/sign in as customer, choose a service and make a booking.
4. Sign in as provider and move the assigned booking through Accepted, On the way, In Progress and Completed.
5. Customer pays using the demo wallet and opens the receipt.

Seed services are inserted automatically when the server starts with an empty services collection. Wallet balance is initialized for newly registered accounts with PKR 10,000 demo credit. This is simulated money, not a real payment service.

### Local demo accounts
To load repeatable sample accounts and bookings, start a local MongoDB instance and explicitly target the separate `sahulat_demo` database:

```powershell
$env:MONGODB_URI = 'mongodb://127.0.0.1:27017/sahulat_demo'
$env:DEMO_SEED_ENABLED = 'true'
npm run seed:demo --prefix server
```

Demo accounts share password `DemoPass123!`:
- Customer: `demo.customer@sahulat.local`
- Verified provider: `demo.provider@sahulat.local`
- Pending provider (for admin review): `demo.pending@sahulat.local`
- Admin: `demo.admin@sahulat.local`

The seed command is idempotent, creates sample bookings at different workflow stages, and refuses non-local MongoDB hosts or database names other than `sahulat_demo`. It does not modify existing demo accounts or bookings.
The sign-in page offers quick-fill buttons in Vite development mode only. Customer and Provider use demo credentials; Admin credentials are read from the untracked `client/.env.development.local` file (`VITE_DEMO_ADMIN_EMAIL` and `VITE_DEMO_ADMIN_PASSWORD`). These credentials are exposed to the local browser for quick-fill; never use this for production accounts or deploy the values.

## Environment variables
Set `IMAGEKIT_PRIVATE_KEY` in `server/.env` using the private key from your ImageKit dashboard. Never expose or commit this key. Provider documents are uploaded as private ImageKit files.

## API overview
- `/api/auth`: register, login, current user, protected admin registration
- `/api/services`: public list/details; admin create/update/delete
- `/api/providers`: provider application/profile
- `/api/admin`: provider verification, dashboard analytics and searchable bookings with status/category/area filters
- `/api/bookings`: create/list/details/status update and per-booking receipt page
- `/api/wallet`, `/api/payments`: wallet and simulated payment
- `/api/notifications`: persisted notifications, unread count and read status

## Important limitations / before production
This is a hackathon learning implementation, not a production payment or identity-verification system. Review upload privacy, rate limiting, CORS, logging, backup, email/SMS delivery, refund policy and legal requirements before public deployment. MongoDB transactions require a replica set (Atlas supports this). The payment code includes a transaction path; use a replica-set MongoDB for reliable atomic wallet/payment writes. The optional stretch goals (QR tracking, PDF/CSV export and availability calendar) are intentionally not included until mandatory features are tested.

## AI assistance declaration
This project was prepared with AI coding assistance. Review and understand the code, run the test checklist and customize it yourself before submission. The task guide says individual participation is required and prebuilt projects are disallowed; follow your organizer's rules and disclose assistance honestly.
