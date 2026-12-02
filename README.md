# Fabtech Engineering LLC — LMP Portal
## Logistics Management Platform

Built with React + Node.js + PostgreSQL.

---

## Prerequisites

Install these on your machine before running the project:

1. **Node.js v18+** — https://nodejs.org
2. **PostgreSQL v14+** — https://www.postgresql.org/download/

---

## Project Structure

```
lmp-app/
├── client/          React frontend (Vite)
├── server/          Node.js + Express backend
├── package.json     Root scripts
└── README.md
```

---

## Step 1 — Install dependencies

Open a terminal in the `lmp-app` folder and run:

```bash
npm run install:all
```

This installs packages for root, client, and server.

---

## Step 2 — Create the PostgreSQL database

Open pgAdmin or psql and run:

```sql
CREATE DATABASE lmp_db;
CREATE USER lmp_user WITH PASSWORD 'lmp_pass123';
GRANT ALL PRIVILEGES ON DATABASE lmp_db TO lmp_user;
```

---

## Step 3 — Configure the server environment

Edit `server/.env` with your database details:

```
PORT=5000
CLIENT_URL=http://localhost:5173
JWT_SECRET=change_this_to_something_random
JWT_EXPIRES_IN=7d

DB_HOST=localhost
DB_PORT=5432
DB_NAME=lmp_db
DB_USER=lmp_user
DB_PASSWORD=lmp_pass123
```

---

## Step 4 — Seed the database

This creates the tables and default users:

```bash
cd server
node seed.js
cd ..
```

---

## Step 5 — Run the app

```bash
npm run dev
```

This starts both the backend (port 5000) and frontend (port 5173) together.

Open your browser at: **http://localhost:5173**

---

## Login credentials

| Name     | Email                   | Password  | Role              |
|----------|-------------------------|-----------|-------------------|
| Jyothish | jyothish@fabtech.ae     | admin123  | Admin             |
| Jeffrey  | jeffrey@fabtech.ae      | pass123   | Customs Officer   |
| Glorian  | glorian@fabtech.ae      | pass123   | Logistics Officer |
| Stephan  | stephan@fabtech.ae      | pass123   | Finance           |

---

## Available scripts

| Command              | Description                          |
|----------------------|--------------------------------------|
| `npm run install:all`| Install all dependencies             |
| `npm run dev`        | Run frontend + backend together      |
| `npm run client`     | Run frontend only (port 5173)        |
| `npm run server`     | Run backend only (port 5000)         |
| `npm run build`      | Build React frontend for production  |

---

## SAP B1 Integration (future)

The Upload module replaces SAP integration for now. When ready:
- Add a `/api/sap/sync` route in `server/routes/`
- Call SAP B1 Service Layer OData API
- Reuse the detection logic already in `server/routes/upload.js`

---

## Tech stack

| Layer    | Technology                        |
|----------|-----------------------------------|
| Frontend | React 18, React Router, Recharts  |
| Backend  | Node.js, Express                  |
| Database | PostgreSQL                        |
| Auth     | JWT + bcrypt                      |
| Build    | Vite                              |

## Prototype on GitHub Pages
`docs/index.html` is the standalone demo published by the workflow in `.github/workflows/pages.yml`.
