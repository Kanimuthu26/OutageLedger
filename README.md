# OutageLedger

**A MERN-based DevOps Incident Management and Root-Cause Analysis Platform**

OutageLedger helps engineering teams record production incidents, track their lifecycle, document root causes, and monitor corrective actions through a centralized dashboard.

## Features

- **Incident Management:** Create, view, and edit incidents with title, affected service, severity, description, and start time.
- **Incident Lifecycle:** Track incidents through Investigating → Identified → Monitoring → Resolved.
- **RCA Enforcement:** Require a root-cause summary and root cause before an incident can be resolved.
- **Corrective Actions:** Assign action items to owners and track completion through persistent checkboxes.
- **Automatic MTTR:** Calculate Mean Time to Resolution when an incident is resolved.
- **Engineering Metrics:** Display active incidents, average MTTR, and critical SEV-1 incidents.
- **Search and Filters:** Find incidents using text search, status, and severity filters.
- **Validation and Error Handling:** Validate requests and return meaningful API errors.


## Demo

Watch the complete OutageLedger demonstration:

[**Watch OutageLedger Demo Video**](https://drive.google.com/file/d/11XQkfrq5qWBc_NbPbun1_H82qDy_ObsI/view?usp=drive_link)

## Screenshots

### Dashboard
![OutageLedger Dashboard](screenshots/dashboard.png)

### Incident Details and Root Cause Analysis
![Incident Details and RCA](screenshots/incident-rca.png)

### Resolved Incident and MTTR
![Resolved Incident](screenshots/resolved-mttr.png)


## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React, Vite, Tailwind CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas |
| ODM | Mongoose |
| Testing | Node.js test runner and Supertest |

## Architecture

```text
React Dashboard
      |
      | HTTP / REST API
      v
Express.js Application
      |
      +-- Routes and Controllers
      +-- Request Validation
      +-- Incident Services
      +-- Error Handling
      |
      v
Mongoose
      |
      v
MongoDB Atlas
```

The frontend communicates with the backend through REST endpoints. Business rules, lifecycle transitions, RCA validation, and MTTR calculations are enforced on the server.

## Incident Lifecycle and MTTR

The supported lifecycle is:

`Investigating → Identified → Monitoring → Resolved`

An incident cannot be resolved until its RCA summary and root cause are provided.

MTTR is calculated by the backend using:

`Math.max(1, Math.round((resolvedAt - startedAt) / 60000))`

The resolution timestamp and MTTR are server-controlled fields.

## API Endpoints

Base URL: `http://localhost:5000/api/v1`

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/health` | Check API and database health |
| POST | `/incidents` | Create an incident |
| GET | `/incidents` | List incidents with filters |
| GET | `/incidents/:id` | Retrieve incident details |
| PUT | `/incidents/:id` | Update incident and RCA details |
| PATCH | `/incidents/:id/status` | Change incident status |
| GET | `/incidents/metrics` | Retrieve engineering metrics |

Supported list filters include status, severity, and text search across incident titles and descriptions.

## Getting Started

### Prerequisites

- Node.js 24 (recommended)
- npm
- MongoDB Atlas account or a compatible MongoDB deployment

### 1. Clone the repository

```bash
git clone https://github.com/Kanimuthu26/OutageLedger.git
cd OutageLedger
```

### 2. Install dependencies

```bash
npm --prefix backend install
npm --prefix frontend install
```

### 3. Configure environment variables

Create `backend/.env` using `backend/.env.example`.

Set your MongoDB connection string:

```env
MONGODB_URI=your_mongodb_connection_string
PORT=5000
```

Use your own database credentials. Never commit `.env` or expose database credentials in frontend variables.

### 4. Start the backend

```bash
npm --prefix backend run start
```

The API runs on `http://localhost:5000`.

### 5. Start the frontend

Open another terminal:

```bash
npm --prefix frontend run dev
```

Open the Vite URL printed in the terminal, usually `http://localhost:5173`.

## Testing

Run backend automated tests:

```bash
npm --prefix backend test
```

Build the frontend:

```bash
npm --prefix frontend run build
```

The backend test suite covers health checks, incident validation, lifecycle rules, RCA enforcement, resolution timestamps, MTTR, and API behavior.

The application was also manually tested against MongoDB Atlas and through browser workflows, including incident creation, filtering, lifecycle transitions, RCA validation, corrective-action persistence, and editing resolved incidents.

## CodeZero-Assisted Development

The CodeZero VS Code extension was used as a development assistant for bounded implementation tasks.

| Activity | CodeZero contribution | Independent verification |
|---|---|---|
| MERN foundation | Assisted with backend and frontend scaffolding and MongoDB connectivity configuration. | Verified database health and backend tests. |
| Dependency security | Assisted with the Mongoose upgrade. | Checked dependency resolution and ran the security audit. |
| Incident backend | Assisted with the incident model, validation, services, routes, and tests. | Ran backend tests and exercised API workflows against MongoDB Atlas. |
| Frontend integration | Assisted with dashboard, incident views, API integration, and lifecycle controls. | Ran the production build and manually tested browser workflows. |
| Resolved incident safeguards | Assisted with read-only resolution-controlled fields and update behavior. | Verified that editing a resolved incident did not change its resolution timestamp or MTTR. |

Implementation decisions, test results, and application behavior were reviewed independently rather than relying only on generated code.

## Known Limitations

- Authentication and role-based access control are not implemented.
- The application is currently designed for local development; a hosted deployment is not included.
- Production monitoring, notifications, and integrations with external incident-management systems are outside the current scope.

## Future Improvements

- User authentication and team-based permissions.
- Incident timelines and audit history.
- Notification integrations.
- Advanced reliability and incident trend analytics.

## Author

**Kanimuthu AR M**

GitHub: https://github.com/Kanimuthu26
