# CineBook — Full-Stack Movie Ticket Booking Platform

CineBook is a full-stack cinema ticketing platform inspired by BookMyShow, engineered with React, Vite, Express.js, and MongoDB. It features cookie-based JWT authentication, multi-city showtime scheduling, interactive seat selection with per-show seat inventories, ACID-transactional booking concurrency protection, QR-coded digital tickets, and a role-protected Admin Studio.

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

---

## Key Features

- **Cinematic Discovery & Search**: Sticky navigation bar with live debounced search, city selector (`Delhi-NCR`, `Mumbai`, `Bengaluru`), responsive hero carousel, and multi-facet filtering by genre, language, and format.
- **Movie Details & 7-Day Showtimes**: Rich movie detail view (synopsis, cast, duration, rating, release date, formats) flowing into an interactive 7-day theatre & showtime picker with live seat availability indicators.
- **Interactive Seat Selection**: Category-grouped seating map (`Recliner`, `Prime`, `Classic`) with curved `SCREEN THIS WAY` indicator, real-time booked/selected/available states, and sticky booking summary.
- **Concurrency-Safe Transactional Booking**: Uses MongoDB sessions, ACID transactions, and atomic conditional `arrayFilters` updates to guarantee a seat can never be double-booked—returning `HTTP 409 Conflict` on race conditions and refreshing the UI automatically.
- **Protected My Bookings & Digital Tickets**: Generates scannable QR-coded tickets containing verifiable booking references, accessible exclusively to the booking owner or an administrator.
- **Admin Studio**: Backend-enforced RBAC dashboard for full CRUD management of Movies, Theatres, and Shows (automatically generating independent per-show seat inventories).
- **Security Hardening**: HTTP-only JWT cookies, `bcrypt` password hashing, `helmet` security headers, strict credentialed `cors`, `express-rate-limit`, and `express-validator` input validation.

---

## Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, Vite, React Router DOM v6, Context API, Axios, React Hot Toast, Lucide React, `qrcode.react`, Modular Custom CSS (CSS Cascade Layers & Design Tokens) |
| **Backend** | Node.js, Express 5 (MVC Architecture), Mongoose, JWT (`jsonwebtoken`), `bcrypt`, `cookie-parser`, `helmet`, `cors`, `express-rate-limit`, `express-validator` |
| **Database** | MongoDB (`cinebook` database, Replica Set for multi-document ACID transactions) |

---

## Architecture & Folder Structure

```text
bookMyShow/
├── .gitignore
├── README.md
├── screenshots/
│   ├── 01-home-page.png
│   ├── 02-movie-details.png
│   ├── 03-seat-selection.png
│   └── 04-digital-ticket.png
├── backend/
│   ├── .env.example
│   ├── package.json
│   ├── server.js
│   ├── config/
│   │   └── db.js
│   ├── models/
│   │   ├── User.js
│   │   ├── Movie.js
│   │   ├── Theatre.js
│   │   ├── Show.js
│   │   └── Booking.js
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── movieController.js
│   │   ├── theatreController.js
│   │   ├── showController.js
│   │   ├── bookingController.js
│   │   └── adminController.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── movieRoutes.js
│   │   ├── theatreRoutes.js
│   │   ├── showRoutes.js
│   │   ├── bookingRoutes.js
│   │   └── adminRoutes.js
│   ├── middleware/
│   │   ├── authMiddleware.js
│   │   ├── adminMiddleware.js
│   │   ├── errorMiddleware.js
│   │   ├── rateLimitMiddleware.js
│   │   └── validateMiddleware.js
│   ├── utils/
│   │   ├── asyncHandler.js
│   │   ├── cookieOptions.js
│   │   ├── generateToken.js
│   │   └── seatGenerator.js
│   └── seed/
│       └── seed.js
└── frontend/
    ├── .env.example
    ├── index.html
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── App.jsx
        ├── main.jsx
        ├── assets/
        │   └── fallbackPoster.js
        ├── styles/
        │   ├── tokens.css
        │   ├── global.css
        │   └── components.css
        ├── services/
        │   ├── api.js
        │   ├── authService.js
        │   ├── movieService.js
        │   ├── theatreService.js
        │   ├── showService.js
        │   ├── bookingService.js
        │   └── adminService.js
        ├── context/
        │   ├── AuthContext.jsx
        │   └── BookingContext.jsx
        ├── hooks/
        │   ├── useDates.js
        │   └── useDebounce.js
        ├── layouts/
        │   └── MainLayout.jsx
        ├── components/
        │   ├── ConfirmDialog.jsx
        │   ├── Footer.jsx
        │   ├── HeroCarousel.jsx
        │   ├── ImageWithFallback.jsx
        │   ├── MovieCard.jsx
        │   ├── MovieFilters.jsx
        │   ├── Navbar.jsx
        │   ├── ProtectedRoute.jsx
        │   ├── SeatMap.jsx
        │   ├── SkeletonLoader.jsx
        │   └── TicketCard.jsx
        └── pages/
            ├── HomePage.jsx
            ├── MovieDetailsPage.jsx
            ├── ShowtimesPage.jsx
            ├── SeatSelectionPage.jsx
            ├── MyBookingsPage.jsx
            ├── LoginPage.jsx
            ├── RegisterPage.jsx
            ├── AdminDashboardPage.jsx
            └── NotFoundPage.jsx
```

---

## Installation & Setup

### 1. Prerequisites
- Node.js `v20+` and npm
- MongoDB Atlas cluster (or local MongoDB configured as a replica set for transactions)

### 2. Backend Setup

```bash
cd backend
npm install
cp .env.example .env
```

Edit `backend/.env` with your MongoDB Atlas connection string and secret:

```env
PORT=5001
NODE_ENV=development
MONGO_URI=mongodb+srv://<username>:<db_password>@cluster0.ygkjgtc.mongodb.net/cinebook?retryWrites=true&w=majority
JWT_SECRET=your_long_random_jwt_secret
CLIENT_URL=http://localhost:5173
```

> **Note:** Make sure your current IP address is whitelisted in MongoDB Atlas **Network Access** before connecting or seeding.

### 3. Seed the Database

The seed script verifies database connectivity first and runs idempotently using upserts (`$setOnInsert`), never overwriting existing data:

```bash
cd backend
npm run seed
```

### 4. Frontend Setup

```bash
cd frontend
npm install
cp .env.example .env
```

### 5. Run Both Servers in Development

Terminal 1 (Backend on `http://localhost:5001`):
```bash
cd backend
npm run dev
```

Terminal 2 (Frontend on `http://localhost:5173`):
```bash
cd frontend
npm run dev
```

Vite proxies `/api` requests to `http://localhost:5001` so HTTP-only cookies work seamlessly across local development.

---

## Demo Credentials

| Role | Email | Password |
| :--- | :--- | :--- |
| **Customer** | `user@cinebook.in` | `User@1234` |
| **Admin** | `admin@cinebook.in` | `Admin@1234` |

---

## API Overview

### Auth (`/api/auth`)
- `POST /api/auth/register` — Register user, hash password, set HTTP-only JWT cookie
- `POST /api/auth/login` — Authenticate credentials, set HTTP-only JWT cookie
- `POST /api/auth/logout` — Clear JWT cookie
- `GET /api/auth/me` — Return currently authenticated user (`protect`)

### Movies, Theatres & Shows
- `GET /api/movies` — Search (`?search=`), filter (`?genre=&language=&format=&featured=`), paginate (`?page=&limit=`), and return filter facets
- `GET /api/movies/:id` — Fetch single movie details
- `GET /api/theatres` — List theatres (optional `?city=`)
- `GET /api/shows` — List upcoming shows filtered by `movieId`, `city`, `date`, `format`, `language`
- `GET /api/shows/:id` — Fetch full show details with independent seat map & category pricing

### Bookings (`/api/bookings`, protected)
- `POST /api/bookings` — Transactional seat booking (`showId`, `seats[]`). Computes authoritative total on server; returns `409 Conflict` if any seat is already booked
- `GET /api/bookings/my` — List authenticated user's confirmed bookings
- `GET /api/bookings/:id` — Retrieve single booking (owner or admin only)

### Admin (`/api/admin`, protected + admin role)
- `GET /api/admin/stats` — Platform counts
- `POST / PUT / DELETE /api/admin/movies/:id` — Manage movies
- `POST / PUT / DELETE /api/admin/theatres/:id` — Manage theatres
- `POST / PUT / DELETE /api/admin/shows/:id` — Manage shows & seat pricing

---

## Transactional Booking Workflow

1. Client submits `POST /api/bookings` with `{ showId, seats: ["A5", "A6"] }`. Any price fields sent by the client are ignored.
2. Backend starts a Mongoose `ClientSession` and `session.startTransaction()`.
3. Backend reads the `Show` document in-session, validates all seat numbers exist, and runs an atomic conditional `Show.findOneAndUpdate`:
   - Filter requires `$all` requested seats to currently match `{ seatNumber, status: "available" }`.
   - `arrayFilters` updates those exact seat subdocuments to `status: "booked"`.
4. If `findOneAndUpdate` returns `null` or a MongoDB `WriteConflict` (`TransientTransactionError`) occurs under simultaneous requests, the transaction aborts and returns `HTTP 409 Conflict` with `unavailableSeats`.
5. Otherwise, backend computes `totalAmount` from the authoritative `Show` seat prices, generates a unique `bookingReference` (`CB-YYYYMMDD-XXXXXX`), creates the `Booking` inside the session, and commits the transaction.

---

## Security Considerations

- Passwords are stored exclusively as salted `bcrypt` hashes and excluded from queries by default (`select: false`).
- JWT tokens are stored in `HttpOnly` cookies (`SameSite=Lax` in dev, `SameSite=None; Secure` in production), preventing client-side JavaScript access.
- `helmet`, credentialed `cors`, `express-rate-limit` (dedicated stricter limiter on `/api/auth`), and `express-validator` protect all endpoints.
- Admin operations and booking ownership checks are enforced strictly on the backend.
