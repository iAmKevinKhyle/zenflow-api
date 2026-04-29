# ZenFlow Master Backend API Plan
**Stack:** Node.js, Express, MongoDB, Mongoose

## 1. Unified Database Schema Architecture

### A. Core User & Profiles
* **User Collection:** * `email` (Unique), `password` (Hashed), `role` (Admin/Therapist/Customer), `status` (Active/Suspended/Pending).
* **TherapistProfile Collection:** * `userId` (Ref), `bio`, `specialties[]`, `experience`, `services[]`, `location` (GeoJSON), `isVerified`, `walletBalance`.
* **CustomerProfile Collection:** * `userId` (Ref), `phone`, `savedAddresses[]`, `favorites[]`.

### B. Operations & Finance
* **Booking Collection:** * `customerId`, `therapistId`, `service`, `schedule`, `status`, `paymentMethod`, `totalAmount`.
* **ScheduleBlock Collection:** * `therapistId`, `date`, `startTime`, `endTime`, `type` (Booking/Personal).
* **Transaction Collection:** * `bookingId`, `amount`, `commission` (15%), `type` (Inflow/Payout), `status`.

---

## 2. Integrated API Route Map

### 🔓 Public / Auth Routes (`/api/auth`)
* `POST /register`: Specific payloads for Customer vs. Therapist (Application mode).
* `POST /login`: Generates JWT with `id` and `role` payload.

### 👥 Customer Endpoints (`/api/customer`)
* `GET /therapists`: Search by location, specialty, and rating.
* `POST /bookings`: Create booking (Triggers availability check).
* `GET /bookings/my`: View personal booking history.
* `POST /reviews`: Rate a therapist after a completed session.

### 🛡️ Therapist Endpoints (`/api/therapist`)
* `GET /dashboard`: Summary of today's earnings and upcoming sessions.
* `GET /schedule`: View and manage calendar blocks.
* `PATCH /profile`: Update services, bio, and availability.
* `POST /withdraw`: Request payout of wallet balance to GCash.

### ⚙️ Admin Endpoints (`/api/admin`)
* `GET /users`: Full management of account statuses.
* `GET /applications`: Queue of therapists waiting for verification.
* `PATCH /verify/:id`: Approve/Reject therapist credentials.
* `GET /revenue`: Platform-wide financial reporting and GMV tracking.

---

## 3. Global Business Logic & Middleware

### Middlewares
1.  **protect**: Verifies JWT and attaches `req.user`.
2.  **restrictTo(...roles)**: Enforces role-based access (e.g., only Admin can see `/revenue`).
3.  **checkVerification**: Prevents unverified therapists from going "Online."

### Core Business Functions
* **ConflictEngine**: Validates that no two bookings overlap for a single therapist.
* **WalletEngine**: 
    * If **Online Payment**: Adds (Amount - 15%) to Therapist Wallet.
    * If **COS**: Records 15% as a "debt" in the Transaction ledger to be settled later.
* **GeoSearch**: Uses `$near` and `maxDistance` to find therapists within a specific radius of a customer.

---

## 4. System Events & Notifications (Websockets/Hooks)
* `NEW_BOOKING`: Notifies Therapist immediately.
* `BOOKING_CONFIRMED`: Notifies Customer.
* `LOW_WALLET_BALANCE`: Warns Therapist if COS debt is too high.
* `APPLICANT_VERIFIED`: Welcome email and dashboard activation for new Pro.