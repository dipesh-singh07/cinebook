# CineBook — Full-Stack Movie Ticket Booking Platform

CineBook is a production-oriented cinema ticketing platform built with React 18, Vite, Express 5, and MongoDB. It models real-world ticketing reliability: **two-phase temporary seat holds (5-minute TTL)**, **MongoDB ACID transactional bookings and cancellations**, **server-authoritative fare calculation (subtotal + convenience fee + GST)**, **cookie-based JWT authentication & RBAC**, **QR-coded digital passes**, and an **Admin Studio** with ticket reference verification.

---

## Screenshots

### Home Page & Catalog (`1440 × 900`)
![CineBook Home Page](screenshots/01-home-page.png)

### Movie Details (`1440 × 900`)
![CineBook Movie Details](screenshots/02-movie-details.png)

### Interactive Seat Selection (`1440 × 900`)
![CineBook Seat Selection](screenshots/03-seat-selection.png)

### Confirmed Digital Ticket with QR Code (`1440 × 900`)
![CineBook Digital Ticket](screenshots/04-digital-ticket.png)

### Admin Studio — Cinema Operations & Analytics (`1440 × 900`)
![CineBook Admin Studio Analytics](screenshots/05-admin-analytics.png)

---

## Key Features

- **City-Aware Cinematic Discovery:** Live debounced search, city selector (`Delhi-NCR`, `Mumbai`, `Bengaluru`) that filters movies with upcoming shows in the selected city (with an "All Cities" toggle), featured hero carousel, and multi-facet filtering by genre, language, and format.
- **Movie Details & 7-Day Showtimes:** Movie detail view with inline today's showtimes in the active city, full 7-day theatre/time schedule, and automatic exclusion of past/already-started shows.
- **Interactive Seat Map & Two-Phase Checkout:** Category-grouped seating map (`Recliner`, `Prime`, `Classic`) with `Available`, `Selected`, `On Hold`, and `Booked` states, sticky desktop summary, sticky mobile checkout bar, and a **5-minute temporary seat hold** with live countdown and payment simulation (`UPI`, `Card`, `NetBanking`).
- **ACID-Transactional Booking & Cancellation:** Uses MongoDB `ClientSession` transactions and atomic conditional `findOneAndUpdate` (`$elemMatch` + `arrayFilters`) so simultaneous requests for overlapping seats cannot double-book (`HTTP 409 Conflict`). Cancellations atomically mark bookings `cancelled` / `refunded` and return seats to `available`.
- **Digital QR Passes & My Bookings:** Filterable booking history (`All`, `Confirmed`, `Cancelled`), high-contrast printable/PDF digital pass modal, and self-service ticket cancellation for upcoming shows.
- **Admin Studio & Ticket Verification:** Role-protected dashboard (`protect` + `admin`) with platform KPIs & confirmed revenue, full Movies/Theatres/Shows CRUD (blocking schedule edits/deletes when active confirmed bookings exist), paginated show tables, and a **Booking Reference Verifier** (`CB-YYYYMMDD-XXXXXXXX`).
- **Security Hardening:** `HttpOnly` JWT cookies, `bcrypt` password hashing (`select: false`), `helmet` headers, origin-allowlisted credentialed `cors`, `trust proxy` support, `express-rate-limit` (dedicated `authLimiter` and `bookingLimiter`), `express-validator`, and query-parameter string coercion to block NoSQL operator injection (`$ne`, `$gt`).

---

## Technology Stack & Engineering Decisions

| Layer | Technologies | Why Chosen |
| :--- | :--- | :--- |
| **Frontend** | React 18, Vite, React Router DOM v6, Context API, Axios, `lucide-react`, `qrcode.react`, `react-hot-toast`, Custom CSS (`@layer` + Design Tokens) | Fast, zero-CSS-bloat, route-level code splitting (`React.lazy`), accessible native `<dialog>` modals |
| **Backend** | Node.js, Express 5, Mongoose 9, `jsonwebtoken`, `bcrypt`, `cookie-parser`, `helmet`, `cors`, `express-rate-limit`, `express-validator` | Clean Route → Controller → Service → Model architecture with centralized `AppError` handling |
| **Database** | MongoDB (`cinebook`, Replica Set) | Multi-document ACID transactions + conditional `arrayFilters` + lazy TTL expiration (`holdExpiresAt`) without requiring Redis |
| **Testing** | Vitest, Supertest, `mongodb-memory-server` (`MongoMemoryReplSet`), `@testing-library/react`, `jsdom` | Runs real MongoDB replica-set ACID transactions, `Promise.all` race conditions, and React UI tests deterministically |

---

## Architecture & Booking Concurrency

```text
cinebook/
├── .gitignore
├── README.md
├── screenshots/
├── backend/
│   ├── .env.example
│   ├── package.json
│   ├── server.js
│   ├── vitest.config.js
│   ├── config/db.js
│   ├── models/            # User, Movie, Theatre, Show, Booking
│   ├── services/          # bookingService.js, showService.js (ACID & query domain logic)
│   ├── controllers/       # Thin HTTP handlers
│   ├── routes/            # Express routers + express-validator schemas
│   ├── middleware/        # protect/optionalAuth, admin, errorHandler, rateLimit, validate
│   ├── utils/             # AppError, env, sanitize, cookieOptions, generateToken, seatGenerator
│   ├── seed/seed.js       # Idempotent 7-day catalog & show seeder
│   └── tests/             # auth.test.js, catalog.test.js, booking.test.js
└── frontend/
    ├── .env.example
    ├── vercel.json        # SPA rewrite rules for Vercel deployment
    ├── index.html
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── App.jsx        # ErrorBoundary + React.lazy route splitting
        ├── context/       # AuthContext, BookingContext (show-scoped seat state)
        ├── hooks/         # useDates, useDebounce
        ├── services/      # Axios API clients
        ├── components/    # Navbar, HeroCarousel, MovieCard, SeatMap, CheckoutDialog, TicketCard, TicketPassDialog, etc.
        ├── pages/         # Home, MovieDetails, Showtimes, SeatSelection, MyBookings, AdminDashboard, Auth
        ├── styles/        # tokens.css, global.css, components.css
        └── __tests__/     # BookingContext.test.jsx, Components.test.jsx
```

### Two-Phase Booking & Concurrency Flow

```mermaid
sequenceDiagram
    actor U1 as User A
    actor U2 as User B
    participant API as Express API (bookingService)
    participant DB as MongoDB Replica Set

    U1->>API: POST /api/bookings/hold { showId, seats: ["D5"] }
    API->>DB: Transaction: release User A prior holds + findOneAndUpdate (available/expired -> held, +5m TTL)
    DB-->>API: Updated Show
    API-->>U1: 200 OK (holdExpiresAt, itemized subtotal + fee + GST)

    U2->>API: POST /api/bookings { showId, seats: ["D5"] }
    API->>DB: Transaction: findOneAndUpdate (D5 available OR heldBy User B)
    DB-->>API: null (D5 actively held by User A)
    API-->>U2: 409 Conflict { code: "SEAT_CONFLICT", unavailableSeats: ["D5"] }

    U1->>API: POST /api/bookings { showId, seats: ["D5"], paymentMethod: "UPI" }
    API->>DB: Transaction: findOneAndUpdate (heldBy User A -> booked) + Booking.create
    DB-->>API: Commit Transaction
    API-->>U1: 201 Created (Booking + Reference + QR payload)
```

### Key Engineering Challenges Solved
1. **Preventing Double Booking Under Race Conditions:** Reading a `Show` document and then saving `seat.status = "booked"` creates a Time-of-Check to Time-of-Use (TOCTOU) race. CineBook eliminates this by executing an atomic `Show.findOneAndUpdate` inside a Mongoose transaction where the query predicate itself asserts every requested seat is currently `available` (or an expired hold, or actively held by the requesting user). If a concurrent request modifies the document first, MongoDB either fails the filter (`null` result) or raises a `TransientTransactionError` (`WriteConflict` code `112`), both returning `HTTP 409 Conflict` with `unavailableSeats` so the UI immediately refreshes the map.
2. **Recovering Abandoned Checkouts Without Redis:** Instead of running a separate Redis instance or polling worker, each held seat stores `heldBy` and `holdExpiresAt`. Both `showService.getShowDetail` and `bookingService` conditional queries treat `status === "held" && holdExpiresAt <= now` as claimable and reset expired holds atomically on read/write.
3. **Server-Authoritative Pricing & Rollback Safety:** Any price fields sent by the client are ignored. The backend computes `subtotal`, `convenienceFee` (₹25/seat), and `gst` (18% of fee) directly from `Show.seats` inside the transaction. If `Booking.create` fails after `Show.findOneAndUpdate`, the transaction aborts and rolls back the seat status automatically.

---

## Local Installation & Setup

### Prerequisites
- Node.js `v20+` and npm
- MongoDB Atlas cluster **or** local MongoDB running as a single-node replica set (required for multi-document ACID transactions):
  ```bash
  mongod --replSet rs0 --dbpath /path/to/data
  # In mongosh (first time only): rs.initiate()
  ```

### 1. Backend Setup
```bash
cd backend
npm install
cp .env.example .env
```

Configure `backend/.env`:
```env
PORT=5001
NODE_ENV=development
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/cinebook?retryWrites=true&w=majority
JWT_SECRET=replace_with_a_long_random_secret_string_at_least_32_chars
CLIENT_URL=http://localhost:5173
```

Seed the database idempotently (creates demo users, 10 movies, 6 theatres across 3 cities, and 7 days of upcoming shows):
```bash
npm run seed
```

Start the backend (`http://localhost:5001`):
```bash
npm run dev
```

### 2. Frontend Setup
```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```
Open `http://localhost:5173`. Vite proxies `/api` requests to `http://localhost:5001` so `HttpOnly` cookies work locally.

### Demo Accounts
| Role | Email | Password |
| :--- | :--- | :--- |
| **Customer** | `user@cinebook.in` | `User@1234` |
| **Admin** | `admin@cinebook.in` | `Admin@1234` |

---

## Automated Testing

Both backend and frontend include automated Vitest suites. The backend suite spins up an ephemeral WiredTiger Replica Set via `mongodb-memory-server`—no external database needed.

```bash
# Backend integration, security, concurrency & rollback tests
cd backend && npm test

# Frontend unit & component tests + production bundle check
cd frontend && npm test && npm run build
```

---

## API Overview

| Group | Method & Path | Auth | Description |
| :--- | :--- | :--- | :--- |
| **Health** | `GET /api/health` | Public | API + MongoDB connection status (`200` / `503`) |
| **Auth** | `POST /api/auth/register` | Public | Register customer, hash password, set `HttpOnly` JWT cookie |
| **Auth** | `POST /api/auth/login` | Public | Verify credentials, set `HttpOnly` JWT cookie |
| **Auth** | `POST /api/auth/logout` | Public | Clear JWT cookie |
| **Auth** | `GET /api/auth/me` | User | Fetch current authenticated user |
| **Catalog** | `GET /api/movies` | Public | Filter by `search`, `genre`, `language`, `format`, `city`, `featured`, `page`, `limit` |
| **Catalog** | `GET /api/movies/:id` | Public | Movie details + cast |
| **Catalog** | `GET /api/theatres` | Public | List theatres (optional `?city=`) |
| **Shows** | `GET /api/shows` | Public | Upcoming shows filtered by `movieId`, `city`, `date`, `format`, `language` |
| **Shows** | `GET /api/shows/:id` | Optional | Show details & normalized seat map (cleans expired holds) |
| **Bookings** | `POST /api/bookings/hold` | User | Atomically hold 1–10 seats for 5 minutes; returns itemized fare |
| **Bookings** | `DELETE /api/bookings/hold/:showId` | User | Release current user's active seat hold on a show |
| **Bookings** | `POST /api/bookings` | User | Transactional booking confirmation (`409` on conflict, `400` on past show) |
| **Bookings** | `POST /api/bookings/:id/cancel` | Owner/Admin | Transactional cancellation & atomic seat release |
| **Bookings** | `GET /api/bookings/my` | User | List user's bookings (optional `?status=confirmed\|cancelled`) |
| **Bookings** | `GET /api/bookings/:id` | Owner/Admin | Fetch single booking |
| **Admin** | `GET /api/admin/stats` | Admin | Platform counts & confirmed revenue |
| **Admin** | `POST/PUT/DELETE /api/admin/{movies,theatres,shows}` | Admin | Validated CRUD with transactional delete & booked-show guards |
| **Admin** | `GET /api/admin/bookings` | Admin | Paginated booking list |
| **Admin** | `GET /api/admin/bookings/verify/:reference` | Admin | Verify ticket QR reference |

---

## Deployment Guide

- **Backend (Render / Railway / Fly.io):**
  - Set `NODE_ENV=production`, `PORT`, `MONGO_URI` (MongoDB Atlas), `JWT_SECRET` (>= 16 chars, recommended 32+ random bytes), and `CLIENT_URL` (your deployed frontend origin; supports comma-separated origins).
  - `trust proxy` is enabled so `express-rate-limit` reads client IPs accurately behind reverse proxies.
  - Note: For cross-domain deployments (e.g., `vercel.app` frontend + `onrender.com` backend), cookies use `SameSite=None; Secure`, requiring HTTPS on both origins.
- **Frontend (Vercel / Netlify):**
  - Root directory: `frontend`, Build command: `npm run build`, Output directory: `dist`.
  - Set `VITE_API_URL=https://<your-backend-domain>/api`.
  - `frontend/vercel.json` is included so direct refreshes on routes like `/my-bookings` or `/shows/:id/seats` rewrite cleanly to `index.html`.

---

## Known Limitations

- **Simulated Payment Gateway:** Checkout supports selecting `UPI`, `Card`, or `NetBanking`, but processes payment immediately as a demo simulation rather than integrating Razorpay/Stripe webhooks and idempotency keys.
- **Polling / Manual Refresh for Seat Availability:** Seat updates on `409 Conflict` or manual refresh rather than live WebSocket push broadcasting to all open browsers.
- **Single-Node In-Memory Rate Limiter:** `express-rate-limit` uses the default in-memory store, which works per server instance (a multi-instance deployment would need a shared rate-limit store).
- **Local `mongod` Transactions:** Multi-document transactions require MongoDB to run as a replica set (`rs.initiate()` locally or MongoDB Atlas).
