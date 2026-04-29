# ZenFlow Customer Backend API Plan (Node.js, Express, MongoDB)

This document outlines the backend architecture required to support the Customer Experience.

## 1. Database Schemas (Mongoose)

### Booking Schema
* `customerId`: ObjectId (Ref: User)
* `therapistId`: ObjectId (Ref: User)
* `service`: { name: String, duration: Number, price: Number }
* `schedule`: { date: Date, startTime: String }
* `location`: { address: String, coordinates: [Number] } // [long, lat]
* `status`: String (Enum: ['pending', 'confirmed', 'completed', 'cancelled'])
* `totalAmount`: Number

### Review Schema
* `bookingId`: ObjectId (Ref: Booking)
* `customerId`: ObjectId (Ref: User)
* `therapistId`: ObjectId (Ref: User)
* `rating`: Number (1-5)
* `comment`: String
* `createdAt`: Date

---

## 2. API Endpoints & Functions

### A. Discovery & Search (`/api/customer/therapists`)
| Method | Endpoint | Function Name | Description |
|:--- |:--- |:--- |:--- |
| GET | `/` | `searchTherapists` | Filter by specialty, price range, and location (GeoJSON). |
| GET | `/:id` | `getTherapistProfile` | Fetches public profile, services, and reviews. |

### B. Booking Flow (`/api/customer/bookings`)
| Method | Endpoint | Function Name | Description |
|:--- |:--- |:--- |:--- |
| POST | `/` | `createBooking` | Creates a 'pending' booking and checks therapist availability. |
| GET | `/my-bookings` | `getCustomerBookings` | Lists upcoming and past appointments for the user. |
| PATCH | `/:id/cancel` | `cancelBooking` | Allows cancellation based on platform time-rules. |

### C. Profile & Favorites (`/api/customer/profile`)
| Method | Endpoint | Function Name | Description |
|:--- |:--- |:--- |:--- |
| GET | `/` | `getProfile` | Fetches account details and saved addresses. |
| PATCH | `/` | `updateProfile` | Updates name, phone, or default location. |
| POST | `/reviews` | `submitReview` | Allows rating a therapist after a 'completed' status. |

---

## 3. Business Logic & Helpers

* **Availability Checker:** A function that queries the `Bookings` and `Schedules` collections to ensure a therapist isn't already booked for a specific slot.
* **Distance Calculator:** Uses MongoDB `2dsphere` index to calculate the distance between the customer and available therapists.
* **Total Calculation:** Ensures the `totalAmount` matches the service price + any platform fees at the time of booking.

## 4. Security & Middleware
* **JWT Verification:** Standard `protect` middleware for all customer routes.
* **Ownership Check:** Middleware to ensure customers can only view/cancel *their own* bookings.