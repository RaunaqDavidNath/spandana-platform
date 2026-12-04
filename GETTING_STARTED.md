# Spandana — Developer Setup & Architecture Guide

> Practical companion to [`README.md`](README.md). Everything below was verified working on
> **macOS (Apple Silicon, arm64)** on 2026-08-09. Where this document and `README.md`
> disagree, **this one reflects what the code actually does**.

---

## Table of Contents

- [1. What This Project Is](#1-what-this-project-is)
- [2. How It Fits Together](#2-how-it-fits-together)
- [3. Prerequisites](#3-prerequisites)
- [4. First-Time Setup](#4-first-time-setup)
- [5. Running It (Every Time)](#5-running-it-every-time)
- [6. Demo Logins](#6-demo-logins)
- [7. The Data Model](#7-the-data-model)
- [8. API Reference](#8-api-reference)
- [9. How a Request Actually Flows](#9-how-a-request-actually-flows)
- [10. Known Gaps & Gotchas](#10-known-gaps--gotchas)
- [11. Troubleshooting](#11-troubleshooting)

---

## 1. What This Project Is

**Spandana** (capstone CPG No. 297) is a TMD — *Temporomandibular Disorder* — diagnostic
platform. TMD is jaw-joint dysfunction, and it is normally assessed by asking the patient
how much their jaw hurts. That is subjective and hard to track over time.

Spandana replaces the questionnaire with **three streams of objective sensor data**:

| Modality | What it measures | Fields in the DB |
| :--- | :--- | :--- |
| **sEMG** (surface electromyography) | Electrical activity of the masseter/temporalis chewing muscles | `right_masseter_rms_uv`, `left_masseter_rms_uv`, `asymmetry_index_percent`, `fatigue_index_hz` |
| **Jaw kinematics** | How far and how straight the jaw opens | `max_opening_mm`, `lateral_deviation_left_mm`, `lateral_deviation_right_mm` |
| **Acoustic joint analysis** | Clicks, pops and grinding (crepitus) in the joint | `acoustic_events` — a JSON list of `{time_sec, type, amplitude_db}` |

These combine into a **TMD Risk Score (0–100)**, bucketed as `LOW` / `MODERATE` / `HIGH`.
That score is the number the whole UI is built around.

Reference ranges worth knowing when reading the data: healthy max jaw opening is
**40–55 mm**, and a high asymmetry index means one side of the jaw is working much harder
than the other. Seeded patient *Simran* opens to only 28 mm with 54.7% asymmetry — that is
why she scores HIGH (84).

There are **three user roles**, each with its own portal:

- **Patient** — sees their own risk score, books appointments, views records, and has a
  one-click emergency button.
- **Doctor** — sees only their *assigned* patients, reviews session analytics, uploads
  reports, and accepts/declines appointment requests.
- **System Manager** — sees system-wide KPIs, manages users, reassigns patients to
  doctors, and monitors live emergency alerts.

---

## 2. How It Fits Together

```
┌─────────────────────────────┐         ┌──────────────────────────────┐
│  FRONTEND  localhost:3000   │         │  BACKEND  localhost:8000     │
│  React 18 + Vite 5          │  HTTP   │  FastAPI + SQLAlchemy 2.0    │
│  Ant Design v5 · Recharts   │ ──────► │  OAuth2 Bearer + JWT (HS256) │
│  React Router v6            │  JSON   │  4 routers · 20 endpoints    │
│                             │ ◄────── │                              │
│  AuthContext  → real JWT    │         │            │                 │
│  DataContext  → mock arrays │         │            ▼                 │
└─────────────────────────────┘         │  spandana.db (SQLite)        │
                                        │  auto-created + auto-seeded  │
                                        └──────────────────────────────┘
```

**Backend** — FastAPI. On startup a `lifespan` hook creates every table and runs the demo
seeder, so there is no migration step and no manual DB setup. Auth is OAuth2 password
bearer issuing HS256 JWTs; role enforcement is a dependency factory,
`require_role([UserRole.DOCTOR])`, applied per-route.

**Frontend** — React + Vite on port 3000, Ant Design v5 themed to medical colors
(`#005A9C` blue, `#00A896` teal, `#D90429` emergency red), Recharts for the sEMG and
kinematics plots. Routes are role-gated client-side by `<ProtectedRoute allowedRoles={[...]}>`.

> **Important:** the frontend is only *partially* wired to the backend. See
> [§10 Known Gaps](#10-known-gaps--gotchas) — this is the single most important thing to
> understand about this codebase.

### Directory map

```
spandana-platform/
├── README.md                  # Project showcase doc
├── GETTING_STARTED.md         # ← you are here
├── project_context.md         # Domain spec: metrics & role workflows
├── backend_and_database.md    # Backend/DB spec: schema, RBAC, API contract
├── demo_users.md              # Demo account list (seeder matches this exactly)
│
├── backend/
│   ├── run.py                 # Dev launcher — THIS is the entry point
│   ├── main.py                # ⚠ leftover uv stub, prints "Hello from backend!" — not used
│   ├── requirements.txt       # Pinned deps (pip)
│   ├── pyproject.toml         # Same deps, uv/poetry style
│   ├── .python-version        # 3.11
│   ├── spandana.db            # SQLite, auto-created here on first run
│   └── app/
│       ├── main.py            # ✅ real FastAPI app: CORS, routers, lifespan
│       ├── config.py          # Settings (pydantic-settings), reads .env if present
│       ├── database.py        # Engine, SessionLocal, get_db dependency
│       ├── seed.py            # Demo data seeder
│       ├── auth/              # jwt_handler.py (tokens + bcrypt), dependencies.py (RBAC)
│       ├── models/            # SQLAlchemy: user, patient, doctor, appointment,
│       │                      #   medical_record, emergency_alert
│       ├── schemas/           # Pydantic request/response models
│       └── routers/           # auth.py, patient.py, doctor.py, manager.py
│
└── frontend/
    ├── vite.config.js         # port 3000, opens browser automatically
    ├── record_walkthrough.js  # ⚠ Playwright demo recorder — Windows-only paths
    └── src/
        ├── App.jsx            # Routes + AntD theme tokens
        ├── context/
        │   ├── AuthContext.jsx   # Login → real API call, with a mock fallback
        │   └── DataContext.jsx   # ⚠ mostly hardcoded mock data
        ├── components/        # Layout/, Modals/, ProtectedRoute
        └── pages/             # Login + patient/, doctor/, manager/
```

---

## 3. Prerequisites

| Tool | Version | Why |
| :--- | :--- | :--- |
| **Python** | **3.11** | `.python-version` pins it; deps are pinned to versions with no 3.14 wheels |
| **Node.js** | 18+ (24 LTS verified) | Vite 5 + the React toolchain |

**Python 3.11 matters.** `requirements.txt` pins exact old builds (`bcrypt==4.0.1`,
`cryptography==50.0.0`, `pydantic-core==2.46.4`). On Python 3.14 several have no prebuilt
wheel and pip tries to compile them from source. On 3.11 all 36 packages install in
seconds.

### If you don't have these (no Homebrew required)

**Python 3.11 via [uv](https://docs.astral.sh/uv/):**
```bash
uv python install 3.11
```

**Node LTS without a package manager** — download the official tarball and symlink it into
`~/.local/bin` (already on PATH on most setups; no `sudo`, no shell-profile edits):
```bash
V=v24.19.0
curl -o /tmp/node.tar.xz https://nodejs.org/dist/$V/node-$V-darwin-arm64.tar.xz
mkdir -p ~/.local/opt && tar -xJf /tmp/node.tar.xz -C ~/.local/opt
ln -sf ~/.local/opt/node-$V-darwin-arm64/bin/{node,npm,npx} ~/.local/bin/
node --version && npm --version
```

---

## 4. First-Time Setup

Run once. Takes about two minutes.

### Backend

```bash
cd ~/Documents/Spandana_capstone

# Create the venv on Python 3.11 (NOT your system python3)
uv venv .venv --python 3.11
# …or without uv:  python3.11 -m venv .venv

source .venv/bin/activate
pip install -r spandana-platform/backend/requirements.txt
```

> The venv lives **outside** the repo at `Spandana_capstone/.venv`, so it can never be
> committed by accident. Putting it in `backend/venv` also works — `.gitignore` covers both.

**No `.env` file is needed.** `README.md` tells you to run `cp .env.example .env`, but
`.env.example` does not exist in the repo (it is gitignored). Every setting in
[`app/config.py`](backend/app/config.py) has a working default, so the app runs fine
without one. To override anything, create `backend/.env`:

```ini
DATABASE_URL=sqlite:///./spandana.db
JWT_SECRET_KEY=change-me
DEBUG=false                 # silences the very noisy SQL echo
FRONTEND_URL=http://localhost:3000
```

### Frontend

```bash
cd ~/Documents/Spandana_capstone/spandana-platform/frontend
npm install
```

On npm 11+ you'll see `npm warn allow-scripts` about esbuild's postinstall being blocked.
**This is harmless** — esbuild ships its arm64 binary as an optional dependency, so Vite
works regardless. No action needed.

---

## 5. Running It (Every Time)

Two terminals.

**Terminal 1 — backend:**
```bash
cd ~/Documents/Spandana_capstone/spandana-platform/backend
source ../../.venv/bin/activate
python run.py
```

**Terminal 2 — frontend:**
```bash
cd ~/Documents/Spandana_capstone/spandana-platform/frontend
npm run dev
```

Then open:

| | URL |
| :--- | :--- |
| **App** | http://localhost:3000 |
| **Swagger API docs** | http://localhost:8000/docs |
| **ReDoc** | http://localhost:8000/redoc |
| **Health check** | http://localhost:8000/health |

Both servers hot-reload on file save. `vite.config.js` has `open: true`, so your browser
launches by itself.

**On first backend run** you should see the seeder print:

```
[SEED] Seeding Spandana demo database matching demo_users.md...
  [MANAGER] Ankush: ankush@sample.com
  [DOCTOR] Dr. Aditi [Radiology & sEMG Diagnostics]
  [PATIENT] Raunaq [TMD: MODERATE | Score: 68.0]
  [APPOINTMENTS] Added 3 appointments.
  [RECORDS] Added 3 medical records with TMD session data.
  [ALERT] Added 1 active emergency alert (Simran).
[DONE] Database seeding complete!
```

On later runs it prints `[OK] Database already seeded. Skipping.` — the seeder bails out if
**any** user row exists.

### Resetting the database

```bash
rm backend/spandana.db      # then restart the backend; it re-creates and re-seeds
```

---

## 6. Demo Logins

Seeded automatically; matches [`demo_users.md`](demo_users.md) exactly.

| Role | Name | Email | Password |
| :--- | :--- | :--- | :--- |
| System Manager | Ankush | `ankush@sample.com` | `samplemanager` |
| System Manager | Ankita | `ankita@sample.com` | `samplemanager` |
| Doctor | Dr. Aditi | `aditi@sample.com` | `sampledoctor` |
| Doctor | Dr. Krrish | `krish@sample.com` | `sampledoctor` |
| Patient | Raunaq | `raunaq@sample.com` | `samplepatient` |
| Patient | Simran | `simran@sample.com` | `samplepatient` |
| Patient | Rahul | `rahul@sample.com` | `samplepatient` |

The three patients are deliberately spread across the risk spectrum so every UI state is
demonstrable:

| Patient | Risk | Score | Max opening | Asymmetry | Story |
| :--- | :--- | ---: | ---: | ---: | :--- |
| **Rahul** (45) | `LOW` | 32 | 44.2 mm ✅ | 14.3% | Occasional click, monitor only |
| **Raunaq** (88) | `MODERATE` | 68 | 34.5 mm ⚠ | 38.1% | Morning bruxism, right TMJ clicking |
| **Simran** (65) | `HIGH` | 84 | 28.0 mm 🔴 | 54.7% | Jaw locking 3×/week — **has an active emergency alert** |

Log in as **Ankush** to see the emergency monitor light up, or as **Dr. Aditi** (Raunaq +
Rahul) vs **Dr. Krrish** (Simran) to see doctor-scoped patient lists differ.

---

## 7. The Data Model

Six tables, all string UUID primary keys.

```
users (id, email, hashed_password, role, is_active, created_at)
  │  role ∈ {PATIENT, DOCTOR, SYSTEM_MANAGER}
  ├──1:1──► patients   (dob, blood_group, assigned_doctor_id ──► doctors.id,
  │                     tmd_risk_score, tmd_risk_level, max_opening_mm,
  │                     lateral_deviation_{left,right}_mm, {left,right}_masseter_rms_uv,
  │                     asymmetry_index_percent, fatigue_index_hz,
  │                     primary_complaints [JSON], vas_pain_score)
  └──1:1──► doctors    (full_name, specialization, available_hours [JSON])

appointments      (patient_id, doctor_id, appointment_date, appointment_type,
                   symptom_description, status)
                   status ∈ {PENDING, ACCEPTED, DECLINED, COMPLETED, CANCELLED}

medical_records   (patient_id, doctor_id, title, file_url, file_type, doctor_notes,
                   session_id, semg_data [JSON], kinematics_data [JSON],
                   acoustic_events [JSON])

emergency_alerts  (patient_id, reason, status, triggered_at, resolved_at, resolved_by)
                   status ∈ {ACTIVE, ACKNOWLEDGED, RESOLVED}
```

The multimodal sensor payloads are stored as **JSON columns**, not normalized tables — so a
session record carries its whole sEMG/kinematics/acoustic blob in one row:

```json
{
  "session_id": "SESS-1042",
  "semg_data":       { "right_masseter_rms_uv": 142.5, "left_masseter_rms_uv": 88.2,
                       "asymmetry_index_percent": 38.1, "fatigue_index_hz": 52.4 },
  "kinematics_data": { "max_opening_mm": 34.5, "reference_range_mm": "40.0 - 55.0",
                       "lateral_deviation_right_mm": 2.1, "lateral_deviation_left_mm": 4.8 },
  "acoustic_events": [ { "time_sec": 1.4, "type": "SINGLE_CLICK", "amplitude_db": 64.2 },
                       { "time_sec": 3.8, "type": "CREPITUS",     "amplitude_db": 48.0 } ]
}
```

SQLite foreign-key enforcement is switched on explicitly via a `PRAGMA foreign_keys=ON`
connect listener in [`database.py`](backend/app/database.py) — SQLite ignores FKs by default.

---

## 8. API Reference

All routes are prefixed `/api/v1`. Everything except `/auth/login` and `/auth/register`
requires an `Authorization: Bearer <token>` header, and every route is role-locked.

### Auth
| Method | Path | Role | Notes |
| :--- | :--- | :--- | :--- |
| `POST` | `/auth/register` | public | Create an account |
| `POST` | `/auth/login` | public | **form-encoded** `username` + `password` → JWT |
| `GET` | `/auth/me` | any | Current user profile |

> Login takes `application/x-www-form-urlencoded` (the OAuth2 standard), **not JSON** —
> the field is `username` even though it holds an email.

### Patient
| Method | Path | Notes |
| :--- | :--- | :--- |
| `GET` | `/patient/dashboard` | Profile + TMD metrics + appointments + records |
| `POST` | `/patient/appointments` | Request an appointment (created as `PENDING`) |
| `GET` | `/patient/records` | Own medical records |
| `POST` | `/patient/emergency` | Raise an `ACTIVE` alert; body `{ "reason": "..." }` |

### Doctor
| Method | Path | Notes |
| :--- | :--- | :--- |
| `GET` | `/doctor/patients` | **Assigned patients only** |
| `GET` | `/doctor/patients/{id}/records` | Full record timeline |
| `POST` | `/doctor/records/upload` | `multipart/form-data`: `patient_id`, `title`, `doctor_notes`, `session_payload` (JSON string), optional `file` |
| `GET` | `/doctor/appointments` | Request queue |
| `PATCH` | `/doctor/appointments/{id}` | Accept / decline / reschedule |

### System Manager
| Method | Path | Notes |
| :--- | :--- | :--- |
| `GET` | `/manager/analytics` | KPI counts + per-doctor workload |
| `GET` | `/manager/users` | All patients and doctors |
| `POST` | `/manager/assign-doctor` | Map/reassign patient → doctor |
| `GET` | `/manager/emergencies` | Alert log |
| `PATCH` | `/manager/emergencies/{id}` | Update resolution status |

### Try it from the terminal

```bash
TOKEN=$(curl -s -X POST http://localhost:8000/api/v1/auth/login \
  -d "username=raunaq@sample.com&password=samplepatient" \
  | python3 -c "import sys,json;print(json.load(sys.stdin)['access_token'])")

curl -s http://localhost:8000/api/v1/patient/dashboard \
  -H "Authorization: Bearer $TOKEN" | python3 -m json.tool
```

---

## 9. How a Request Actually Flows

Logging in as a patient and loading the dashboard:

1. `Login.jsx` posts form-encoded credentials to `/api/v1/auth/login`.
2. `auth.py` looks up the user, verifies the password with **bcrypt**, and signs a JWT whose
   payload is `{sub: user_id, role, exp}` (24-hour expiry).
3. `AuthContext` stores the token in `localStorage` under `spandana_token` and the user
   under `spandana_user`, so a page refresh keeps you logged in.
4. `App.jsx`'s `RootRedirect` reads `currentUser.role` and sends you to
   `/patient/dashboard`, `/doctor/dashboard`, or `/manager/dashboard`.
5. `<ProtectedRoute allowedRoles={['PATIENT']}>` gates the page in the browser.
6. On the API side, `get_current_user` decodes the JWT and loads the `User` row;
   `require_role([...])` then rejects the wrong role with **403**.
7. Doctor routes apply a second check — a doctor requesting a patient who isn't
   `assigned_doctor_id`-linked to them gets 403, not just filtered results.

---

## 10. Known Gaps & Gotchas

These are real, currently-true issues. Worth reading before you change anything.

### 🔴 The frontend is largely mock data

This is the big one. [`DataContext.jsx`](frontend/src/context/DataContext.jsx) holds
doctors, patients, appointments, prescriptions, messages, medical records, timelines and
alerts as **hardcoded `useState` arrays**. Only three live `fetch` calls exist in the entire
frontend:

- `POST /auth/login` (in `AuthContext.jsx`)
- `GET /manager/analytics` (in `DataContext.jsx`)
- `POST /patient/emergency` (in `DataContext.jsx`)

So the backend's 20 working endpoints are mostly unused by the UI, and edits made in the UI
do not persist to the database. Wiring `DataContext` to the real API is the main
outstanding integration work.

### 🔴 Login silently falls back to a fake token

If the backend is unreachable, `AuthContext.jsx` catches the error and mints
`mock-token-${Date.now()}`, then logs you in anyway. **The UI will appear to work with the
backend completely down**, which makes broken integrations very easy to miss. When
debugging, always confirm the backend is actually up rather than trusting the login screen.

### ⚠ Security items (fine for a demo, not for deployment)

- The JWT secret defaults to a hardcoded literal in `config.py`. Set `JWT_SECRET_KEY` in
  `.env` for anything real.
- `run.py` binds to `0.0.0.0`, so the API is reachable from **anyone on your network**, not
  just localhost. Use `127.0.0.1` if that matters.
- `debug=True` propagates to SQLAlchemy `echo=True`, so every SQL statement — including
  seeded bcrypt hashes — is printed to the console.

### ⚠ Docs vs. reality

- `README.md`'s directory tree calls the root `capstone-website/`; it is `spandana-platform/`.
- `README.md` says to copy `.env.example`, which doesn't exist (see §4).
- It shows `spandana.db` at the project root; it is actually created wherever you launch
  from — `backend/spandana.db` if you follow §5.
- `backend/README.md` is an **empty file**.

### ⚠ Dead / non-portable files

- `backend/main.py` is a leftover uv scaffold that just prints `"Hello from backend!"`. The
  real app is `backend/app/main.py`. Don't confuse them.
- `frontend/record_walkthrough.js` is a Playwright walkthrough recorder hardcoded to a
  **Windows** artifact path (`C:/Users/asus/...`) and the `msedge` browser channel. It will
  not run on macOS or Linux as written.

### ⚠ No migrations, no tests

Schema changes are applied by `Base.metadata.create_all()`, which **only creates missing
tables — it never alters existing ones**. If you add a column to a model, you must delete
`spandana.db` and let it re-seed, or add Alembic. There is also no test suite.

---

## 11. Troubleshooting

| Symptom | Cause & fix |
| :--- | :--- |
| `pip install` compiling from source / failing on `bcrypt`, `cryptography` | You're on Python 3.13/3.14. Rebuild the venv on **3.11** (§3). |
| `command not found: node` / `npm` | Node isn't installed — see §3. |
| Login "works" but every page shows stale data | The mock-token fallback. Check the backend is running: `curl localhost:8000/health`. |
| `Address already in use` on 8000 or 3000 | `lsof -ti:8000 \| xargs kill` (or `:3000`). |
| CORS errors in the browser console | Your frontend is on an unexpected port. `app/main.py` allows 3000 and 5173 only; add yours or set `FRONTEND_URL`. |
| DB changes not appearing after editing a model | `create_all` never alters tables. Delete `backend/spandana.db` and restart. |
| Seeder says "already seeded" but tables look empty | Any single `users` row short-circuits it. Delete the DB file. |
| Console flooded with SQL | Set `DEBUG=false` in `backend/.env`. |
| `npm warn allow-scripts` about esbuild | Harmless — see §4. |
```
