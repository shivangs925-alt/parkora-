# ParkSmart — Smart Parking Management System

ParkSmart is a modern, responsive, full-stack Smart Parking Management System built with **React, TypeScript, Vite, Tailwind CSS, Recharts, and Firebase** (Authentication, Cloud Firestore, Cloud Functions, and Hosting).

It enables drivers to inspect real-time parking bay availability, reserve hourly parking slots without overlapping conflicts, manage and cancel reservations, and track booking history — while providing facility administrators with role-protected slot controls, user governance, and analytics.

---

## Project Objectives

1. Eliminate time wasted searching for open parking spaces by surfacing live bay availability (`Available`, `Occupied`, `Reserved`, `Maintenance`).
2. Prevent simultaneous duplicate or overlapping hourly reservations using atomic Firestore transactions inside Firebase Cloud Functions.
3. Provide transparent hourly pricing (**₹30/hr**) with automatic fare calculation and instant digital booking IDs.
4. Separate driver capabilities from administrator governance using server-side Firebase Custom Claims (`admin: true`).
5. Include an interactive **Demo Mode** when Firebase credentials are not configured so evaluators can explore every workflow immediately.

---

## Key Features

- **Landing Page**: Hero showcase ("Smart Parking. Smarter Cities."), live parking deck preview, animated statistics, features, how-it-works guide, benefits, and contact inquiry form.
- **Authentication**: Email/password login & registration, show/hide password toggle, Remember Me persistence, forgot-password reset, Google Sign-In (when Firebase is configured), and protected user/admin routes.
- **User Dashboard**: Personalized greeting, live KPI counters (Total, Active/Confirmed, Completed bookings, Available slots), Recharts booking/spend area chart, and recent activity feed.
- **Interactive Parking Lot Management**: 6 initial parking bays (`P1`–`P6`) with color-coded statuses (Green = Available, Red = Occupied, Orange = Reserved, Slate = Maintenance), 24-hour slot schedule inspector, and date/hour/duration filters.
- **Parking Booking System**: Validated booking workflow with on-the-hour start times, 1–12 hour duration selection, automatic ₹30/hr fare calculation, Demo Pay-at-Parking status, and unique Booking ID generation (`PS-YYYYMMDD-XXXX`).
- **My Bookings**: Search, status filtering, date sorting, digital parking pass modal, and one-click cancellation that releases reserved time blocks.
- **User Profile**: View/update name, phone number, vehicle registration plate, change password, and sign out.
- **Admin Dashboard**: Protected via Firebase Custom Claims (`admin: true`). Includes Recharts analytics (daily revenue, monthly performance, occupancy donut, slot popularity), parking slot CRUD & maintenance toggle, all-bookings search/cancel, and user access management.
- **Toast Notification System**: Real-time success, error, warning, and info notifications across all operations.

---

## Technologies Used

| Layer | Technology |
| --- | --- |
| **Frontend** | React 18, TypeScript, Vite, Tailwind CSS, React Router v6, Lucide React, Recharts |
| **Backend** | Firebase Authentication, Cloud Firestore, Firebase Cloud Functions v2 (Node 20) |
| **Testing** | Vitest, React Testing Library, jsdom, ESLint, TypeScript (`tsc`) |
| **Deployment** | Firebase Hosting, Firestore Security Rules & Composite Indexes |

---

## Project Architecture & Folder Structure

```text
ParkSmart/
├── public/
│   └── logo.svg
├── src/
│   ├── components/
│   │   ├── AppLayout.tsx
│   │   ├── BookingCard.tsx
│   │   ├── Footer.tsx
│   │   ├── Navbar.tsx
│   │   ├── ParkingSlot.tsx
│   │   ├── ProtectedRoute.tsx
│   │   ├── Sidebar.tsx
│   │   ├── StatisticsCard.tsx
│   │   └── ToastContainer.tsx
│   ├── context/
│   │   ├── AuthContext.tsx
│   │   └── ToastContext.tsx
│   ├── hooks/
│   │   ├── useBookings.ts
│   │   └── useParkingSlots.ts
│   ├── pages/
│   │   ├── AdminDashboard.tsx
│   │   ├── Booking.tsx
│   │   ├── Dashboard.tsx
│   │   ├── Home.tsx
│   │   ├── Login.tsx
│   │   ├── MyBookings.tsx
│   │   ├── Parking.tsx
│   │   ├── Profile.tsx
│   │   └── Register.tsx
│   ├── services/
│   │   ├── authService.ts
│   │   ├── bookingService.ts
│   │   ├── demoStore.ts
│   │   ├── firebase.ts
│   │   └── parkingService.ts
│   ├── test/
│   │   ├── app.test.tsx
│   │   ├── demoStore.test.ts
│   │   └── parkingUtils.test.ts
│   ├── types/
│   │   └── index.ts
│   ├── utils/
│   │   ├── parkingUtils.ts
│   │   └── validation.ts
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── functions/
│   ├── scripts/
│   │   ├── seedSlots.ts
│   │   └── setAdmin.ts
│   ├── src/
│   │   └── index.ts
│   ├── package.json
│   └── tsconfig.json
├── firestore.rules
├── firestore.indexes.json
├── firebase.json
├── .env.example
├── package.json
└── README.md
```

---

## Installation & Local Setup

### 1. Install Dependencies

```bash
cd ParkSmart
npm install
cd functions
npm install
cd ..
```

### 2. Run Locally in Demo Mode (Zero Configuration Required)

If `.env` is absent or Firebase variables are blank, ParkSmart automatically launches in **Simulated Demo Mode** with local persistence (`localStorage`):

```bash
npm run dev
```

Open the local URL printed by Vite (default `http://localhost:5173`).
On `/login`, click **Demo Driver** or **Demo Admin** to explore all user and administrator features immediately. Demo bookings are clearly marked as **SIMULATED**.

---

## Firebase Production Setup

### 1. Create a Firebase Project
1. Open the [Firebase Console](https://console.firebase.google.com/) and create a project (e.g. `parksmart-prod`).
2. Enable **Authentication** -> Sign-in method: enable **Email/Password** and optionally **Google**.
3. Create a **Cloud Firestore** database in production mode.
4. Upgrade the project to the **Blaze** plan if deploying Cloud Functions v2.

### 2. Configure Environment Variables

Copy `.env.example` to `.env` and fill in your Firebase Web App SDK values from **Project Settings -> General -> Your apps**:

```bash
cp .env.example .env
```

```env
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
VITE_FIREBASE_FUNCTIONS_REGION=us-central1
```

> **Security Note:** Never commit `.env` or `serviceAccountKey.json` to Git/GitHub. Both are listed in `.gitignore`.

### 3. Deploy Firestore Rules, Indexes & Cloud Functions

Install the Firebase CLI and authenticate:

```bash
npm install -g firebase-tools
firebase login
firebase use --add
```

Deploy Firestore rules, indexes, and Cloud Functions:

```bash
firebase deploy --only firestore:rules,firestore:indexes,functions
```

### 4. Seed Initial Parking Slots (`P1`–`P6`)

1. Download a Service Account private key from **Firebase Console -> Project Settings -> Service Accounts -> Generate new private key**.
2. Save it at `functions/serviceAccountKey.json` (gitignored).
3. Run:

```bash
cd functions
npx ts-node scripts/seedSlots.ts
```

### 5. Grant Administrator Custom Claims

Users cannot promote themselves to administrator from the frontend or by editing Firestore directly. Use the server-side Admin SDK script:

```bash
cd functions
npx ts-node scripts/setAdmin.ts admin-user@example.com
```

The user must sign out and sign back in for the `{ admin: true }` custom claim to take effect.

---

## Build, Test & Deploy

```bash
# TypeScript typecheck
npm run typecheck

# ESLint check
npm run lint

# Automated unit & integration tests
npm test

# Production build (outputs to dist/)
npm run build

# Build Cloud Functions
npm --prefix functions run build

# Deploy full stack to Firebase Hosting
firebase deploy
```

### Deploying to GitHub Pages

This repository includes `.github/workflows/deploy.yml` which automatically builds the Vite production bundle with the repository subpath (`/${{ github.event.repository.name }}/`) and adds a `404.html` SPA fallback.

1. Push the repository to GitHub (`main` branch).
2. In your GitHub repository, open **Settings -> Pages**.
3. Under **Build and deployment -> Source**, select **GitHub Actions** (do **not** use *Deploy from a branch*, which serves raw unbuilt `index.html` and causes a white screen).
4. Optional: Add your `VITE_FIREBASE_*` keys under **Settings -> Secrets and variables -> Actions** if using live Firebase instead of Demo Mode.

---

## Screenshots

*(Add screenshots of Landing Page, Interactive Parking Grid, Booking Flow, User Dashboard, and Admin Analytics here after deployment.)*
