# CampusFix Deployment Guide (Two-Container Docker Compose & Host PostgreSQL)

This guide covers running **CampusFix** using **only two Docker application containers** (`frontend` and `backend`) connected to **PostgreSQL installed locally on your Windows host** (matching the Expense Tracker Docker architecture).

> **Architecture Policy**:
> - Only **two** Docker images are built and published:
>   - `DOCKERHUB_USERNAME/campfix-frontend`
>   - `DOCKERHUB_USERNAME/campfix-backend`
> - **No PostgreSQL Docker container, image, `db` service, or Docker volume is used.**
> - **No Automatic Deployment**: GitHub Actions stops after pushing images to Docker Hub. No SSH deployment, Watchtower, auto-pulling, or remote deployment.

---

## Prerequisites

1. **PostgreSQL installed and running locally on Windows** (port `5432`) with database `campusfix` created.
2. **Docker Desktop** with **Docker Compose v2+** running:
   ```bash
   docker --version
   docker compose version
   docker info
   ```
3. Available host ports: `80` (frontend, configurable via `FRONTEND_PORT`) and `8000` (backend, configurable via `BACKEND_PORT`).

---

## 1. Configure Windows Host PostgreSQL for Docker

Because the FastAPI backend runs **inside Docker**, it **cannot** reach Windows PostgreSQL via `localhost` or `127.0.0.1`. It must connect via **`host.docker.internal:5432`**.

1. **Ensure PostgreSQL listens on Docker connections** (`postgresql.conf`):
   - Set `listen_addresses = '*'` (or include the Docker virtual adapter address).
2. **Allow password auth from Docker Desktop subnet** (`pg_hba.conf`):
   - Add an entry allowing the Docker subnet (e.g., `host all all 172.16.0.0/12 md5` or `scram-sha-256`, matching your Postgres version).
3. **Restart the Windows PostgreSQL service** after editing those files.
4. **Windows Firewall**: If connection times out, add an Inbound Rule allowing TCP port `5432` from Docker Desktop's virtual network.

---

## 2. Configure Root `.env`

1. Create `.env` from `.env.example` at the repository root:
   ```powershell
   Copy-Item .env.example .env
   ```
2. Set your local values (never commit `.env` to Git):
   ```env
   DOCKERHUB_USERNAME=your_dockerhub_username
   DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@host.docker.internal:5432/campusfix
   JWT_SECRET_KEY=YOUR_LONG_RANDOM_SECRET_AT_LEAST_32_CHARS
   JWT_ALGORITHM=HS256
   ACCESS_TOKEN_EXPIRE_MINUTES=60
   CORS_ORIGINS=http://localhost,http://localhost:3000,http://127.0.0.1:5500
   SEED_ADMIN_EMAIL=admin@campusfix.edu
   SEED_ADMIN_PASSWORD=YOUR_ADMIN_PASSWORD
   SEED_ADMIN_NAME=Campus Administrator
   FRONTEND_PORT=80
   BACKEND_PORT=8000
   ```
   > Use `host.docker.internal`, **never** `localhost` or `127.0.0.1`, inside the backend container.

---

## 3. Pull & Run the Two Published Images

The root `docker-compose.yml` references the published Docker Hub images (`campfix-frontend`, `campfix-backend`) and defines **exactly two services** (`frontend`, `backend`).

```bash
docker compose pull
docker compose up -d
```

Check status, health, and logs:
```bash
docker compose ps
docker compose logs -f backend
docker compose logs -f frontend
```

Run migrations & idempotent seeding (against your Windows host PostgreSQL) when setting up a fresh DB:
```bash
docker compose exec backend alembic upgrade head
docker compose exec backend python -m scripts.seed
```

Open the application:
- **Frontend (Nginx)**: `http://localhost` *(or `http://localhost:3000` if `FRONTEND_PORT=3000`)*
- **Backend Health Check**: `http://localhost:8000/health`
- **Swagger API Docs**: `http://localhost:8000/docs`

To stop containers safely (your Windows host PostgreSQL data is unaffected):
```bash
docker compose down
```

---

## 4. GitHub Actions CI/CD (No PostgreSQL Service Container)

Workflow file: `.github/workflows/ci-cd.yml`

| Event | What Runs |
| --- | --- |
| **Pull Request → `main`** | Runs backend `pytest` suite against **SQLite** (no Postgres container in CI), validates Compose, builds `campfix-backend` and `campfix-frontend` **without pushing**. |
| **Push / Merge → `main`** | Runs all checks above, authenticates using `DOCKERHUB_USERNAME` / `DOCKERHUB_TOKEN`, and pushes `:latest` and `:<git-sha>` tags for both images. **Stops after publishing.** |

**Test Coverage Split**:
- **Runs in CI (SQLite via `backend/tests/conftest.py`)**: Auth, JWT, RBAC, complaint CRUD/filtering, assignment/reassignment logic, status transitions, and dashboard stats.
- **Requires Local Windows PostgreSQL**: `alembic upgrade head`, PostgreSQL `CHECK` constraints, and PostgreSQL partial unique index verification (`uq_active_assignment_per_complaint`).

---

## 5. Troubleshooting

| Symptom | Cause / Fix |
| --- | --- |
| `connection refused` to `host.docker.internal:5432` | Confirm Windows PostgreSQL service is running, `listen_addresses = '*'`, `pg_hba.conf` allows Docker Desktop subnet, and Windows Firewall allows TCP `5432`. |
| Backend tries to reach `localhost:5432` | Update `DATABASE_URL` in root `.env` to use `host.docker.internal:5432`. |
| Port `80` already allocated | Set `FRONTEND_PORT=3000` in `.env` and run `docker compose up -d`. |
| `unauthorized` in GitHub Actions push | Regenerate Docker Hub Access Token (Read/Write) and update `DOCKERHUB_TOKEN` secret. |
| `422` logging in as `.local` email | Use a standard domain like `admin@campusfix.edu` for `SEED_ADMIN_EMAIL`. |
