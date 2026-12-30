# CampusFix Backend (FastAPI + SQLAlchemy + PostgreSQL)

Layered REST API for **CampusFix – Campus Maintenance Management System** (`routes` → `services` → `repositories` → `models`).

## Local Setup

```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.venv\Scripts\Activate.ps1
# Linux / macOS:
# source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env   # Update DATABASE_URL, JWT_SECRET_KEY, and SEED_ADMIN_PASSWORD
```

## Database Migrations & Seeding

```bash
alembic upgrade head
python -m scripts.seed
```

## Run Development Server

```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

- Health check: `http://localhost:8000/health`
- Interactive Swagger docs: `http://localhost:8000/docs`

## Run Automated Tests

```bash
pytest -v
```

By default, tests run against an isolated local SQLite test database (`test_campusfix.db`) when `TEST_DATABASE_URL` is unset. In CI/CD or with PostgreSQL running, set `TEST_DATABASE_URL` to your PostgreSQL test database URL.

## Docker Compose Note

Inside the `backend` Docker container, `DATABASE_URL` must connect to your locally installed Windows host PostgreSQL using **`host.docker.internal`** (e.g., `postgresql+psycopg2://postgres:<password>@host.docker.internal:5432/campusfix`), never `localhost` or `127.0.0.1`.
