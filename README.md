# ⚡ TaskFlow — Distributed Background Job Processing Platform

![Node.js](https://img.shields.io/badge/Node.js-20-green?style=flat-square&logo=node.js)
![Next.js](https://img.shields.io/badge/Next.js-14-black?style=flat-square&logo=next.js)
![Redis](https://img.shields.io/badge/Redis-7-red?style=flat-square&logo=redis)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-blue?style=flat-square&logo=postgresql)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?style=flat-square&logo=docker)
![BullMQ](https://img.shields.io/badge/BullMQ-Queue-orange?style=flat-square)

A production-grade distributed background job processing platform. Schedule, monitor, and manage background jobs in real time — with automatic retries, a dead letter queue, and live WebSocket updates.

---

## 🖼️ Screenshots

> Dashboard Overview · Job Detail · Real-time Updates

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────┐
│                     Next.js Client                       │
│         Dashboard · Jobs · Real-time WebSocket UI        │
└────────────────────────┬────────────────────────────────┘
                         │ HTTP + WebSocket
┌────────────────────────▼────────────────────────────────┐
│                   Express API Server                     │
│         Auth · Jobs · Metrics · Socket.io               │
└──────┬─────────────────┬──────────────────┬────────────┘
       │                 │                  │
┌──────▼──────┐  ┌───────▼──────┐  ┌───────▼──────┐
│ PostgreSQL  │  │    Redis     │  │    BullMQ    │
│  (Source    │  │  (Sessions + │  │   (3 Queues) │
│  of Truth)  │  │   Cache)     │  │              │
└─────────────┘  └─────────────┘  └──────┬───────┘
                                          │
                          ┌───────────────┼───────────────┐
                          │               │               │
                   ┌──────▼─────┐ ┌──────▼─────┐ ┌──────▼─────┐
                   │   Email    │ │   Image    │ │   Report   │
                   │   Worker   │ │   Worker   │ │   Worker   │
                   └────────────┘ └────────────┘ └────────────┘
```

---

## ✨ Features

- **3 Job Types** — Email (SMTP), Image processing (Sharp), Report generation (CSV/PDF)
- **Real-time Dashboard** — Live job status updates via WebSocket
- **Auto Retry** — Exponential backoff with configurable max attempts
- **Dead Letter Queue** — Failed jobs moved to DLQ for audit and manual retry
- **JWT Authentication** — Secure routes with role-based access control
- **Rate Limiting** — Per-route limiters to prevent abuse
- **Docker Ready** — Full stack containerized with Docker Compose
- **Prometheus Metrics** — `/api/metrics/prometheus` endpoint for monitoring

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 14, Tailwind CSS, Socket.io Client, SWR, Recharts |
| Backend | Node.js, Express, Socket.io |
| Queue | BullMQ, Redis |
| Database | PostgreSQL |
| Workers | Nodemailer, Sharp, PDFKit, CSV-Writer |
| Auth | JWT, bcryptjs |
| DevOps | Docker, Docker Compose |

---

## 🚀 Quick Start

### With Docker (Recommended)

```bash
# Clone the repo
git clone https://github.com/rishi712004/taskflow.git
cd taskflow

# Create environment file
cp apps/server/.env.example apps/server/.env

# Start all services
cd docker
docker compose --profile dev up -d
```

Open:
- 🎨 App → http://localhost:3000
- 🖥️ API → http://localhost:5000/health
- 🔴 Redis Commander → http://localhost:8081
- 🐘 pgAdmin → http://localhost:8080

---

### Local Development

**Prerequisites:** Node.js 20+, PostgreSQL, Redis

```bash
# 1. Clone
git clone https://github.com/rishi712004/taskflow.git
cd taskflow

# 2. Install server dependencies
cd apps/server
npm install

# 3. Create .env
cp .env.example .env
# Edit .env with your PostgreSQL and Redis credentials

# 4. Start server
npm run dev

# 5. Install client dependencies (new terminal)
cd apps/client
npm install
npm run dev
```

Open http://localhost:3000

---

## 📁 Project Structure

```
taskflow/
├── apps/
│   ├── server/                 # Express API
│   │   └── src/
│   │       ├── config/         # DB, Redis, env
│   │       ├── controllers/    # Auth, Jobs
│   │       ├── middlewares/    # Auth, Rate limit
│   │       ├── models/         # User, Job
│   │       ├── queues/         # BullMQ + Workers
│   │       │   └── workers/    # Email, Image, Report
│   │       ├── routes/         # Auth, Jobs, Metrics
│   │       └── sockets/        # WebSocket events
│   └── client/                 # Next.js App
│       ├── app/                # App Router pages
│       │   ├── (auth)/         # Login, Signup
│       │   └── dashboard/      # Overview, Jobs, Detail
│       ├── components/         # UI Components
│       ├── hooks/              # useJobs, useSocket
│       └── lib/                # API client, utils
├── docker/                     # Docker configuration
│   ├── docker-compose.yml
│   ├── Dockerfile.server
│   └── Dockerfile.client
└── docs/                       # Architecture, API docs
```

---

## 🔌 API Reference

### Auth
```
POST /api/auth/signup    — Create account
POST /api/auth/login     — Login
GET  /api/auth/me        — Get current user
POST /api/auth/logout    — Logout
```

### Jobs
```
POST   /api/jobs         — Create job
GET    /api/jobs         — List jobs (filter by status/type)
GET    /api/jobs/stats   — Job statistics
GET    /api/jobs/:id     — Get job detail
POST   /api/jobs/:id/retry — Retry failed job
DELETE /api/jobs/:id     — Delete job
```

### Metrics
```
GET /api/metrics/me        — Personal stats + queue depths
GET /api/metrics/system    — System overview (admin)
GET /api/metrics/prometheus — Prometheus format metrics
```

---

## 📦 Job Payload Examples

### Email Job
```json
{
  "name": "Welcome Email",
  "type": "email",
  "payload": {
    "to": "user@example.com",
    "template": "welcome",
    "data": { "name": "John" }
  }
}
```

### Image Job
```json
{
  "name": "Resize Avatar",
  "type": "image",
  "payload": {
    "inputPath": "uploads/avatar.jpg",
    "operation": "resize",
    "width": 200,
    "height": 200
  }
}
```

### Report Job
```json
{
  "name": "Monthly Report",
  "type": "report",
  "payload": {
    "report_type": "job_summary",
    "format": "pdf"
  }
}
```

---

## 🔄 Job Lifecycle

```
CREATED → WAITING → ACTIVE → COMPLETED
                          ↘
                           FAILED → (retry) → ACTIVE
                                  → (max attempts) → DEAD LETTER QUEUE
```

---

## 🐳 Docker Services

| Service | Port | Description |
|---|---|---|
| client | 3000 | Next.js frontend |
| server | 5000 | Express API |
| postgres | 5432 | PostgreSQL database |
| redis | 6379 | Redis cache + queue |
| redis_commander | 8081 | Redis GUI (dev) |
| pgadmin | 8080 | PostgreSQL GUI (dev) |

---

## 🌱 Environment Variables

```bash
# Database
DB_USER=taskflow
DB_PASSWORD=
DB_NAME=taskflow
DB_HOST=localhost
DB_PORT=5432

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=

# App
PORT=5000
NODE_ENV=development
JWT_SECRET=your_secret_key

# Email (optional)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=
SMTP_PASS=
```

---

## 👨‍💻 Author

**Rishkesh Kumar**
- GitHub: [@rishi712004](https://github.com/rishi712004)

---

## 📄 License

MIT License — feel free to use this project for your own portfolio!