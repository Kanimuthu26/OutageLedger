# OutageLedger

OutageLedger is a DevOps incident management and root-cause analysis platform.
This repository is being built incrementally; Stage 1 provides the Express and
MongoDB foundation and a React/Vite/Tailwind status page.

## Requirements

- Node.js 18 or newer and npm
- A MongoDB Atlas connection string

## Configuration

Create `backend/.env` locally from `backend/.env.example` and set `MONGODB_URI`
to your Atlas connection string. Never commit `.env` or put server credentials
in frontend `VITE_*` variables.

## Run locally

Install dependencies:

```powershell
npm --prefix backend install
npm --prefix frontend install
```

Start the API in one terminal:

```powershell
npm --prefix backend run start
```

Start the frontend in another terminal:

```powershell
npm --prefix frontend run dev -- --host 127.0.0.1
```

Open the Vite URL printed in the frontend terminal. The status panel reads
`/api/v1/health` through the development proxy and reports whether MongoDB is
connected. The API returns HTTP 503 while the database is unavailable.

## Stage 1 checks

```powershell
npm --prefix backend test
npm --prefix frontend run build
Invoke-RestMethod -Uri http://127.0.0.1:5000/api/v1/health
```

Incident workflows, authentication, and post-mortem functionality are planned
for later implementation stages.