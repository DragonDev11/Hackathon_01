# MassarAI · Student Management System

A local-first workspace for Moroccan teachers to manage classes, import Massar rosters, enter exam and integrated activity scores, calculate semester results, and review class statistics. Stack: React + Vite, FastAPI, SQLAlchemy, Alembic, and PostgreSQL.

See [IMPLEMENTATION_NOTES.md](IMPLEMENTATION_NOTES.md) for source conflict decisions and complete local setup instructions.

Quick start:

- Create PostgreSQL database `massarai` and configure `backend/.env` from `backend/.env.example`.
- In `backend/`: `python -m venv .venv`, activate it, `pip install -e ".[test]"`, `alembic upgrade head`, then `uvicorn app.main:app --reload`.
- In `frontend/`: `npm install && npm run dev` (copy `.env.example` to `.env` if you need a different API URL).
- Create the first teacher account in the app. Registration closes after workspace initialization.
