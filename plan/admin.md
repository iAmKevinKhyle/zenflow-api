# ZenFlow Admin Backend API Plan (Node.js, Express, MongoDB)

This document outlines the backend architecture required to support the Admin Dashboard.

## 1. Database Schemas (Mongoose)

### User Schema (Extended for Admin)
* `email`: String (Unique, Indexed)
* `password`: String (Hashed)
* `role`: String (Enum: ['admin', 'therapist', 'customer'])
* `status`: String (Enum: ['active', 'suspended', 'pending_verification'])
* `createdAt`: Date

### TherapistProfile Schema (Link to User)
* `userId`: ObjectId (Ref: User)
* `specialties`: [String]
* `experience`: Number
* `governmentIdUrl`: String
* `licenseUrl`: String
* `isVerified`: Boolean (Default: false)
* `verificationDate`: Date

### Transaction Schema
* `bookingId`: ObjectId (Ref: Booking)
* `amount`: Number
* `commission`: Number (15% calculation)
* `paymentMethod`: String (Enum: ['COS', 'Online'])
* `status`: String (Enum: ['pending', 'completed', 'failed'])

---

## 2. API Endpoints & Functions

### A. User Management (`/api/admin/users`)
| Method | Endpoint | Function Name | Description |
|:--- |:--- |:--- |:--- |
| GET | `/` | `getAllUsers` | Fetches all users with pagination and role filtering. |
| GET | `/:id` | `getUserDetails` | Fetches full profile of a specific user. |
| PATCH | `/:id/status` | `updateUserStatus` | Suspends or activates a user account. |
| DELETE | `/:id` | `deleteUser` | Hard delete of a user (use with caution). |

### B. Verification System (`/api/admin/verify`)
| Method | Endpoint | Function Name | Description |
|:--- |:--- |:--- |:--- |
| GET | `/pending` | `getPendingApplications` | List all therapists with `isVerified: false`. |
| PATCH | `/:id/approve` | `approveTherapist` | Sets status to active and sends notification email. |
| PATCH | `/:id/reject` | `rejectTherapist` | Deletes/Flags application and sends rejection reason. |

### C. Revenue & Analytics (`/api/admin/revenue`)
| Method | Endpoint | Function Name | Description |
|:--- |:--- |:--- |:--- |
| GET | `/stats` | `getPlatformStats` | Aggregates Total GMV, Commission, and User counts. |
| GET | `/transactions` | `getTransactionLedger` | Lists all financial movements (Inflow/Outflow). |
| GET | `/payouts` | `getPendingPayouts` | Lists amounts owed to therapists for online payments. |

---

## 3. Middleware & Security

1.  **Auth Middleware (`protect`):** Verifies the JWT token in the request header.
2.  **Role Middleware (`restrictTo('admin')`):** Ensures only users with the `admin` role can access these routes.
3.  **Validation Middleware (Joi or Express-Validator):** Validates incoming IDs and status updates before hitting the database.

## 4. Business Logic (Helper Functions)

* `calculateCommission(amount)`: Calculates the 15% platform cut.
* `formatAdminStats()`: Aggregates MongoDB data into the format needed for the Dashboard cards.
* `sendVerificationEmail(email, status)`: Trigger for Nodemailer to notify therapists of their application result.
"""