# Sahulat architecture

```mermaid
flowchart LR
  Browser[React + Vite + Tailwind] -->|Axios REST + JWT| API[Express API]
  Browser <-->|Socket.IO + JWT handshake| Socket[Socket.IO server]
  API --> DB[(MongoDB / Mongoose)]
  Socket --> DB
  API --> Uploads[ImageKit or local Multer uploads]
  API --> Wallet[Simulated wallet + idempotent payment]
  API --> PDF[CSV / PDF report exports]
```

All protected REST actions validate the JWT and role on the server. Booking and provider records additionally validate ownership. Socket connections independently verify the JWT before joining per-user rooms.
