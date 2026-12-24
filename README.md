# TurfZone — Frontend Web App (`turf-booking-client`)

Next.js (App Router) + TypeScript + Tailwind CSS + Firebase Google Auth + Stripe Checkout frontend for **TurfZone**, a full-stack Turf & Sports Court Booking platform.

## Problem & Solution
Booking sports turfs manually often leads to double-booked time slots, unclear pricing, and payment disputes. **TurfZone** lets players browse verified arenas with server-side filtering, pick real-time available hourly slots, pay securely with Stripe (sandbox), and receive owner confirmation — all backed by role-based dashboards.

## Roles & Features
- **Player (`/dashboard/player`):** Browse & search turfs, view real-time open/booked hourly slots, book & pay via Stripe sandbox, edit booking notes, cancel/delete pending bookings, view payment history, and print/download booking receipts.
- **Turf Owner (`/dashboard/owner`):** Full CRUD on own turfs, view revenue analytics per turf, approve paid bookings, mark sessions completed, or cancel bookings.
- **Admin (`/dashboard/admin`):** Platform-wide analytics & charts, manage all users (change role, block/unblock), view all Stripe payments & total revenue, oversee all bookings.

## Tech Stack
- **Frontend:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, Lucide React, Recharts
- **Authentication:** Email/Password + Firebase Google Sign-In (`firebase`) + Custom Express JWT
- **Backend & DB:** Node.js + Express + PostgreSQL (Neon/Supabase) + Prisma ORM
- **Payments:** Stripe Checkout (Test / Sandbox Mode)

## Live Links
- **Live Client:** https://turfzone-client-gamma.vercel.app
- **Live Server:** https://turfzone-server.vercel.app
- **Server GitHub Repo:** _Add server repo URL_

## Test Login Credentials
| Role | Email | Password |
| --- | --- | --- |
| **Admin** | `admin@turfzone.com` | `Admin123!` |
| **Turf Owner** | `owner@turfzone.com` | `Owner123!` |
| **Player** | `player@turfzone.com` | `Player123!` |

## Token Storage Explanation (Where & Why)
We store the Express-issued JWT in `localStorage` (`turfzone_jwt_token`) and attach it as `Authorization: Bearer <token>` on every private API request. On page load or private-route reload, `AuthContext` calls `GET /api/auth/me` before `ProtectedRoute` decides whether to redirect — ensuring reloading private routes never breaks.

**Why not cross-site `HttpOnly` cookies here?** Because the Next.js frontend (Vercel) and Express API (Render) live on different domains, third-party `SameSite=None` cookies are blocked by Safari, Brave, and Chrome Incognito. Using Bearer JWTs ensures 100% reliability across browsers while keeping secrets strictly in `.env` and validating both the JWT signature and the user's current `role` / `isBlocked` state in PostgreSQL on every API call.

## Key Design Decision
**Server-Side Transaction Lock to Prevent Double Booking:** Even though the frontend disables already-booked hourly slots visually on `/turfs/[id]`, two players could click the same slot at the exact same second. Therefore, our Express backend enforces the rule inside `prisma.$transaction` on `POST /api/bookings`, checking for any active (`PENDING`, `PAID`, `APPROVED`, `COMPLETED`) booking matching `(turfId, bookingDate, timeSlot)` before inserting and returning `409 Conflict` if taken.

## Local Setup
1. Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_FIREBASE_*`.
2. Run:
```bash
npm install
npm run dev
```
