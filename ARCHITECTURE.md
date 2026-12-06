# Sahulat architecture

```mermaid
flowchart TD
  A[React + Vite + Tailwind] -->|Axios / JWT| B[Express REST API]
  A <-->|Authenticated Socket.IO (local or dedicated host)| C[Socket.IO Server]
  B --> D[(MongoDB / Mongoose)]
  C --> D
  B --> E[Multer Upload Handler]
  E --> F[Cloudinary private documents]
  B --> G[Auth + Role + Ownership Middleware]
```

All protected actions are checked in the API. Frontend role-based routing is only a user-experience layer.

The REST API can run as Vercel Functions from the `server` project root. Vercel Functions are stateless and do not support persistent Socket.IO connections; use a separate persistent host for realtime notifications.
