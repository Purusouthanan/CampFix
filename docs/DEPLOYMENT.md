# CampusFix Deployment Guide (Docker Compose & Docker Hub)

This guide covers running **CampusFix** locally with Docker Compose, running database migrations and seed data inside the container, inspecting logs, safely preserving PostgreSQL data, and manually pulling published Docker Hub images.

> **No Automatic Deployment Policy**: GitHub Actions runs tests, validates Compose, builds images, and publishes `campfix-backend` and `campfix-frontend` to Docker Hub on merges/pushes to `main`. It does **not** SSH deploy, run Watchtower, auto-pull images, or auto-restart containers. Updated images are pulled **manually** when needed.

---

## Prerequisites

- **Docker Engine** with **Docker Compose v2+**
- Verify installation:
  ```bash
  docker --version
  docker compose version
  docker info
  ```
- Available host ports: `80` (frontend, configurable via `FRONTEND_PORT`) and `8000` (backend, configurable via `BACKEND_PORT`).

---

## 1. Local Docker Compose Setup

1. **Create your local `.env` file** from the root template:
   ```bash
   cp .env.example .env
   ```
   *(On Windows PowerShell: `Copy-Item .env.example .env`)*

2. **Edit `.env`** and set strong local values for:
   - `POSTGRES_PASSWORD`
   - `JWT_SECRET_KEY` (at least 32 random characters)
   - `SEED_ADMIN_PASSWORD`

   > **Important**: Never commit `.env` to Git. Keep `DATABASE_URL` pointing to hostname **`db`** inside Docker Compose (not `localhost`).

   *If port `80` is already in use on your machine*, set `FRONTEND_PORT=3000` in `.env`.

3. **Build and start all three containers** (`db`, `backend`, `frontend`):
   ```bash
   docker compose up -d --build
   ```

4. **Check service health and status**:
   ```bash
   docker compose ps
   ```
   Wait until `db`, `backend`, and `frontend` all report `(healthy)`.

5. **Run database migrations and seed initial data** inside the `backend` container:
   ```bash
   docker compose exec backend alembic upgrade head
   docker compose exec backend python -m scripts.seed
   ```
   The seed script is idempotent and populates default categories, campus locations, and the initial Administrator account (if `SEED_ADMIN_PASSWORD` is non-empty).

6. **Open the application**:
   - **Frontend (Nginx)**: `http://localhost` *(or `http://localhost:3000` if `FRONTEND_PORT=3000`)*
   - **Backend Health Check**: `http://localhost:8000/health` → `{"status":"ok"}`
   - **Swagger API Docs**: `http://localhost:8000/docs`

> **Frontend Live API Note**: `frontend/js/config.js` defaults to `USE_MOCK: true` and `API_BASE_URL: "http://localhost:8000/api/v1"`. To use the live backend through the Nginx reverse proxy (`/api/` → `http://backend:8000/api/`), set `USE_MOCK: false` and `API_BASE_URL: "/api/v1"` in `frontend/js/config.js` and rebuild the frontend image (`docker compose up -d --build frontend`).

---

## 2. Inspecting Logs, Restarting & Stopping Safely

- **View live logs**:
  ```bash
  docker compose logs -f
  docker compose logs -f backend
  ```
- **Restart services** (preserves all database data):
  ```bash
  docker compose restart
  ```
- **Stop containers safely** (preserves named volume `campusfix_pgdata`):
  ```bash
  docker compose down
  ```
- **Start back up later**:
  ```bash
  docker compose up -d
  ```

> **Warning — Data Persistence**: Never pass `-v` to `docker compose down` unless you intentionally want to **permanently delete** the `campusfix_pgdata` PostgreSQL volume and all stored complaints/users.

---

## 3. Manual Docker Hub Image Pulling

CI/CD publishes only the application images (PostgreSQL always uses the official `postgres:16-alpine` image directly):

- `<DOCKERHUB_USERNAME>/campfix-backend:latest` (and `:<git-sha>`)
- `<DOCKERHUB_USERNAME>/campfix-frontend:latest` (and `:<git-sha>`)

To manually pull the latest published images:
```bash
docker pull <DOCKERHUB_USERNAME>/campfix-backend:latest
docker pull <DOCKERHUB_USERNAME>/campfix-frontend:latest
```

To pull a specific immutable build by commit SHA:
```bash
docker pull <DOCKERHUB_USERNAME>/campfix-backend:<git-sha>
docker pull <DOCKERHUB_USERNAME>/campfix-frontend:<git-sha>
```

---

## 4. CI/CD & Required GitHub Secrets

Workflow file: `.github/workflows/ci-cd.yml`

| Event | What Runs |
| --- | --- |
| **Pull Request → `main`** | Installs backend deps, runs `alembic upgrade head` and `pytest` against `postgres:16-alpine`, validates `docker-compose.yml`, and builds both Docker images **without pushing**. |
| **Push / Merge → `main`** | Runs all CI checks above, then logs into Docker Hub and pushes `:latest` and `:<git-sha>` tags for `campfix-backend` and `campfix-frontend`. |

Required GitHub Repository Secrets (**Settings → Secrets and variables → Actions**):
- `DOCKERHUB_USERNAME` — Purusouthanan's Docker Hub username
- `DOCKERHUB_TOKEN` — Docker Hub Access Token with Read/Write scope *(never use an account password)*

---

## 5. Optional Local PostgreSQL GUI Access

`db` intentionally does **not** publish port `5432` in `docker-compose.yml` so PostgreSQL stays private inside the `campusfix-net` bridge network. If you temporarily need to connect a local DB GUI (such as DBeaver or pgAdmin), create an untracked `docker-compose.override.yml` locally:

```yaml
services:
  db:
    ports:
      - "127.0.0.1:5432:5432"
```

Then run `docker compose up -d db`. Remove the override file when finished debugging.

---

## 6. Troubleshooting

| Symptom | Cause / Fix |
| --- | --- |
| Port `80` already allocated | Set `FRONTEND_PORT=3000` in `.env` and restart with `docker compose up -d`. |
| `host not found in upstream "backend"` | Occurs only if running the frontend container standalone outside Compose. Start the full stack via `docker compose up -d`. |
| `backend` cannot connect to DB | Ensure `DATABASE_URL` uses hostname `db` (not `localhost`) and `db` is `(healthy)` in `docker compose ps`. |
| PostgreSQL ignores changed `POSTGRES_PASSWORD` | Official Postgres only reads `POSTGRES_PASSWORD` when initializing an empty volume. Reset only if wiping local test data is intended (`docker compose down -v`). |
| Browser `404` on `/api/v1/...` | Confirm `nginx.conf` proxies `location /api/` to `http://backend:8000/api/` and `frontend/js/config.js` uses `API_BASE_URL: "/api/v1"`. |
| CORS error when bypassing Nginx | Add the exact browser origin (e.g., `http://localhost:3000`) to `CORS_ORIGINS` in `.env`. |
| `unauthorized: incorrect username or password` in CI | Regenerate Docker Hub Access Token (Read/Write) and update `DOCKERHUB_TOKEN` in GitHub Secrets. |
| `422` error logging in as `admin@campusfix.local` | FastAPI's `email-validator` rejects reserved `.local` domains. Use a standard domain such as `admin@campusfix.edu` for `SEED_ADMIN_EMAIL`. |
