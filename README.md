# Haajari Voice AI

**Speak. Manage. Build.** — Voice-first construction workforce attendance, daily wage, and advance ledger for Indian contractors and site supervisors. Built by **Deep IT Labs** for the **Build for Bharat** hackathon.

## Features
- **Voice-First Multilingual Workflow:** Hindi (`hi-IN`), Marathi (`mr-IN`), and English (`en-IN`) speech recognition (`SpeechRecognition` / `webkitSpeechRecognition`) with editable transcript and manual text fallback.
- **Smart Confirmation & Idempotency:** No database writes occur during voice parsing or preview. Every write requires explicit voice or touch confirmation and uses idempotency keys to prevent duplicate records.
- **Spoken Confirmation (TTS):** Locale-matched `SpeechSynthesis` confirmation with replay support.
- **Two Persistence Modes:**
  - `local` (default): Explicit Local Demo Mode backed by `localStorage` with deterministic fictional seed data.
  - `api`: Node.js + Express + Mongoose + MongoDB REST API (`/api/v1`) with Zod validation, Helmet, CORS allowlist, and rate limiting.
- **8+1 Responsive Screens:** Welcome (`/welcome`), Dashboard (`/`), Voice Assistant (`/voice`), Smart Confirmation (`/confirm`), Success (`/success`), Workers (`/workers`), Attendance (`/attendance`), Payments (`/payments`), and Mandatory Voice States Guide (`/voice-states`).

## Windows Setup

### Prerequisites
- Node.js 18+ (tested on Node v26.13.0)
- npm 9+
- Optional: MongoDB (local or MongoDB Atlas) if running in `api` mode

### 1. Install Dependencies
```powershell
npm install
```

### 2. Configure Environment (Optional for Local Demo Mode)
Copy `.env.example` files if you want to customize settings:
- `client/.env.example` -> `client/.env` (`VITE_DATA_MODE=local` or `api`, `VITE_API_BASE_URL=/api/v1`)
- `server/.env.example` -> `server/.env` (`PORT=5000`, `MONGODB_URI=...`, `CLIENT_ORIGIN=http://localhost:5173`)

### 3. Run Development Servers
```powershell
# Run both API server and Vite frontend:
npm run dev

# Or run frontend only (Local Demo Mode):
npm run dev:client
```
Open `http://localhost:5173` in Chrome or Edge.

### 4. Seed / Reset Database (API Mode)
```powershell
npm run seed
# To overwrite existing seed data:
npm --workspace=server run seed -- --reset
```

### 5. Run Tests & Production Build
```powershell
npm test
npm run build
```

## Supported Voice Commands
- `आज रमेश की हाजिरी लगाओ` (triggers duplicate-worker disambiguation for Ramesh Kumar vs Ramesh Patil)
- `आज सुरेशची हजेरी लावा` (Marathi present)
- `Mark Amit absent today` (English absent)
- `Manoj ka half day lagao` (Hinglish half-day)
- `Ramesh ka 500 rupees advance add karo` (Advance)
- `आज रमेश की हाजिरी लगाओ और 500 रुपये एडवांस दर्ज करो` (Combined attendance + advance)
- `आज कितने मजदूर उपस्थित हैं?` (Read-only attendance summary)
- `Show Suresh's advance history` (Read-only worker summary)

## Browser, TTS, and Wispr Flow Notes
- **Speech Recognition:** Uses browser `SpeechRecognition` / `webkitSpeechRecognition` (recommended: Google Chrome or Microsoft Edge over HTTPS or `localhost`). Offline recognition and unsupported browsers fall back to the editable manual transcript input.
- **Text-to-Speech:** Uses browser `window.speechSynthesis` with `hi-IN`, `mr-IN`, and `en-IN` voices when available on the host OS; displays text confirmation regardless.
- **Wispr Flow:** Not embedded as an SDK; external desktop dictation (such as Wispr Flow) can be used to dictate directly into the editable transcript input field.

## Design Reference Mapping
All screens were built as reusable React components matching `design-reference/stitch_haajari_voice_ai_dashboard/`:
- `01_welcome_language_selection/code.html` -> `client/src/pages/WelcomePage.jsx`
- `02_home_dashboard/code.html` -> `client/src/pages/DashboardPage.jsx`
- `03_voice_ai_assistant/code.html` -> `client/src/pages/VoiceAssistantPage.jsx`
- `04_smart_confirmation/code.html` -> `client/src/pages/SmartConfirmationPage.jsx`
- `05_success_voice_response/code.html` -> `client/src/pages/SuccessPage.jsx`
- `06_worker_management/code.html` -> `client/src/pages/WorkersPage.jsx`
- `07_attendance_records/code.html` -> `client/src/pages/AttendancePage.jsx`
- `08_payments_advances/code.html` -> `client/src/pages/PaymentsPage.jsx`
- `09_mandatory_voice_interaction_states/code.html` -> `client/src/pages/VoiceStatesPage.jsx`
