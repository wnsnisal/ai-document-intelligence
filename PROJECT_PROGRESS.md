# Project Progress — AI Document Intelligence

## Status
**Current milestone:** 1 — FastAPI fundamentals (M0 review questions Q1–Q5 moved into the M1 review)
**Repo:** https://github.com/wnsnisal/ai-document-intelligence

## Milestones

| # | Milestone | Status |
|---|---|---|
| 0 | Environment setup (uv, venv, git, GitHub) | 🟡 In progress |
| 1 | FastAPI fundamentals (health/echo endpoints, decorators, Pydantic basics) | 🟡 In progress |
| 2 | Config + Postgres in Docker + SQLAlchemy + Alembic | ⬜ |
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
- [ ] Answer review questions Q1–Q5 (moved into the Milestone 1 review)

### Lessons learned
- In uv 0.14, `uv init --app` creates a packaged `src/` layout by default; use `--no-package` for a flat app layout.
- In `.gitignore`, a trailing `/` matches directories only.
- Test ignore rules with `git check-ignore -v --no-index <path>`.

## Decisions log
- **pgvector instead of a separate vector DB:** one database, SQL joins, transactions, fewer services.
- **Monorepo, separate deployments:** one Git repo (`backend/` + `frontend/`) for atomic changes and local dev; each part is deployed to its own platform.
