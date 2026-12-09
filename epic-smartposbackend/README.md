# EPIC Snacks API

Node.js API for the existing EPIC SmartPOS counter. The browser never receives the Firebase Admin key. Firestore security rules deny all direct client access, and every route checks a Firebase ID token plus the staff role stored by the Admin SDK.

## What stays the same

- The Next.js counter UI is unchanged.
- GST stays off. `taxRate` in `settings/business` is `0`, so a bill is items + takeaway parcel − discount, rounded to the nearest rupee.
- The seeded menu is the current snack list. Empty categories stay empty.
- Stock tracking is off unless an admin turns it on for a product. A normal sale does not deduct inventory.
- Card and UPI amounts are cashier-confirmed records. The API does not pretend a payment gateway approved them.

## Requirements

- Node.js 20+
- Java (only for the Firebase emulators)
- A Firebase project, or the local emulator

## Local emulator

```bash
cd D:\EPIC\epic-smartposbackend
npm install
copy .env.example .env
npm run emulators
```

In a second terminal:

```bash
cd D:\EPIC\epic-smartposbackend
npm run seed
npm run dev
```

Emulator-only staff accounts created by the seed:

- Admin: `admin@123` / `admin@123`
- Cashier: `cashier@epicsnacks.local` / `EpicCashier#2026`

The seed refuses to run unless both emulator host variables are set. It does not write to a production project.

## Real Firebase project

1. Create or select one Firebase project.
2. Enable Authentication email/password and Cloud Firestore.
3. Create a service account key. Put the project id, client email and private key in the backend `.env` only.
4. Remove the emulator host lines from `.env`.
5. Deploy `firestore.rules` from this folder: `firebase deploy --only firestore:rules`.
6. Create staff in Firebase Authentication and set custom claim `{ "role": "admin" }` or `{ "role": "cashier" }`.
7. Create a matching `users/{uid}` document with the same `role`, `name`, `email` and `disabled: false`.
8. Add products in Firestore or run a one-off copy of the seed against that project only after you remove the emulator guard yourself. Do not automate production seeding.

## Frontend

```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:5000/api/v1
NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
NEXT_PUBLIC_FIREBASE_APP_ID=
NEXT_PUBLIC_USE_FIREBASE_EMULATOR=true
```

`NEXT_PUBLIC_*` values are the public web config, not the Admin private key.

## Collections

`users`, `products`, `categories`, `orders`, `bills`, `customers`, `payments`, `inventory`, `settings`, `dailyCounters`, plus `auditLogs` for cancel, refund and payment events.

Bill numbers are `ES-0001` style and increase inside a Firestore transaction on `dailyCounters/sequence`. Completing the same paid bill again does not add another sale.

## Scripts

```bash
npm run dev
npm test
npm run build
```

API docs: `http://localhost:5000/api/docs`

Admin panel: `http://localhost:5000/admin`

Health: `GET /health` and `GET /api/v1/health`

The admin panel is for an account whose Firebase role is `admin`. It signs in through the API and then calls the existing product, category, inventory, bill, payment, order, customer, and report routes. While `AUTH_DISABLED=true`, the counter still opens as a cashier without a token. A Bearer token is still checked, so the admin panel can sign in beside that bypass.
