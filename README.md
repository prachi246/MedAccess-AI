# MedAccess

**Making Medicine Packaging More Accessible.**

MedAccess is an AI-powered web application that analyzes photographs of medicine
packaging and evaluates how physically accessible the packaging appears to be —
particularly for elderly people, people with disabilities, and people with
limited hand mobility.

It uses Google Gemini Vision for image understanding, a custom Python scoring
module for independent score calculation, Firebase for authentication and
database (Cloud Firestore), and ReportLab for PDF report generation. Uploaded
medicine images are stored locally on the backend (not in Firebase Storage).

This is an MCA-level academic project.

---

## Table of Contents

1. [Features](#features)
2. [Technology Stack](#technology-stack)
3. [Project Structure](#project-structure)
4. [Prerequisites](#prerequisites)
5. [Setup Instructions (Windows)](#setup-instructions-windows)
6. [Firebase Setup](#firebase-setup)
7. [Gemini API Key Setup](#gemini-api-key-setup)
8. [Running the Application](#running-the-application)
9. [Running Tests](#running-tests)
10. [Firebase Security Rules](#firebase-security-rules)

---

## Features

MedAccess analyzes exactly six accessibility features:

1. **Easy-Open Cap Detection** — identifies caps/closures and assesses grip design.
2. **Grip Detection** — analyzes gripping surfaces, indentations, and contours.
3. **Opening Tab Detection** — identifies tabs on strips and blister packs.
4. **Packaging Shape Analysis** — assesses overall shape, edges, and stability.
5. **One-Handed Use Assessment** — estimates one-handed handling suitability.
6. **Physical Accessibility Score** — a weighted overall score (0–100) calculated
   independently in Python from individual feature scores.

### Scoring Weights

| Feature | Weight |
|---|---:|
| Easy-Open Cap Detection | 25% |
| Grip Detection | 20% |
| Opening Tab Detection | 20% |
| Packaging Shape Analysis | 20% |
| One-Handed Use Assessment | 15% |

Non-applicable and insufficient-evidence features are excluded from the
calculation, and the weights are re-normalized over the remaining assessable
features.

---

## Technology Stack

**Frontend:** React.js, TypeScript, Vite, Tailwind CSS
**Backend:** Python, FastAPI
**AI / Image Processing:** Google Gemini Vision API (`google-genai` SDK), OpenCV, Pillow
**Auth / Database:** Firebase Authentication, Cloud Firestore, Firebase Admin SDK
**Image Storage:** Local backend filesystem (`backend/uploads/`)
**PDF:** ReportLab
**ASGI Server:** Uvicorn

No Supabase, Lucide React, Recharts, or Pydantic is used. Firebase Storage is not
used.

---

## Project Structure

```
MedAccess/
├── src/                      # Frontend (React + TypeScript + Vite)
│   ├── components/           # Reusable UI components
│   ├── pages/                # Page-level views
│   ├── services/             # Firebase & API clients
│   ├── hooks/                # Custom React hooks (auth)
│   ├── types/                # Shared TypeScript types
│   ├── utils/                # Validation & helper utilities
│   ├── App.tsx               # Root component with routing
│   └── main.tsx              # Entry point
├── backend/                  # Backend (Python + FastAPI)
│   ├── app/
│   │   ├── core/             # Configuration
│   │   ├── routes/           # API route handlers
│   │   ├── services/         # Gemini, Firebase, scoring, image, PDF
│   │   └── main.py           # FastAPI entry point
│   ├── tests/                # Automated tests (pytest)
│   ├── uploads/              # Locally stored medicine images (git-ignored)
│   ├── requirements.txt
│   └── .env.example
├── index.html
├── package.json
├── .env.example              # Frontend env template
└── README.md
```

---

## Prerequisites

Install the following on your Windows computer:

1. **Node.js** (v18 or later) — https://nodejs.org/
   - Download the LTS installer and run it.
   - Verify: open Command Prompt and run `node --version`

2. **Python** (v3.11 or v3.12 recommended; v3.13 also supported) — https://www.python.org/downloads/
   - During installation, check the box **"Add Python to PATH"**.
   - Verify: open Command Prompt and run `python --version`

3. **Visual Studio Code** — https://code.visualstudio.com/
   - Install the Python extension and the ES7+ React/Redux snippets extension
     (optional but recommended).

---

## Setup Instructions (Windows)

### Step 1: Extract the ZIP

1. Download the MedAccess ZIP file.
2. Right-click the ZIP and select **Extract All**.
3. Choose a location (e.g., `C:\Projects\MedAccess`).
4. Open the extracted folder in VS Code: File → Open Folder → select `MedAccess`.

### Step 2: Install Frontend Dependencies

Open a terminal in VS Code (Terminal → New Terminal) and run:

```cmd
npm install
```

### Step 3: Create a Python Virtual Environment

In the VS Code terminal:

```cmd
python -m venv backend\venv
backend\venv\Scripts\activate
```

You should see `(venv)` at the start of your terminal prompt.

### Step 4: Install Backend Dependencies

With the virtual environment activated:

```cmd
cd backend
pip install -r requirements.txt
cd ..
```

### Step 5: Configure Environment Variables

You need to create two `.env` files:

**Frontend** (in the project root, next to `package.json`):

1. Copy `.env.example` to `.env`:
   ```cmd
   copy .env.example .env
   ```
2. Open `.env` and fill in your Firebase web app credentials (see
   [Firebase Setup](#firebase-setup) below).

**Backend** (in the `backend` folder):

1. Copy `.env.example` to `.env`:
   ```cmd
   cd backend
   copy .env.example .env
   cd ..
   ```
2. Open `backend\.env` and fill in:
   - `GEMINI_API_KEY` (see [Gemini API Key Setup](#gemini-api-key-setup))
   - `FIREBASE_SERVICE_ACCOUNT_PATH` (path to your service account JSON)
   - (Optional) `GEMINI_MODEL` to override the default vision model

---

## Firebase Setup

1. Go to https://console.firebase.google.com/ and create a new project
   (or use an existing one).

2. **Enable Authentication:**
   - In the Firebase Console, go to **Build → Authentication → Get started**.
   - Go to the **Sign-in method** tab.
   - Enable **Email/Password** (leave Email link unchecked).

3. **Enable Firestore:**
   - Go to **Build → Firestore Database → Create database**.
   - Start in **production mode** (security rules are provided below).
   - Choose a location close to you.

4. **Get the Frontend (Web App) Config:**
   - Go to **Project Settings** (gear icon) → **General** → **Your apps**.
   - Click the **Web icon (`</>`)** to add a web app if not already added.
   - Copy the config values (apiKey, authDomain, projectId, messagingSenderId,
     appId) into your frontend `.env` file.

5. **Get the Backend (Admin SDK) Service Account:**
   - In **Project Settings → Service Accounts**.
   - Click **Generate new private key** and save the JSON file.
   - Place the file in the `backend` folder, e.g.:
     `backend/firebase-service-account.json`
   - In `backend/.env`, set:
     ```
     FIREBASE_SERVICE_ACCOUNT_PATH=./firebase-service-account.json
     ```

6. **Apply Security Rules:**
   - See [Firebase Security Rules](#firebase-security-rules) below.

> **Firebase Storage is not used.** Uploaded images are stored locally in
> `backend/uploads/` and served only through the authenticated backend API.

---

## Gemini API Key Setup

1. Go to https://aistudio.google.com/app/apikey
2. Sign in with a Google account.
3. Click **Create API key**.
4. Copy the key.
5. In `backend/.env`, set:
   ```
   GEMINI_API_KEY=your_api_key_here
   ```
6. (Optional) To use a different model, set:
   ```
   GEMINI_MODEL=gemini-3.8-flash
   ```
   Verified available model codes include `gemini-3.8-flash` (default),
   `gemini-3.6-flash`, `gemini-3.5-flash-lite`, `gemini-3.1-flash-lite`, and
   `gemini-4-hydrogen`. The retired `gemini-1.5-*` and `gemini-2.5-*` models are
   no longer usable.

---

## Running the Application

You need **two terminals** running simultaneously.

### Terminal 1: Start the Backend

```cmd
cd backend
venv\Scripts\activate
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

The backend API will be available at `http://localhost:8000`.
You can test it at `http://localhost:8000/api/health`.

### Terminal 2: Start the Frontend

```cmd
npm run dev
```

The frontend will be available at `http://localhost:5173`.

### Open the Application

Open your browser and go to **http://localhost:5173**.

---

## Running Tests

The backend includes automated tests for the scoring module, image validation,
and PDF generation. These run without live Gemini or Firebase connections.

In a terminal with the virtual environment activated:

```cmd
cd backend
venv\Scripts\activate
pytest -v
```

---

## Firebase Security Rules

Example rules are provided in `backend/firebase-security-rules.txt`.

### Firestore Rules

Apply these in the Firebase Console under **Firestore Database → Rules**:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId} {
      allow read: if request.auth != null && request.auth.uid == userId;
      allow write: if request.auth != null && request.auth.uid == userId;
    }
    match /analyses/{userId}/{document=**} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
    match /{document=**} {
      allow read, write: if false;
    }
  }
}
```

### Storage

No Firebase Storage rules are required &mdash; Firebase Storage is not used.
Uploaded medicine images are stored locally in `backend/uploads/` and are only
reachable through the authenticated backend endpoint
`GET /api/analyses/{id}/image`, which verifies the Firebase ID token and record
ownership before returning the image bytes.

---

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/health` | Health check (no auth) |
| POST | `/api/analyze` | Upload image and run analysis (auth required) |
| GET | `/api/analyses` | List all analyses for the user (auth required) |
| GET | `/api/analyses/{id}` | Get a single analysis (auth required) |
| DELETE | `/api/analyses/{id}` | Delete an analysis and its image (auth required) |
| GET | `/api/analyses/{id}/image` | Fetch the stored image bytes (auth required) |
| GET | `/api/analyses/{id}/pdf` | Download PDF report (auth required) |
| PUT | `/api/profile` | Update user profile name (auth required) |

All protected endpoints require an `Authorization: Bearer <Firebase ID token>`
header. The backend verifies the token using the Firebase Admin SDK and uses the
verified UID for all data access — it never trusts a client-supplied user ID.

---

## Notes

- The application does **not** depend on Bolt hosting or a Bolt-specific runtime.
- No fake API keys or credentials are included. You must provide your own
  Firebase and Gemini credentials.
- The scoring logic is kept independent of the Gemini API and is fully tested.
- If the Gemini API key is missing, the backend returns a configuration error
  rather than fake results.
- The uploaded image is sent to Gemini Vision for real analysis — no hardcoded
  or demo results are used.
- Uploaded images are stored on the backend filesystem (`backend/uploads/`),
  not in Firebase Storage, and are served only through the authenticated API.
