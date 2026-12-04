# ResumeLego

Build tailored resumes without coding. Store your skills, skill groups, projects, experience, and education **once** in libraries, then assemble role-specific resumes by selecting which blocks to include.

## Tech Stack
- **Frontend:** React, Vite, React Router, Tailwind CSS, Zustand, TanStack Query, Axios, react-hot-toast
- **Backend:** Node.js, Express (ES Modules), MongoDB + Mongoose, JWT (httpOnly cookie), bcryptjs, Zod

## Setup

### 1. Backend (`server/`)
```bash
cd server
npm install
cp .env.example .env
# Edit .env and set MONGO_URI, JWT_SECRET, CLIENT_URL
npm run dev
```

### 2. Frontend (`client/`)
```bash
cd client
npm install
cp .env.example .env
npm run dev
```

Open `http://localhost:5173` in your browser.
