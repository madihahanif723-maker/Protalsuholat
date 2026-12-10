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
Deploy `server` as a separate Vercel project with **Root Directory** `server` and **Framework Preset** `Other`. This project routes requests through the serverless functions in `server/api/` and `server/vercel.json`; do not select Vercel's Express preset, which auto-detects `src/app.js` and `src/server.js` as Express entrypoints instead of using this API-function setup. Per-resource catch-all functions route nested API requests through Express, while explicit auth functions ensure login, registration and admin-authentication paths resolve correctly. Leave the Build Command and Output Directory unset. Redeploy the backend after API changes.

Add these environment variables to the backend Vercel project for **Production** (and Preview if needed):
- `MONGODB_URI`: your MongoDB Atlas connection string; allow Vercel's network access in Atlas.
- `JWT_SECRET`: a long, private random value.
- `CLIENT_URL`: `https://protalsuholat.vercel.app` (comma-separated if multiple frontend origins; do not include a path).
- `ADMIN_INVITE_CODE`: a private code, if admin registration is used.
- `IMAGEKIT_PRIVATE_KEY`: optional, required only for profile photo and provider document uploads. Keep the private key in the backend environment; never put it in the frontend.

## Deploy the backend to Railway

Railway can host the same backend as a persistent Node.js service. Set the service root directory to `server`, use `npm start` as the start command, and configure `MONGODB_URI`, `JWT_SECRET`, and `CLIENT_URL` in the Railway service variables. Railway supplies `PORT`; the server listens on it. After generating a Railway public domain, set the frontend Vercel variable `VITE_API_URL` to `https://<railway-domain>/api` and redeploy the frontend. To enable Socket.IO notifications, also set `VITE_SOCKET_URL` to `https://<railway-domain>`; Railway supports the persistent connections they require. Optional admin and upload variables are listed above.

Set `VITE_API_URL` in the frontend Vercel project to `https://protalsuholat-l7nc.vercel.app/api`, then redeploy the frontend. Production builds ignore loopback API and Socket.IO URLs, so local `.env` values cannot direct visitors to their own computer. Check `https://protalsuholat-l7nc.vercel.app/api/health` for the API health response. Vercel Functions do not support persistent Socket.IO connections, so live push notifications require a separate Socket.IO host; regular API notifications remain available.

## Create an admin
Set a private `ADMIN_INVITE_CODE` and the single permitted `ADMIN_OWNER_EMAIL` in `server/.env`. Sign in as that owner and open `/admin/register` to claim admin access; the invite code and current password are required, and claiming admin changes the password and demotes all other admin accounts to customers. Choose a new password with at least 12 characters. The same page can create the owner account if it does not exist yet. Normal registration only creates customer/provider accounts. Admins get the dashboard overview, provider review, all bookings and service management.

## Core features
- Customer/provider registration and login; bcrypt password hashing, signed JWT, role checks and record ownership checks.
- Admin-managed `senior` and `staff` accounts with task assignment, staff updates and Senior review; self-registerable basic `user` accounts can submit and track their own service bookings. Existing `admin`, `provider` and `customer` access remains unchanged.
- Admin user directory with profile edits, customer/provider/admin role changes and reversible account deactivation; self-demotion and last-admin removal are blocked.
- Service catalogue and category browsing.
- Provider application and verification status; admin verify/reject queue and verified-provider badge on customer bookings.
- Booking tracking number and validated status lifecycle with immutable status history.
- Socket.IO authenticated private user rooms, persisted notifications and unread count.
- Demo wallet payment with idempotency key, transaction attempt and a dedicated receipt page.
- Customer job listings with verified-provider quotations, quote comparison and one-time offer acceptance.
- Customer dashboard with booking, wallet, service and verified-provider data, plus recent booking activity.
- Booking-scoped private messages, saved verified providers, editable customer reviews, booking complaints and subscription requests with admin review.
- Admin overview with booking status/category/area breakdowns, search and filters.
- Responsive forest-green/gold interface with house wordmark, customer/provider/admin workspaces and Urdu/English language toggle.

## Demo workflow
1. Create a provider account and submit provider application.
2. Sign in as admin and verify the provider.
3. Create/sign in as customer, choose a service and make a booking.
4. Sign in as provider and move the assigned booking through Accepted, On the way, In Progress and Completed.
5. Customer pays using the demo wallet and opens the receipt.

### Customer job marketplace
Customers can post a service request with a category, location, preferred date and PKR budget range. Verified providers can browse matching open requests and submit one quote per job. The customer can compare offers and accept one; accepting closes the listing and sends a notification to the provider. Quote acceptance is not a payment or a confirmed booking.

### Customer dashboard
The customer overview loads the signed-in customer’s bookings, wallet balance, services available in the selected city and verified available providers. Booking totals, paid spend, provider ratings and activity are derived from API responses; unavailable sections show an error/retry state instead of fabricated metrics. Service search and category/city filters link through to the service directory.

### Customer support and account tools
Messages are available only between the customer and assigned provider on a booking. Customers can save verified providers, edit or remove their own reviews, and open complaints tied to their bookings; admins can review complaint cases. Subscription requests are recorded for admin review, but this demo does not charge or process subscription payments. Admins can search users, edit their contact details and assign roles; deactivation blocks sign-in while preserving the user’s booking and payment history.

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
The sign-in page offers Customer and Provider quick-fill buttons in both development and production, using public demo accounts. Anyone can access these accounts, so keep their data disposable and never reuse personal or privileged accounts. An optional Admin quick-fill button is available when `VITE_DEMO_ADMIN_EMAIL` and `VITE_DEMO_ADMIN_PASSWORD` are configured; Vite exposes these values in the frontend bundle, so do not configure real or privileged admin credentials.

Admins can assign `senior` and `staff` roles from User management after the account is registered. Seniors assign tasks to active Staff accounts and approve or return submitted work; Staff can see and update only their own assigned tasks. `user` is a basic self-registerable account with profile, service booking and own-request access, separate from the existing Customer marketplace features.

## Environment variables
Set `IMAGEKIT_PRIVATE_KEY` in `server/.env` using the private key from your ImageKit dashboard. Never expose or commit this key. Provider documents are uploaded as private ImageKit files.

## API overview
- `/api/auth`: register, login, current user, protected admin registration
- `/api/management/*` and `/api/staff/*`: Senior/Admin staff reports and task assignment/review; Staff can only read and update tasks assigned to them.
- `/api/services`: public list/details; admin create/update/delete
- `/api/providers`: public verified-provider directory and ratings; protected provider application/profile and availability
- `/api/admin/users`: admin-only user search, profile/role updates, deactivation and reactivation
- `/api/admin`: provider verification, dashboard analytics and searchable bookings with status/category/area filters
- `/api/bookings`: create/list/details/status update and per-booking receipt page
- `/api/messages`, `/api/favorites`, `/api/reviews`, `/api/complaints`, `/api/subscriptions`: booking messages, saved providers, review management, support cases and admin-reviewed subscription requests
- `/api/jobs`: customer job listings, verified provider quotes, customer quote acceptance and listing cancellation. Listing fields: title, description, category, location, budget range and preferred date.
- `/api/wallet`, `/api/payments`: wallet and simulated payment
- `/api/notifications`: persisted notifications, unread count and read status

## Important limitations / before production
This is a hackathon learning implementation, not a production payment or identity-verification system. The broader V2 concepts of in-app chat/video, live maps, subscriptions, coupons/referrals, provider inventory/CRM and warranty workflows are not implemented. Review upload privacy, rate limiting, CORS, logging, backup, email/SMS delivery, refund policy and legal requirements before public deployment. MongoDB transactions require a replica set (Atlas supports this). The payment code includes a transaction path; use a replica-set MongoDB for reliable atomic wallet/payment writes. The optional stretch goals (QR tracking, PDF/CSV export and availability calendar) are intentionally not included until mandatory features are tested.

## AI assistance declaration
This project was prepared with AI coding assistance. Review and understand the code, run the test checklist and customize it yourself before submission. The task guide says individual participation is required and prebuilt projects are disallowed; follow your organizer's rules and disclose assistance honestly.
