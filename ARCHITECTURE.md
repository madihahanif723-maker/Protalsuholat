# Sahulat architecture

```mermaid
flowchart TD
  A[React + Vite + Tailwind] -->|Axios / JWT| B[Express REST API]
  A <-->|Authenticated Socket.IO| C[Socket.IO Server]
  B --> D[(MongoDB / Mongoose)]
  C --> D
  B --> E[Multer Upload Handler]
  E --> F[Cloudinary private documents]
  B --> G[Auth + Role + Ownership Middleware]
```

All protected actions are checked in the API. Frontend role-based routing is only a user-experience layer.
