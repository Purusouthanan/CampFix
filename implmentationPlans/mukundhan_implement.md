# Member 3 Implementation Plan – Mukundhan

| Field | Value |
| --- | --- |
| **Team Member** | **Mukundhan** |
| **Role** | DevOps & Containerization Engineer |
| **Branch** | `feature/docker-cicd` |
| **Owned Paths** | `backend/Dockerfile`, `backend/.dockerignore`, `frontend/Dockerfile`, `frontend/nginx.conf`, `frontend/.dockerignore`, `docker-compose.yml`, `.github/workflows/**`, deployment docs |
| **Do NOT Modify Directly** | `backend/app/**`, `backend/alembic/**`, `frontend/index.html`, `frontend/css/**`, `frontend/js/**` |
| **Source of Truth** | [PRD.md](../docs/PRD.md) · [SYSTEM_ARCHITECTURE.md](../docs/SYSTEM_ARCHITECTURE.md) · [TEAM_INTEGRATION_PLAN.md](./TEAM_INTEGRATION_PLAN.md) |

> **Credentials Rule**: Docker Hub images publish to **Purusouthanan's** Docker Hub account (`DOCKERHUB_USERNAME/campfix-backend` and `DOCKERHUB_USERNAME/campfix-frontend`). Purusouthanan creates the Docker Hub Access Token and adds `DOCKERHUB_USERNAME` and `DOCKERHUB_TOKEN` to **GitHub Repository Secrets**. **Never request, hardcode, commit, or print passwords or tokens.** Do **not** publish PostgreSQL to Docker Hub — Compose uses `postgres:16-alpine` directly.

---

## Core Docker & CI/CD Distinction (Important)
- **CI (Continuous Integration) Checks**: Runs on both Pull Requests and pushes to `main` — installs backend dependencies, runs `pytest`, validates Dockerfiles/Compose syntax.
- **Image Building**: Builds both `campfix-backend` and `campfix-frontend` images to prove they compile cleanly (runs on PRs too, **without pushing**).
- **CD / Image Publishing (No Automatic Deployment)**: Logs into Docker Hub with GitHub Secrets and **pushes** tagged images (`:latest` and `:<git-sha>`) **only on pushes/merges to `main`** (never from untrusted PR branches). GitHub Actions **must NOT** implement SSH deployment, Watchtower, automatic image pulling on a laptop, automatic container restarts, or remote deployment — updated images are pulled **manually** when needed.

---

## Phase 1: Understand the Application Architecture

1. **Objective**: Align with Purusouthanan and Krithi on all runtime ports, entrypoints, health endpoints, and environment variables before writing Dockerfiles.
2. **Exact Implementation Tasks**:
   - Read [SYSTEM_ARCHITECTURE.md](../docs/SYSTEM_ARCHITECTURE.md) and [TEAM_INTEGRATION_PLAN.md](./TEAM_INTEGRATION_PLAN.md) Section F.
   - Confirm with Purusouthanan:
     - Backend startup command (`uvicorn app.main:app --host 0.0.0.0 --port 8000`).
     - Migration & seed strategy on startup or manual command (`alembic upgrade head`, `python -m scripts.seed`).
     - Exact health endpoint (`GET /health` → `200`).
     - Complete list of env vars in `backend/.env.example`.
   - Confirm with Krithi:
     - Static entrypoint (`frontend/index.html`).
     - Browser API routing preference (recommended: Nginx reverse proxy `/api/` → `http://backend:8000`).
3. **Files to Create / Modify**: None (notes/alignment only).
4. **Commands to Execute**: `git checkout -b feature/docker-cicd`
5. **Expected Output**: Written confirmation of ports, env vars, and API routing choice.
6. **Testing Procedure**: Cross-check against Section F of [TEAM_INTEGRATION_PLAN.md](./TEAM_INTEGRATION_PLAN.md).
7. **Common Errors & Troubleshooting**: Mismatched env var names (e.g., `DB_URL` vs `DATABASE_URL`) — always verify against `backend/app/core/config.py`.
8. **Definition of Done**: All runtime contracts confirmed with both teammates.
9. **Git Commit Milestone**: *(No code commit required)*

---

## Phase 2: Prepare Docker Environment

1. **Objective**: Confirm Docker Engine, Docker Compose v2, and GitHub access work cleanly on local machine.
2. **Exact Implementation Tasks**:
   - Install/verify Docker Desktop (or Docker Engine + Compose plugin).
   - Ensure local ports `80` (or `3000`) and `8000` are available.
   - Pull latest `main` onto `feature/docker-cicd`.
3. **Files to Create / Modify**: None.
4. **Commands to Execute**:
   ```bash
   docker --version
   docker compose version
   docker info
   ```
5. **Expected Output**: Docker daemon running; `docker compose version` reports v2.x+.
6. **Testing Procedure**: `docker run --rm hello-world` prints success message.
7. **Common Errors & Troubleshooting**: Docker daemon not running (start Docker Desktop); WSL2 integration disabled on Windows.
8. **Definition of Done**: Local Docker environment verified.
9. **Git Commit Milestone**: *(Environment readiness only)*

---

## Phase 3: Create Backend Dockerfile

1. **Objective**: Containerize the FastAPI backend cleanly and securely without baking secrets or virtualenvs into the image.
2. **Exact Implementation Tasks**:
   - Create `backend/.dockerignore` excluding `.venv/`, `__pycache__/`, `*.pyc`, `.env`, `.pytest_cache/`, `.git`.
   - Create `backend/Dockerfile`:
     - Base image: `python:3.12-slim`.
     - Set `PYTHONDONTWRITEBYTECODE=1` and `PYTHONUNBUFFERED=1`.
     - Install minimal system deps if required for `psycopg2` (or use `psycopg2-binary`).
     - Copy `requirements.txt` first and run `pip install --no-cache-dir -r requirements.txt` (layer caching!).
     - Copy backend source (`app/`, `alembic/`, `alembic.ini`, `scripts/`).
     - Run as a non-root user for basic container hardening (recommended).
     - Expose port `8000`.
     - Set `CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]`.
3. **Files to Create**: `backend/Dockerfile`, `backend/.dockerignore`.
4. **Commands to Execute**:
   ```bash
   docker build -t campfix-backend:local ./backend
   ```
5. **Expected Output**: Image builds cleanly with zero errors.
6. **Testing Procedure**: Run `docker images | grep campfix-backend` and verify `.env` is NOT inside the container (`docker run --rm campfix-backend:local ls -la`).
7. **Common Errors & Troubleshooting**: Build fails on `psycopg2` → confirm `psycopg2-binary` in `requirements.txt` or install `libpq-dev gcc`. Slow rebuilds → copy `requirements.txt` before app code.
8. **Definition of Done**: Clean, cached, reproducible backend image builds from `./backend`.
9. **Git Commit Milestone**: `chore(docker): add backend Dockerfile and .dockerignore`

---

## Phase 4: Create Frontend Dockerfile (Nginx)

1. **Objective**: Serve Krithi's plain HTML/CSS/JavaScript frontend using lightweight `nginx:alpine`, optionally proxying `/api/` to the `backend` container.
2. **Exact Implementation Tasks**:
   - Create `frontend/.dockerignore` excluding `.git`, `Dockerfile`, `*.md`.
   - Create `frontend/nginx.conf`:
     - Listen on port `80`, root `/usr/share/nginx/html`, index `index.html`.
     - Configure reverse proxy block (recommended):
       ```nginx
       location /api/ {
           proxy_pass http://backend:8000/api/;
           proxy_set_header Host $host;
           proxy_set_header X-Real-IP $remote_addr;
       }
       ```
     - Add basic gzip compression and sensible cache headers.
   - Create `frontend/Dockerfile`:
     - Base image: `nginx:alpine`.
     - Copy `nginx.conf` to `/etc/nginx/conf.d/default.conf`.
     - Copy static frontend assets (HTML, `css/`, `js/`, `assets/`) to `/usr/share/nginx/html/`.
     - Expose port `80`.
3. **Files to Create**: `frontend/Dockerfile`, `frontend/nginx.conf`, `frontend/.dockerignore`.
4. **Commands to Execute**:
   ```bash
   docker build -t campfix-frontend:local ./frontend
   ```
5. **Expected Output**: Small Alpine-based Nginx image builds cleanly.
6. **Testing Procedure**: Run `docker run --rm -p 3000:80 campfix-frontend:local` (only static check; `/api/` proxy will work once Compose network is up in Phase 10).
7. **Common Errors & Troubleshooting**: `host not found in upstream "backend"` when testing standalone outside Compose (expected—Nginx resolves `backend` inside the Docker Compose network).
8. **Definition of Done**: Frontend image builds cleanly and serves `index.html` on port `80`.
9. **Git Commit Milestone**: `chore(docker): add frontend Nginx Dockerfile and nginx.conf`

---

## Phase 5: Configure PostgreSQL Container

1. **Objective**: Define the `db` service using the official PostgreSQL image with environment-driven credentials — do **not** use locally installed PostgreSQL.
2. **Exact Implementation Tasks**:
   - Use `postgres:16-alpine` directly (do **not** build or push a custom PostgreSQL image to Docker Hub).
   - Pass `POSTGRES_USER`, `POSTGRES_PASSWORD`, and `POSTGRES_DB` via environment variables (no hardcoded passwords).
   - Do **not** expose `5432:5432` in the main production Compose config (keep DB reachable only inside `campusfix-net`). *(If local DB GUI debugging is needed, document an optional override command.)*
3. **Files to Create / Modify**: `db` service section in `docker-compose.yml`.
4. **Commands to Execute**: *(Validated in Phase 6)*
5. **Expected Output**: Official PostgreSQL container configured cleanly without exposed public DB port.
6. **Testing Procedure**: Verify `docker compose config` shows `db` using env var substitution and no hardcoded password.
7. **Common Errors & Troubleshooting**: PostgreSQL ignores changed `POSTGRES_PASSWORD` if an old volume already exists (`docker volume rm` resets only when intentionally wiping local test data).
8. **Definition of Done**: `db` service uses `postgres:16-alpine` and env vars only.
9. **Git Commit Milestone**: *(Committed with Phase 6 Compose milestone)*

---

## Phase 6: Create Docker Compose

1. **Objective**: Orchestrate all three services (`frontend`, `backend`, `db`) in a single root `docker-compose.yml`.
2. **Exact Implementation Tasks**:
   - Define services: `db`, `backend`, `frontend`.
   - `backend` builds from `./backend`, maps `8000:8000`, receives `DATABASE_URL` pointing to hostname **`db`** (`postgresql+psycopg2://${POSTGRES_USER}:${POSTGRES_PASSWORD}@db:5432/${POSTGRES_DB}`), **never `localhost`**.
   - `frontend` builds from `./frontend`, maps `80:80` *(or configurable `${FRONTEND_PORT:-80}:80` if port 80 is busy on a teammate's laptop)*.
   - Connect all services to `campusfix-net` and declare named volume `campusfix_pgdata`.
   - Set `restart: unless-stopped` on all services.
3. **Files to Create**: `docker-compose.yml`.
4. **Commands to Execute**:
   ```bash
   docker compose config
   ```
5. **Expected Output**: Validated Compose YAML with zero syntax warnings.
6. **Testing Procedure**: Run `docker compose config` and verify all three services, network, and volume resolve correctly.
7. **Common Errors & Troubleshooting**: YAML indentation errors; forgetting that `backend` must use `@db:5432` instead of `@localhost:5432`.
8. **Definition of Done**: `docker-compose.yml` passes `docker compose config`.
9. **Git Commit Milestone**: `chore(docker): create docker-compose.yml for frontend, backend, and db`

---

## Phase 7: Configure Environment Variables

1. **Objective**: Document and wire all required Compose environment variables safely without committing real secrets.
2. **Exact Implementation Tasks**:
   - Coordinate with Purusouthanan to create/verify root `.env.example` containing placeholders for every variable listed in [TEAM_INTEGRATION_PLAN.md](./TEAM_INTEGRATION_PLAN.md) Section F:
     - `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, `DATABASE_URL`
     - `JWT_SECRET_KEY`, `JWT_ALGORITHM`, `ACCESS_TOKEN_EXPIRE_MINUTES`
     - `CORS_ORIGINS`, `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`
   - Ensure `.gitignore` ignores `.env` (coordinate PR if editing `.gitignore`).
3. **Files to Create / Modify**: Root `.env.example` (coordinated).
4. **Commands to Execute**: `cp .env.example .env` (local only—never commit `.env`).
5. **Expected Output**: Compose reads local `.env` seamlessly; `git status` never shows `.env`.
6. **Testing Procedure**: Run `git check-ignore -v .env` to confirm Git ignores it.
7. **Common Errors & Troubleshooting**: Committing `.env` accidentally → if it ever happens, rotate all secrets immediately and remove from Git tracking.
8. **Definition of Done**: `.env.example` complete; zero real secrets in Git history.
9. **Git Commit Milestone**: `chore(docker): add root .env.example template for Compose`

---

## Phase 8: Configure Docker Networking & Persistent Volumes

1. **Objective**: Guarantee isolated service-to-service communication and durable PostgreSQL storage across restarts.
2. **Exact Implementation Tasks**:
   - Confirm all 3 services join the named bridge network `campusfix-net`.
   - Confirm `db` mounts `campusfix_pgdata:/var/lib/postgresql/data`.
   - Verify no unnecessary host ports are published for `db`.
3. **Files to Create / Modify**: `docker-compose.yml` (verify `networks:` and `volumes:` sections).
4. **Commands to Execute**:
   ```bash
   docker network ls | grep campusfix
   docker volume ls | grep campusfix
   ```
5. **Expected Output**: `campusfix-net` and `campusfix_pgdata` exist when Compose stack runs.
6. **Testing Procedure**: Create a test complaint in Phase 10, run `docker compose down`, then `docker compose up -d`, and confirm the complaint still exists!
7. **Common Errors & Troubleshooting**: Using `docker compose down -v` **deletes** the named volume—document clearly in deployment guide never to pass `-v` unless resetting data intentionally.
8. **Definition of Done**: Data survives `docker compose down && docker compose up -d`.
9. **Git Commit Milestone**: *(Refinements committed to `feature/docker-cicd`)*

---

## Phase 9: Implement Health Checks & Startup Dependencies

1. **Objective**: Prevent `backend` from crashing on startup while PostgreSQL is still initializing.
2. **Exact Implementation Tasks**:
   - Add `db` health check:
     `test: ["CMD-SHELL", "pg_isready -U ${POSTGRES_USER} -d ${POSTGRES_DB}"]` (`interval: 5s`, `timeout: 5s`, `retries: 5`).
   - Add `backend` dependency:
     `depends_on: { db: { condition: service_healthy } }`.
   - Add `backend` health check using Python stdlib (`python -c "import urllib.request; urllib.request.urlopen('http://localhost:8000/health')"` — works even without `curl` in `python:3.12-slim`!).
   - Add `frontend` dependency: `depends_on: { backend: { condition: service_healthy } }`.
3. **Files to Create / Modify**: `docker-compose.yml`.
4. **Commands to Execute**:
   ```bash
   docker compose up -d --build
   docker compose ps
   ```
5. **Expected Output**: `db` shows `(healthy)`, `backend` shows `(healthy)`, `frontend` shows `Up`.
6. **Testing Procedure**: Wipe and restart stack (`docker compose down && docker compose up -d`) and confirm `backend` waits cleanly for `db` without connection-refused crash loops.
7. **Common Errors & Troubleshooting**: Calling `curl` inside `python:3.12-slim` fails because `curl` is not installed by default—use Python `urllib.request` instead.
8. **Definition of Done**: Zero startup race conditions; all health checks report `healthy`.
9. **Git Commit Milestone**: `chore(docker): add health checks and startup dependency ordering`

---

## Phase 10: Test All Three Containers Together

1. **Objective**: Verify complete end-to-end containerized execution across browser, Nginx, FastAPI, and PostgreSQL.
2. **Exact Implementation Tasks**:
   - Wait for both `feature/backend` and `feature/frontend` to be merged into `main`, then merge latest `main` into `feature/docker-cicd`.
   - Build and boot the full stack.
   - Run database migrations and seed script inside the running backend container.
   - Verify browser flows across all 3 roles (Student submit → Admin assign → Staff progress & resolve → Student track).
   - Verify persistence after container restart.
3. **Files to Create / Modify**: Fixes only to Docker/Nginx/Compose configs if integration reveals any issues.
4. **Commands to Execute**:
   ```bash
   docker compose up -d --build
   docker compose exec backend alembic upgrade head
   docker compose exec backend python -m scripts.seed
   docker compose ps
   docker compose logs -f backend
   ```
5. **Expected Output**: App fully usable at `http://localhost` (or `http://localhost:3000`); Swagger accessible at `http://localhost:8000/docs`; all services healthy (`db`, `backend`, `frontend`).
6. **Testing Procedure**: Complete a full complaint lifecycle in the browser, run `docker compose restart`, inspect `docker compose ps` and `docker compose logs`, refresh page, and confirm complaint and history persist inside `campusfix_pgdata`.
7. **Common Errors & Troubleshooting**:
   - Browser `404` on `/api/v1/...` → check trailing slash alignment in `nginx.conf` (`proxy_pass http://backend:8000/api/;`).
   - CORS error (if bypassing Nginx proxy) → verify `CORS_ORIGINS` includes exact browser origin.
8. **Definition of Done**: **Checkpoint CP-6 complete** — all three containers run harmoniously with persistent DB.
9. **Git Commit Milestone**: `test(docker): verify full three-container stack and persistence`

---

## Phase 11: Configure Docker Hub Repositories & Credentials

1. **Objective**: Prepare Docker Hub target repositories and verify GitHub Secrets naming with Purusouthanan.
2. **Exact Implementation Tasks**:
   - Confirm with **Purusouthanan** (repository & Docker Hub account owner) that these existing repositories are ready:
     - `DOCKERHUB_USERNAME/campfix-backend`
     - `DOCKERHUB_USERNAME/campfix-frontend`
   - Do **not** create or push a PostgreSQL repository on Docker Hub (use official `postgres:16-alpine`).
   - Confirm Purusouthanan has added GitHub Repository Secrets:
     - `DOCKERHUB_USERNAME`
     - `DOCKERHUB_TOKEN` (Docker Hub Access Token, **never** account password)
3. **Files to Create / Modify**: None.
4. **Commands to Execute**: None (GitHub & Docker Hub web UI by Purusouthanan).
5. **Expected Output**: Both empty repositories exist on Docker Hub and secrets appear in GitHub Settings → Secrets → Actions.
6. **Testing Procedure**: Confirm secret names match workflow YAML exactly (case-sensitive).
7. **Common Errors & Troubleshooting**: Using account password instead of Access Token (fails if 2FA enabled or exposes account); misspelled secret name.
8. **Definition of Done**: Secrets confirmed ready (never shared in chat/code).
9. **Git Commit Milestone**: *(External configuration)*

---

## Phase 12: Create GitHub Actions CI/CD Workflow

1. **Objective**: Automate backend tests, Docker builds, and Docker Hub image publishing via GitHub Actions.
2. **Exact Implementation Tasks**:
   - Create `.github/workflows/ci-cd.yml` with clear jobs:
     - **Trigger**: `push` to `main` and `pull_request` targeting `main`.
     - **Job 1 (`backend-test`)**: Checkout repo → Set up Python 3.12 → Install `backend/requirements.txt` → Run `pytest` inside `backend/` (spin up a `postgres:16-alpine` GitHub Actions `services:` container if tests require Postgres).
     - **Job 2 (`build-and-push`)**: `needs: backend-test` → Checkout repo → Set up Docker Buildx → Build `backend` and `frontend` images.
       - **Login & Push step**: gated with `if: github.event_name == 'push' && github.ref == 'refs/heads/main'` using `docker/login-action` with `${{ secrets.DOCKERHUB_USERNAME }}` and `${{ secrets.DOCKERHUB_TOKEN }}`.
       - Tag and push:
         - `${{ secrets.DOCKERHUB_USERNAME }}/campfix-backend:latest` and `:${{ github.sha }}`
         - `${{ secrets.DOCKERHUB_USERNAME }}/campfix-frontend:latest` and `:${{ github.sha }}`
     - **Explicitly Excluded**: Do **not** push PostgreSQL, and do **not** add SSH deployment, Watchtower, automatic image pulling, automatic container restarts, or remote deployment steps.
3. **Files to Create**: `.github/workflows/ci-cd.yml`.
4. **Commands to Execute**:
   ```bash
   git add .github/workflows/ci-cd.yml
   git commit -m "ci: add GitHub Actions workflow for tests, build, and Docker Hub push"
   git push origin feature/docker-cicd
   ```
5. **Expected Output**: Valid GitHub Actions workflow triggering cleanly on PR.
6. **Testing Procedure**: Open PR `feature/docker-cicd` → `main`; confirm `backend-test` and image build run and succeed **without** pushing to Docker Hub.
7. **Common Errors & Troubleshooting**: Workflow YAML indentation errors; tests needing `DATABASE_URL` or `JWT_SECRET_KEY` test env vars; forgetting `if:` guard on push step.
8. **Definition of Done**: PR checks pass with zero secrets exposed in logs.
9. **Git Commit Milestone**: `ci: add GitHub Actions workflow for tests, build, and Docker Hub push`

---

## Phase 13: Test Automatic Image Publishing

1. **Objective**: Verify that merging to `main` publishes both Docker images to Docker Hub automatically.
2. **Exact Implementation Tasks**:
   - Merge PR `feature/docker-cicd` → `main` (reviewed by Purusouthanan).
   - Monitor the GitHub Actions run on `main`.
   - Confirm both repositories on Docker Hub show updated `:latest` and `:<git-sha>` tags.
   - *(Optional sanity test)* Pull the published images on a clean terminal with `docker pull`.
3. **Files to Create / Modify**: Workflow fixes only if push fails.
4. **Commands to Execute**:
   ```bash
   docker pull <DOCKERHUB_USERNAME>/campfix-backend:latest
   docker pull <DOCKERHUB_USERNAME>/campfix-frontend:latest
   ```
   *(Manual pull only — developers pull updated images manually when needed; no automatic deployment runs on your laptop.)*
5. **Expected Output**: Green workflow run; both images live on Docker Hub with matching commit SHA tags.
6. **Testing Procedure**: Verify timestamp and SHA tag match the merged `main` commit.
7. **Common Errors & Troubleshooting**: `unauthorized: incorrect username or password` → regenerate Docker Hub token with Read/Write scope and update `DOCKERHUB_TOKEN`.
8. **Definition of Done**: **Checkpoint CP-7 complete** — automated image publishing verified end-to-end.
9. **Git Commit Milestone**: *(Fix commits only if needed)*

---

## Phase 14: Document Deployment Instructions

1. **Objective**: Provide clear copy-paste instructions for running CampusFix locally with Docker Compose or pulling published images.
2. **Exact Implementation Tasks**:
   - Create `docs/DEPLOYMENT.md` (or add a dedicated Deployment section via PR to root `README.md` in coordination with Purusouthanan) covering:
     - Prerequisites (Docker Engine + Compose v2).
     - **Local Docker Compose development**: `cp .env.example .env`, edit secrets, `docker compose up -d --build`, run migrations & seed inside `backend` container, inspect with `docker compose ps` and `docker compose logs -f`.
     - **Manual Docker Hub image pulling** (separate from local `--build` dev): `docker pull <DOCKERHUB_USERNAME>/campfix-backend:latest` and `docker pull <DOCKERHUB_USERNAME>/campfix-frontend:latest` (no Watchtower, SSH, or auto-deploy).
     - Updating containers & stopping safely (`docker compose restart` / `docker compose down` preserves `campusfix_pgdata`; never pass `-v` unless intentionally resetting data).
3. **Files to Create / Modify**: `docs/DEPLOYMENT.md` (and PR suggestion for root `README.md`).
4. **Commands to Execute**: Test every documented command once from scratch.
5. **Expected Output**: Any team member or evaluator can deploy CampusFix in under 5 minutes by following the guide.
6. **Testing Procedure**: Walk through the deployment steps literally without skipping any step.
7. **Common Errors & Troubleshooting**: Document port `80` conflict workaround (`FRONTEND_PORT=3000`).
8. **Definition of Done**: Clear, accurate deployment documentation merged to `main`.
9. **Git Commit Milestone**: `docs(docker): add Docker Compose and Docker Hub deployment guide`
