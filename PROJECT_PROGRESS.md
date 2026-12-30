# Project Progress — AI Document Intelligence

## Status
**Current milestone:** 2b — SQLAlchemy engine, session, DB health check
**Learning approach:** no per-milestone quizzes; one combined concept review at the end of each project.
**Repo:** https://github.com/wnsnisal/ai-document-intelligence

## Milestones

| # | Milestone | Status |
|---|---|---|
| 0 | Environment setup (uv, venv, git, GitHub) | ✅ Done |
| 1 | FastAPI fundamentals (health/echo endpoints, decorators, Pydantic basics) | ✅ Done |
| 2 | Config + Postgres in Docker + SQLAlchemy + Alembic | 🟡 In progress (2a ✅, 2b next) |
| 3 | Document CRUD API | ⬜ |
| 4 | PDF upload + text extraction | ⬜ |
| 5 | Chunking + embeddings + pgvector | ⬜ |
| 6 | Retrieval + LLM answering (RAG) | ⬜ |
| 7 | Conversation history | ⬜ |
| 8 | Testing with pytest | ⬜ |
| 9 | Next.js frontend | ⬜ |
| 10 | Hardening + deployment (frontend and backend deployed separately) | ⬜ |

## Milestone 0 — Environment setup

- [x] Python 3.13 installed through uv
- [x] `backend/` created as an app project (`uv init --app --no-package`)
- [x] Dependencies: `fastapi[standard]`; dev: `pytest`, `ruff`
- [x] `backend/app/__init__.py` package created
- [x] Git repo initialized, first commits made
- [x] Published to GitHub
- [x] VS Code Python + Ruff extensions installed
- [x] `.gitignore` ignores `.env` files (verified with `git check-ignore`)
- [ ] VS Code interpreter set to `backend/.venv/bin/python`
- [ ] ~~Review questions~~ → moved to end-of-project review

### Lessons learned
- In uv 0.14, `uv init --app` creates a packaged `src/` layout by default; use `--no-package` for a flat app layout.
- In `.gitignore`, a trailing `/` matches directories only.
- Test ignore rules with `git check-ignore -v --no-index <path>`.

## Milestone 1 — FastAPI fundamentals

- [x] `app/main.py` with titled FastAPI app
- [x] `GET /health`, `GET /greet/{name}?excited=`, `POST /echo` (Pydantic request/response models with `Field` constraints)
- [x] All 8 manual test requests pass (200s and 422s)
- [x] Ruff check + format pass

### Lessons learned
- FastAPI silently ignores unknown query params: a name mismatch (`verbose` vs `excited`) gives wrong results with no error. Param names are the API contract.
- Return annotation (`-> Model`) = response model: validates, filters, documents output.

## Milestone 2a — Postgres in Docker + typed settings ✅

- [x] `docker-compose.yml`: pgvector/pgvector:pg17, bound to 127.0.0.1, named volume, healthcheck
- [x] `app/core/config.py`: pydantic-settings `Settings`, `.env` path anchored to `backend/`
- [x] `.env` (ignored) + `.env.example` (committed); `debug` defaults to False
- [x] Fail-fast verified: missing `DATABASE_URL` → ValidationError at import

### Lessons learned
- Secure defaults: defaults should be the safe production value; opt in to debug via `.env`.
- Priority: real env var > `.env` > code default. `.env` changes need a server restart.
- Postgres `POSTGRES_*` env vars only apply on first start of a volume.

## Milestone 2b — SQLAlchemy engine, session, DB health check

- [ ] Add `sqlalchemy`, `psycopg[binary]`, `alembic`
- [ ] `app/db/session.py`: engine, `SessionLocal`, `get_db` dependency
- [ ] `GET /health/db` → `{"database": "ok"}`; 503 when DB is down

## End-of-project review topics (Project 01)
- M0: `.venv` vs `uv.lock`; `uv run`; extras (`fastapi[standard]`); `.python-version`; `__pycache__`
- M1: decorators (desugared form); how FastAPI picks path/query/body; response models; blocking calls in `async def`; uvicorn vs FastAPI (ASGI)
- M2a: port binding to 127.0.0.1; named volumes; fail-fast config; direct vs transitive deps; secure defaults
- M2b: engine vs session; connection pooling; generator dependencies (`yield`); `def` vs `async def` with a sync driver; 503 vs 500

## Decisions log
- **pgvector instead of a separate vector DB:** one database, SQL joins, transactions, fewer services.
- **Monorepo, separate deployments:** one Git repo (`backend/` + `frontend/`) for atomic changes and local dev; each part is deployed to its own platform.
