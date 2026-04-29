# ZenFlow Therapist Backend API Plan (Node.js, Express, MongoDB)

This document outlines the backend architecture required for the Therapist Pro experience.

## 1. Database Schemas (Mongoose)

### TherapistProfile (Deep Dive)
* `userId`: ObjectId (Ref: User)
* `bio`: String
* `specialties`: [String]
* `experience`: String
* `services`: [{ name: String, duration: Number, price: Number }]
* `availability`: [{ day: String, slots: [String] }] // Weekly recurring slots
* `walletBalance`: Number (Default: 0)
* `ratingAverage`: Number (Default: 0)

### ScheduleBlock Schema
* `therapistId`: ObjectId (Ref: User)
* `date`: Date
* `startTime`: String
* `endTime`: String
* `type`: String (Enum: ['booking', 'personal_block'])
* `bookingId`: ObjectId (Optional, Ref: Booking)

---

## 2. API Endpoints & Functions

### A. Dashboard & Stats (`/api/therapist/dashboard`)
| Method | Endpoint | Function Name | Description |
|:--- |:--- |:--- |:--- |
| GET | `/stats` | `getTherapistStats` | Today's appointments, total earnings, and pending bookings. |
| GET | `/upcoming` | `getUpcomingSessions` | List of confirmed bookings for the next 48 hours. |

### B. Schedule Management (`/api/therapist/schedule`)
| Method | Endpoint | Function Name | Description |
|:--- |:--- |:--- |:--- |
| GET | `/` | `getSchedule` | Fetches bookings and manual blocks for a date range. |
| POST | `/block` | `createTimeBlock` | Allows therapist to manually mark a slot as 'Unavailable'. |
| DELETE | `/block/:id` | `removeTimeBlock` | Removes a personal block to make time available again. |

### C. Earnings & Wallet (`/api/therapist/earnings`)
| Method | Endpoint | Function Name | Description |
|:--- |:--- |:--- |:--- |
| GET | `/history` | `getEarningsHistory` | List of all completed jobs with breakdown (Total - Commission). |
| POST | `/withdraw` | `requestWithdrawal` | Logs a payout request for the Admin to process via GCash. |

### D. Profile Customization (`/api/therapist/profile`)
| Method | Endpoint | Function Name | Description |
|:--- |:--- |:--- |:--- |
| PATCH | `/` | `updateProfile` | Updates bio, services, or expertise tags. |
| PATCH | `/availability` | `setGeneralAvailability` | Sets recurring weekly work hours. |

---

## 3. Business Logic & Helpers

* **Commission Deduction:** A function triggered upon "Booking Completion" that subtracts the 15% platform fee from the `walletBalance` if the payment was COS.
* **Availability Aggregator:** A complex query that combines `availability` (recurring) and `ScheduleBlocks` (specific dates) to show the Customer exactly when the therapist is free.
* **Notification Triggers:** Socket.io or Push Notification events for "New Booking Request" and "Booking Reminders."

## 4. Security & Middleware
* **Pro Verification:** Middleware that checks if `isVerified === true` before allowing a therapist to appear in search results or accept bookings.
* **Wallet Protection:** Strict validation on withdrawal requests to ensure the therapist has sufficient funds.