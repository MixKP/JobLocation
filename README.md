# Job Location

Full-stack project with FastAPI (`backend/`), React + TypeScript + Vite (`frontend/`), and PostgreSQL, routed behind an Nginx reverse proxy at `http://localhost` (no ports in URLs).

## Project Structure

```text
.
├── backend/            # FastAPI + uv
├── frontend/           # React + TypeScript + Vite
├── nginx/              # Nginx reverse proxy (URL routing)
├── docker-compose.yml  # Full stack (nginx, frontend, backend, postgres)
├── .env.example
└── .gitignore
```

## Getting Started

### 1. Environment Variables

```bash
cp .env.example .env
```

### 2. Run Full Stack (Recommended)

```bash
docker compose up -d --build
```

- Frontend: `http://localhost`
- Backend Health Check: `http://localhost/api/health`
- Backend Swagger Docs: `http://localhost/api/docs`
