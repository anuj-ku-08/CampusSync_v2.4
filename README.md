<div align="center">

# CampusSync

### Dual College & Hostel Attendance Management System

*Zero-hardware, anti-proxy campus governance powered by 15-second HMAC-SHA256 rotating QR codes, spherical classroom geofencing, live timetable synchronization, and nightly hostel curfew logs.*

<br/>

![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=0f172a)
![TypeScript](https://img.shields.io/badge/TypeScript-Full--Stack-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-v8-646CFF?style=flat-square&logo=vite&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-22.12.0-339933?style=flat-square&logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-v4-000000?style=flat-square&logo=express&logoColor=white)
![Render](https://img.shields.io/badge/Deploy-Render-46E3B7?style=flat-square&logo=render&logoColor=0f172a)
![License](https://img.shields.io/badge/License-MIT-f59e0b?style=flat-square)

<br/>

**[Live Demo](https://your-live-app-url.onrender.com)** *(replace with your deployed URL)* · **[Features](#key-features)** · **[Architecture](#system-architecture)** · **[Security](#anti-proxy-security-pipeline)** · **[API Reference](#rest-api-reference)** · **[Local Setup](#getting-started-local-development)** · **[Deploy on Render](#deploying-to-render)**

</div>

---

## Overview

Higher educational institutions typically manage two closely linked pillars of student governance in disconnected silos: **classroom academic attendance** (subject to strict 75% exam-eligibility rules) and **nightly residential hostel curfew roll-calls** (10:00 P.M. cutoff). Manual paper registers consume valuable lecture time and invite proxy impersonation, biometric terminals require costly hardware and create corridor queues, and static QR code apps are easily bypassed by forwarding screenshots over messaging apps.

**CampusSync** solves both problems inside a single, zero-hardware **Bring-Your-Own-Device (BYOD)** web platform. Students check in using their smartphone camera and browser GPS—verified server-side against a rotating cryptographic QR window and classroom perimeter—while Wardens, Faculty, and Administrators manage curfews, timetables, printable audit reports, and automated compliance alerts from unified role-based dashboards.

---

## Key Features

### Role-Based Portals
- **Student Portal** — View weekly class timetable, track cumulative attendance per course against the **75% threshold**, receive active session alerts, and check in through the live rear-camera anti-proxy QR scanner.
- **Faculty Portal** — Launch **15-second rotating QR sessions** directly from the teaching timetable, monitor active check-ins, apply audited **Manual Overrides** (with mandatory reason logging), and generate date-filtered printable attendance reports & CSV exports.
- **Hostel Warden Portal** — Conduct nightly **10:00 P.M. (`22:00`) curfew roll-calls** by hostel block and room number with one-click statuses (`INSIDE`, `LATE`, `ABSENT_VIOLATION`) and per-student curfew history.
- **Chief Administrator (Dean) Portal** — Manage separate **Student Timetable** and **Faculty Timetable** schedules, configure GPS classroom venues and geofence radii, inspect automated alerts, and provision user accounts & custom roles.
- **Dynamic Custom Institutional Roles** — Admins can assign arbitrary custom roles (e.g., `EXAM_PROCTOR`, `LAB_COORDINATOR`) without code changes; custom-role users automatically land on a dedicated **Custom Role Dashboard**.

### Operational Highlights
- **Live Timetable Synchronization** — Admin additions/edits/deletions propagate cleanly to Student and Faculty dashboards alongside pre-seeded demo schedules (`isDemo` flag).
- **Automated Alerts Drawer** — Real-time event-driven alerts across `LOW_ATTENDANCE` (< 75%), `CURFEW_VIOLATION` (late/absent after 22:00), and `PROXY_ATTEMPT_BLOCKED`.
- **Print-Optimized Audit Sheets & CSV Export** — Filter attendance by preferred date and course, download spreadsheets, or invoke clean browser printing (`@media print`).

---

## System Architecture

```mermaid
flowchart TB
    subgraph Client ["Presentation Layer — React 19 + TypeScript + Tailwind CSS 4"]
        UI_S["Student Portal<br/>(Live Camera + GPS)"]
        UI_F["Faculty Portal<br/>(15s QR + Reports)"]
        UI_W["Warden Portal<br/>(10 PM Curfew)"]
        UI_A["Admin / Dean Portal<br/>(Timetables + RBAC)"]
        UI_C["Custom Role Dashboard<br/>(Dynamic Officers)"]
    end

    subgraph Server ["Application & Security Layer — Node.js + Express (server.ts)"]
        AUTH["Auth & RBAC Middleware<br/>(bcryptjs + requireAuth / requireRole)"]
        QR["Rotating QR Engine<br/>(HMAC-SHA256 · 15s Window)"]
        GEO["Geofence Validator<br/>(Haversine Distance · R = 6,371 km)"]
        ALERT["Automated Alert Engine<br/>(&lt;75% Deficit · Curfew · Proxy)"]
    end

    subgraph Data ["Data Layer — Structured Seeded Collections"]
        DB[("Users · Venues · TimetableSlots<br/>ActiveSession · AcademicAttendance<br/>HostelLogs · AutomatedAlerts")]
    end

    UI_S & UI_F & UI_W & UI_A & UI_C -->|"HTTPS / JSON + Bearer Token"| AUTH
    AUTH --> QR & GEO & ALERT
    QR & GEO & ALERT <--> DB
```

---

## Anti-Proxy Security Pipeline

Every `POST /api/attendance/scan` request runs sequentially through four server-authoritative checks before a student is marked `PRESENT`:

| Layer | Rule / Mechanism | Rejection Code | HTTP Status |
| :---: | :--- | :--- | :---: |
| **1** | **Static Image Upload Block** — Rejects gallery/file uploads (`clientMode === 'IMAGE_UPLOAD'`). Live camera scanning via `getUserMedia()` is enforced. | `IMAGE_UPLOAD_BLOCKED` | `403` |
| **2** | **15-Second Rotating HMAC-SHA256 QR** — Token format: `SYNC-{courseId}-{windowIndex}-{hash}`, where `windowIndex = Math.floor(Date.now() / 15000)` and `hash` is the first 16 hex characters of `HMAC-SHA256(secret, sessionId:courseId:windowIndex)`. Accepts current window `W` and immediate prior window `W - 1` as a network grace margin. | `QR_EXPIRED` | `400` |
| **3** | **Classroom Geofencing (Haversine)** — Requires browser GPS coordinates (`GEOLOCATION_REQUIRED`) and computes great-circle surface distance (`R = 6,371,000 m`) against the venue centroid. Default allowed radius is **50 meters** (configurable per venue). | `GEOFENCE_OUT_OF_BOUNDS` | `403` |
| **4** | **Duplicate Scan Prevention & RBAC** — Blocks duplicate `PRESENT` records for the same `(studentId, courseId, date)` tuple. All protected routes enforce `requireAuth` and `requireRole(...)`. | Duplicate guard / `401` / `403` | `400` / `401` / `403` |

### Security & Persistence Note
This repository is configured as a **self-contained full-stack prototype** for easy cloning and zero-cost live demonstrations:
- Passwords are salted and hashed with **`bcryptjs` (10 rounds)**.
- Bearer session tokens are currently Base64-encoded JSON payloads (`exp`: 24h) for lightweight simulation, and data is stored in **in-memory TypeScript collections** seeded on server start.
- Before deploying for live university production records, replace the simulated token encoder with cryptographically signed JWTs (`jsonwebtoken` / asymmetric keys via environment secrets) and swap the in-memory arrays for a persistent database (e.g., PostgreSQL / Cloud SQL).

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Tailwind CSS v4, Vite v8, Lucide React, Motion |
| **Backend** | Node.js `22.12.0`, Express v4, `tsx`, RESTful JSON API |
| **Security & QR** | `bcryptjs`, Node `crypto` (HMAC-SHA256), `qrcode`, RBAC middleware |
| **Browser APIs** | W3C Media Capture (`getUserMedia`), W3C Geolocation API, CSS `@media print` |
| **Hosting & Build** | Render Blueprint (`render.yaml`), `.npmrc` (`legacy-peer-deps=true`), HTTPS TLS |

---

## Project Structure

```text
CampusSync_v2.4/
├── server.ts                  # Express API, Vite dev middleware, QR/Haversine logic & seed data
├── render.yaml                # Render Blueprint deployment configuration
├── package.json               # Dependencies, scripts & Linux Rolldown optional binding
├── .npmrc                     # Sets legacy-peer-deps=true for clean npm installs
├── .env.example               # Template environment variables
├── index.html                 # HTML entry point
├── vite.config.ts             # Vite 8 + React + Tailwind v4 configuration
└── src/
    ├── App.tsx                # Role-based portal routing
    ├── main.tsx               # React root mount
    ├── index.css              # Tailwind v4 global styling & print rules
    ├── pages/
    │   ├── LoginPage.tsx          # Institutional sign-in & quick demo role selectors
    │   ├── StudentDashboard.tsx   # Attendance bars, timetable & live QR scanner
    │   ├── FacultyDashboard.tsx   # Rotating QR controller, manual override & reports
    │   ├── WardenDashboard.tsx    # Nightly 10:00 PM hostel curfew ledger
    │   ├── AdminDashboard.tsx     # Separate Student/Faculty timetables, venues & RBAC
    │   └── CustomRoleDashboard.tsx# Dynamic view for custom institutional roles
    ├── components/
    │   ├── QRDisplay.tsx          # Live 15s rotating QR renderer & countdown timer
    │   ├── QRScanner.tsx          # Live camera feed & GPS check-in modal
    │   ├── TimetableGrid.tsx      # Reusable weekly schedule grid
    │   ├── AlertsDrawer.tsx       # Automated compliance & proxy alert feed
    │   └── Navbar.tsx             # Navigation bar & alert trigger
    ├── context/               # Authentication & session state context
    ├── services/              # Typed API client helpers
    └── types/                 # Shared TypeScript interfaces
```

---

## Getting Started (Local Development)

### Prerequisites
- **Node.js** `22.12.0` or higher (recommended to match `render.yaml`)
- **npm** `10+`
- A modern browser with camera & geolocation access (`localhost` and `https://` are treated as secure origins)

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/<your-github-username>/CampusSync_v2.4.git
cd CampusSync_v2.4

# 2. Install dependencies (.npmrc automatically sets legacy-peer-deps=true)
npm install --legacy-peer-deps

# 3. Copy environment variables template (optional for local seeded mode)
cp .env.example .env

# 4. Start the unified dev server (Express API + Vite SPA on port 3000)
npm run dev
```

Open **`http://localhost:3000`** in your browser.

### Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Starts Express backend with Vite middleware on port `3000` (`tsx server.ts`). |
| `npm run build` | Compiles the React SPA into `dist/` using Vite 8. |
| `npm run start` | Starts the production Express server (`tsx server.ts`), serving API + `dist/`. |
| `npm run preview` | Previews the Vite static production bundle locally. |
| `npm run lint` | Runs TypeScript type-checking (`tsc --noEmit`). |
| `npm run clean` | Removes build artifacts (`dist` and `server.js`). |

### Environment Variables

See `.env.example` for the template. All core attendance, QR, geofencing, timetable, and hostel features work out of the box with zero external API keys required:

| Variable | Description | Default |
| :--- | :--- | :--- |
| `PORT` | HTTP port bound by Express (`0.0.0.0`) | `3000` |
| `NODE_ENV` | Runtime mode (`development` or `production`) | `development` |
| `NODE_VERSION` | Node.js version used by Render | `22.12.0` |
| `APP_URL` | Hosted public URL (for self-referential links) | Optional |
| `GEMINI_API_KEY` | Optional AI Studio runtime variable (if extending with AI features) | Optional |

---

## Demo Accounts

All pre-seeded evaluation accounts share the default password: **`password123`**

| Role | Name | Email | Portal Highlights |
| :--- | :--- | :--- | :--- |
| **Student** | Aarav Sharma | `aarav@college.edu` | Roll `CS22B104` · Room `B-304` · Timetable & live QR scanner |
| **Student** | Priya Patel | `priya@college.edu` | Roll `CS22B118` · Room `A-210` · Secondary student check-in |
| **Student** | Rohan Deshmukh | `rohan@college.edu` | Roll `CS22B142` · Room `B-306` · Hostel Block B resident |
| **Faculty** | Prof. S. Gupta | `gupta@college.edu` | Launch 15s rotating QR, manual override & printable reports |
| **Warden** | R. K. Verma | `warden@hostel.edu` | Nightly 10:00 PM curfew roll-call (Ramanujan Hostel Block B) |
| **Admin / Dean** | Campus Admin | `admin@college.edu` | Separate Student/Faculty timetables, venues, alerts & custom roles |

---

## REST API Reference

Protected routes expect an `Authorization: Bearer <token>` header returned by `POST /api/auth/login`. Note that `ADMIN` users bypass individual role restrictions in `requireRole`.

### Health & Authentication
| Method | Endpoint | Access | Description |
| :---: | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Readiness healthcheck returning `{ status: "ok", timestamp }`. |
| `POST` | `/api/auth/login` | Public | Authenticates email/password via `bcryptjs` and returns Bearer token + user. |
| `GET` | `/api/auth/me` | Authenticated | Returns the currently signed-in user profile. |

### Users & Dynamic Roles
| Method | Endpoint | Access | Description |
| :---: | :--- | :--- | :--- |
| `GET` | `/api/users` | Authenticated | Lists institutional users. |
| `POST` | `/api/users` | `ADMIN` | Creates a new user account (built-in or custom role). |
| `PUT` | `/api/users/:id/role` | `ADMIN` | Updates a user's role dynamically. |
| `DELETE` | `/api/users/:id` | `ADMIN` | Deletes a user account. |

### Timetables, Venues & Courses
| Method | Endpoint | Access | Description |
| :---: | :--- | :--- | :--- |
| `GET` | `/api/timetable/student` | Authenticated | Returns student-facing timetable slots. |
| `GET` | `/api/timetable/faculty` | Authenticated | Returns faculty-facing teaching timetable slots. |
| `GET` | `/api/timetable/all` | `ADMIN` | Lists all timetable slots across student & faculty views. |
| `POST` | `/api/timetable/slot` | `ADMIN` | Creates a new timetable slot (`STUDENT`, `FACULTY`, or `BOTH`). |
| `PUT` | `/api/timetable/slot/:id` | `ADMIN` | Updates an existing timetable slot. |
| `DELETE` | `/api/timetable/slot/:id` | `ADMIN` | Removes a timetable slot. |
| `GET` | `/api/venues` | Public | Lists classrooms with GPS centroid coordinates and `radiusMeters`. |
| `POST` | `/api/venues` | `ADMIN` | Adds a new geofenced classroom venue (default radius `50 m`). |
| `DELETE` | `/api/venues/:id` | `ADMIN` | Deletes a classroom venue. |
| `GET` | `/api/courses` | Public | Lists available academic courses. |

### Academic Attendance & Anti-Proxy Sessions
| Method | Endpoint | Access | Description |
| :---: | :--- | :--- | :--- |
| `POST` | `/api/attendance/session` | `FACULTY`, `ADMIN` | Starts an active 15-second rotating QR attendance session. |
| `GET` | `/api/attendance/session/active` | Public | Returns the active session and current rotating QR payload/countdown. |
| `POST` | `/api/attendance/session/stop` | `FACULTY`, `ADMIN` | Stops the currently active QR session. |
| `POST` | `/api/attendance/scan` | `STUDENT` | Validates live-camera flag, rotating HMAC token, 50m Haversine geofence & duplicates. |
| `POST` | `/api/attendance/manual` | `FACULTY`, `ADMIN` | Records an audited `MANUAL_OVERRIDE` with mandatory reason. |
| `GET` | `/api/attendance/student/:studentId` | Authenticated | Retrieves course-wise attendance records & percentages for a student. |
| `GET` | `/api/attendance/course/:courseId` | Authenticated | Retrieves course attendance roster and logs. |

### Hostel Curfew, Reports & Alerts
| Method | Endpoint | Access | Description |
| :---: | :--- | :--- | :--- |
| `GET` | `/api/hostel/daily` | Authenticated | Retrieves resident roster and daily 10:00 PM curfew log summary. |
| `POST` | `/api/hostel/rollcall` | `WARDEN`, `ADMIN` | Logs resident curfew status (`INSIDE`, `LATE`, `ABSENT_VIOLATION`) and triggers violation alerts. |
| `GET` | `/api/hostel/history/:studentId` | Authenticated | Retrieves historical curfew entries for a specific resident. |
| `GET` | `/api/reports/attendance` | `ADMIN`, `FACULTY` | Generates date- and course-filtered attendance reports. |
| `GET` | `/api/alerts` | Authenticated | Lists automated compliance and security alerts. |
| `POST` | `/api/alerts/mark-read` | Authenticated | Marks alerts as read. |

---

## Deploying to Render

This repository ships with a ready-to-use **`render.yaml`** Blueprint:

```yaml
services:
  - type: web
    name: campussync-attendance
    runtime: node
    plan: free
    region: oregon
    buildCommand: npm install --legacy-peer-deps && npm run build
    startCommand: npm run start
    healthCheckPath: /api/health
    autoDeploy: true
    envVars:
      - key: NODE_ENV
        value: production
      - key: NODE_VERSION
        value: 22.12.0
```

### Deployment Steps
1. Push your repository to GitHub.
2. In the [Render Dashboard](https://dashboard.render.com/), click **New +** → **Blueprint**.
3. Connect your `CampusSync_v2.4` repository — Render will automatically detect `render.yaml`.
4. Click **Apply** and wait for the build to pass and `/api/health` to return HTTP `200`.

### Build Troubleshooting Notes (Already Configured)
- **Peer Dependency Resolution (`.npmrc`)**: Vite 8 and `esbuild` can trigger `ERESOLVE` errors on strict `npm install`; `.npmrc` sets `legacy-peer-deps=true` and `buildCommand` passes `--legacy-peer-deps`.
- **Rolldown Native Linux Binding**: Pinning `NODE_VERSION=22.12.0` and listing `@rolldown/binding-linux-x64-gnu` under `optionalDependencies` in `package.json` prevents native-binding lookup failures on Render Linux containers.
- **HTTPS Requirement**: Browser `getUserMedia()` (camera) and Geolocation APIs require HTTPS in production — Render provisions TLS certificates automatically on `.onrender.com` URLs.

---

## Roadmap

- [ ] Persistent relational database integration (**PostgreSQL / Cloud SQL** or Drizzle ORM)
- [ ] Cryptographically signed **JWT authentication** with refresh tokens & rate limiting
- [ ] Classroom **Wi-Fi BSSID verification** & **WebAuthn device binding** to counter mock-GPS apps
- [ ] Automated **SMS / WhatsApp parent notifications** for curfew violations & < 75% deficits
- [ ] Installable **Progressive Web App (PWA)** support for mobile check-ins
- [ ] Predictive analytics for early student absenteeism intervention

---

## Contributing

Contributions, bug reports, and feature suggestions are welcome!

1. Fork the repository
2. Create a feature branch (`git checkout -b feat/your-feature`)
3. Commit your changes (`git commit -m "Add your feature"`)
4. Push to your branch (`git push origin feat/your-feature`)
5. Open a Pull Request

---

## Author

- **Name:** `[Your Full Name]`
- **GitHub:** [@your-github-username](https://github.com/your-github-username)
- **Email:** `[your-email@example.com]`
- **Live Demo:** `[https://your-live-app-url.onrender.com]`

---

## License

This project is licensed under the **MIT License** — see the [`LICENSE`](LICENSE) file for details *(add a `LICENSE` file if you wish to publish under MIT).*

---

<div align="center">
<sub>Built with React 19, TypeScript, Tailwind CSS v4, and Express.js</sub>
</div>
