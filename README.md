# ResumeLego

> **Build tailored resumes like building blocks.**  
> Store your experience, projects, skills, and education **once** in reusable libraries—then snap together role-specific resumes in seconds and export to PDF.

---

## Why ResumeLego?

Tailoring a resume for every job application shouldn't mean maintaining dozens of duplicate documents. **ResumeLego** separates your **content** from your **resumes**:

1. **Maintain a single source of truth** in your personal content libraries.
2. **Assemble targeted resumes** by toggling which blocks to include and arranging their order.
3. **Export clean, print-ready PDFs** powered by Puppeteer.

---

## Key Features

- **Modular Content Libraries**
  - Personal Details, Summary, Skills, Skill Groups, Projects, Experience, and Education.
- **Interactive Resume Editor**
  - Drag-and-drop section and item reordering, per-resume block customization without duplicating underlying data, live zoomable preview, and typography, layout, and color controls.
- **One-Click PDF Export**
  - Server-side PDF generation using Puppeteer for consistent formatting.
- **Trash & Recovery**
  - Soft-delete items safely and restore or permanently remove them anytime.
- **Secure Authentication**
  - User accounts with `bcryptjs` password hashing, JWTs stored in `httpOnly` cookies, and optional Google Sign-In / Sign-Up (`@react-oauth/google` + `google-auth-library`).

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, Vite, React Router, Tailwind CSS v4, Zustand, TanStack Query, Axios, `@dnd-kit`, `@fontsource`, Lucide React, React Hot Toast |
| **Backend** | Node.js, Express (ES Modules), MongoDB, Mongoose, JWT (`httpOnly` cookies), bcryptjs, Zod, Puppeteer |

---

## Project Structure

```text
ResumeLego/
├── client/                 # React + Vite frontend
│   └── src/
│       ├── features/       # Feature modules (auth, education, experience, projects, resumes, skills)
│       └── pages/          # Application pages & routes
└── server/                 # Express + MongoDB backend
    └── src/
        ├── config/         # Database & environment configuration
        ├── controllers/    # Route handlers
        ├── middleware/     # Auth & error handling middleware
        ├── models/         # Mongoose schemas
        ├── routes/         # API route definitions
        ├── services/       # Business logic & PDF generation
        ├── utils/          # Shared helpers
        └── validators/     # Zod request validation schemas
```

---

## Getting Started

### Prerequisites

- **Node.js** (v18+ recommended)
- **MongoDB** (local instance or MongoDB Atlas connection string)

### 1. Backend Setup (`server/`)

```bash
cd server
npm install
cp .env.example .env
```

Update `server/.env` with your configuration:
- `MONGO_URI` — Your MongoDB connection string
- `JWT_SECRET` — A strong secret key for signing JWTs
- `CLIENT_URL` — Frontend URL (e.g. `http://localhost:5173`)
- `GOOGLE_CLIENT_ID` — *(Optional)* Google OAuth 2.0 Client ID for Google Sign-In/Sign-Up

Start the backend development server:
```bash
npm run dev
```

### 2. Frontend Setup (`client/`)

```bash
cd client
npm install
cp .env.example .env
npm run dev
```

Update `client/.env` if needed (defaults to `VITE_API_URL=http://localhost:5000/api`, plus optional `VITE_GOOGLE_CLIENT_ID` for Google Sign-In/Sign-Up), then open **[http://localhost:5173](http://localhost:5173)** in your browser.
