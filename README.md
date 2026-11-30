# Job Location

Full-stack project with a Python backend (`uv`) and a React + TypeScript frontend (`vite`).

## Project Structure

```text
.
├── backend/            # Python backend (uv)
├── frontend/           # React + TypeScript + Vite
├── docker-compose.yml  # PostgreSQL database
├── .env.example
└── .gitignore
```

## Getting Started

### 1. Environment Variables

```bash
cp .env.example .env
```

### 2. Database (PostgreSQL)

```bash
docker compose up -d
```

### 3. Backend

```bash
cd backend
uv sync
uv run backend
```

### 4. Frontend

```bash
cd frontend
npm install
npm run dev
```
