<div align="center">

<br />

```
██████╗ ███████╗██╗   ██╗██╗███████╗██╗    ██╗██████╗  ██████╗ ████████╗
██╔══██╗██╔════╝██║   ██║██║██╔════╝██║    ██║██╔══██╗██╔═══██╗╚══██╔══╝
██████╔╝█████╗  ██║   ██║██║█████╗  ██║ █╗ ██║██████╔╝██║   ██║   ██║   
██╔══██╗██╔══╝  ╚██╗ ██╔╝██║██╔══╝  ██║███╗██║██╔══██╗██║   ██║   ██║   
██║  ██║███████╗ ╚████╔╝ ██║███████╗╚███╔███╔╝██████╔╝╚██████╔╝   ██║   
╚═╝  ╚═╝╚══════╝  ╚═══╝  ╚═╝╚══════╝ ╚══╝╚══╝ ╚═════╝  ╚═════╝    ╚═╝  
```

### Engineering Intelligence Platform

**AI-powered GitHub App that automatically reviews Pull Requests using a 7-agent parallel AI architecture**

<br />

[![Python](https://img.shields.io/badge/Python-3.12+-3776ab?style=flat-square&logo=python&logoColor=white)](https://python.org)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.110+-009688?style=flat-square&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![Next.js](https://img.shields.io/badge/Next.js-15+-000000?style=flat-square&logo=nextdotjs&logoColor=white)](https://nextjs.org)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-336791?style=flat-square&logo=postgresql&logoColor=white)](https://postgresql.org)
[![Redis](https://img.shields.io/badge/Redis-7-dc382d?style=flat-square&logo=redis&logoColor=white)](https://redis.io)
[![Celery](https://img.shields.io/badge/Celery-5-37814a?style=flat-square&logo=celery&logoColor=white)](https://docs.celeryq.dev)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ed?style=flat-square&logo=docker&logoColor=white)](https://docker.com)
[![License](https://img.shields.io/badge/License-MIT-yellow?style=flat-square)](LICENSE)

<br />

</div>

---

## Overview

**ReviewBot** is a production-grade GitHub App that installs on your repositories and automatically reviews every Pull Request using a fleet of seven specialized AI agents running in parallel. It identifies bugs, security vulnerabilities, performance issues, and architectural concerns, then posts detailed inline comments directly on your GitHub PRs — before any human reviewer sees them.

Built to function as a real SaaS product. Not a tutorial project.

```
PR Opened → Webhook → FastAPI → Celery Queue → 7 AI Agents (parallel)
                                                       ↓
                               GitHub PR ← Inline Comments ← Merged Findings
```

---

## Key Features

| Feature | Description |
|---|---|
| **Multi-Agent Review** | 7 specialized AI agents run in parallel — Bug Hunter, Security Auditor, Performance Engineer, Architecture Reviewer, Quality Expert, Documentation Reviewer, Test Coverage Reviewer |
| **GitHub App Integration** | Installs on any repository. Listens for PR events via webhooks. Posts inline review comments natively on GitHub. |
| **Dual AI Provider** | Supports OpenAI GPT-4o and Anthropic Claude via a provider abstraction layer. Switch with one env var. |
| **Risk Scoring** | Every PR gets a 0–100 risk score based on findings severity and distribution. |
| **Async Architecture** | Celery + Redis task queue handles concurrent reviews across multiple repositories without blocking. |
| **Analytics Dashboard** | React/Next.js dashboard with real-time metrics, charts, agent performance, and PR detail views. |
| **Enterprise Security** | HMAC-SHA256 webhook signature validation, JWT auth, RBAC, audit logging, OWASP compliance. |
| **Full Observability** | Prometheus metrics, Grafana dashboards, structured JSON logging via structlog. |

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                         GITHUB.COM                                  │
│   Developer opens PR  ──── webhook POST ────►  ngrok / server       │
└─────────────────────────────────────────────────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────────┐
│                    FASTAPI BACKEND  :8000                           │
│                                                                     │
│   POST /webhooks/github                                             │
│      └── HMAC-SHA256 validation                                     │
│      └── Background task → Celery queue                            │
│                                                                     │
│   REST API: /repositories  /pull-requests  /reviews  /analytics    │
└─────────────────────────────────────────────────────────────────────┘
                │                           │
          Celery task                  PostgreSQL
                │                           │
                ▼                      pgvector
┌────────────────────────────────────────┐  │
│           CELERY WORKERS               │  │
│                                        │  │
│   ┌──────────┐  ┌──────────┐          │  │
│   │Bug Hunter│  │ Security │  ...+5   │  │
│   │  Agent   │  │ Auditor  │  agents  │  │
│   └────┬─────┘  └────┬─────┘          │  │
│        └─────────────┘                │  │
│               │   asyncio.gather()    │  │
│        ┌──────▼──────┐                │  │
│        │ Orchestrator│ merge+rank     │  │
│        └──────┬──────┘                │  │
└───────────────│────────────────────────┘  │
                │                           │
                ▼                           │
         GitHub API                    Redis cache
         POST review +                      │
         inline comments           ◄────────┘
                │
                ▼
      ┌─────────────────┐
      │  React Dashboard│  :3000
      │  Next.js 15     │
      └─────────────────┘
                │
                ▼
      ┌─────────────────┐
      │  Prometheus      │  :9090
      │  Grafana         │  :3001
      └─────────────────┘
```

---

## Tech Stack

**Backend**
- Python 3.12, FastAPI, SQLAlchemy (async), Alembic
- Celery 5, Redis 7 (broker + cache)
- PostgreSQL 16 + pgvector
- PyGithub, OpenAI SDK, Anthropic SDK

**Frontend**
- Next.js 15 (App Router), TypeScript
- Recharts, custom design system

**Infrastructure**
- Docker, Docker Compose
- Prometheus + Grafana
- GitHub Actions CI/CD
- ngrok (local webhook dev)

---

## Project Structure

```
ai-code-review-bot/
├── backend/
│   ├── app/
│   │   ├── main.py                   # FastAPI app + lifespan
│   │   ├── config.py                 # Pydantic settings
│   │   ├── api/routes/
│   │   │   ├── webhooks.py           # POST /webhooks/github
│   │   │   ├── repositories.py
│   │   │   ├── pull_requests.py
│   │   │   ├── reviews.py
│   │   │   ├── analytics.py
│   │   │   └── auth.py
│   │   ├── ai/
│   │   │   ├── orchestrator.py       # Multi-agent runner
│   │   │   ├── diff_processor.py     # DiffProcessor class
│   │   │   ├── base_agent.py         # Abstract agent base
│   │   │   ├── providers/
│   │   │   │   ├── openai_provider.py
│   │   │   │   └── anthropic_provider.py
│   │   │   └── agents/
│   │   │       ├── bug_hunter.py
│   │   │       ├── security_auditor.py
│   │   │       ├── performance_engineer.py
│   │   │       ├── architecture_reviewer.py
│   │   │       ├── code_quality_expert.py
│   │   │       ├── documentation_reviewer.py
│   │   │       └── test_coverage_reviewer.py
│   │   ├── db/models/
│   │   │   ├── user.py
│   │   │   ├── repository.py
│   │   │   ├── pull_request.py
│   │   │   └── review.py
│   │   ├── services/
│   │   │   ├── github_service.py
│   │   │   └── comment_publisher.py
│   │   ├── tasks/
│   │   │   ├── celery_app.py
│   │   │   └── review_tasks.py
│   │   └── core/
│   │       ├── security.py           # HMAC, JWT, RBAC
│   │       └── logging.py
│   ├── alembic/
│   ├── tests/
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/
│   └── src/app/
│       └── page.tsx                  # Dashboard (React)
├── infrastructure/
│   └── docker-compose.yml
├── monitoring/
│   ├── prometheus/prometheus.yml
│   └── grafana/dashboards/
├── .github/workflows/
│   ├── ci.yml
│   └── deploy.yml
└── README.md
```

---

## Getting Started

### Prerequisites

- Python 3.12+
- Node.js 20+
- Docker Desktop
- Git
- [ngrok](https://ngrok.com) (for local webhook testing)

### 1 · Clone & enter the project

```bash
git clone https://github.com/SRL500/ai-code-review-bot.git
cd ai-code-review-bot
```

### 2 · Start infrastructure

```bash
cd infrastructure
docker compose up -d postgres redis
```

### 3 · Backend setup

```bash
cd backend
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
```

### 4 · Configure environment

```bash
cp .env.example .env
```

Edit `backend/.env`:

```env
SECRET_KEY=your-secret-key-here
DATABASE_URL=postgresql://postgres:password@localhost:5432/codereviewbot
REDIS_URL=redis://localhost:6379

GITHUB_APP_ID=your_app_id
GITHUB_APP_PRIVATE_KEY="-----BEGIN RSA PRIVATE KEY-----\n...\n-----END RSA PRIVATE KEY-----"
GITHUB_WEBHOOK_SECRET=your-webhook-secret
GITHUB_CLIENT_ID=your_client_id
GITHUB_CLIENT_SECRET=your_client_secret

OPENAI_API_KEY=sk-...
ANTHROPIC_API_KEY=sk-ant-...
AI_PROVIDER=openai
AI_MODEL=gpt-4o
```

### 5 · Run database migrations

```bash
alembic upgrade head
```

### 6 · Start the backend

```bash
python -m uvicorn app.main:app --reload --port 8000
```

API docs available at: `http://localhost:8000/docs`

### 7 · Start the Celery worker

Open a new terminal (same venv):

```bash
celery -A app.tasks.celery_app worker --loglevel=info -Q reviews
```

### 8 · Expose webhook via ngrok

Open a new terminal:

```bash
ngrok http 8000
```

Copy the `https://xxxx.ngrok-free.app` URL.

### 9 · Start the frontend

```bash
cd frontend
npm install
npm run dev
```

Dashboard available at: `http://localhost:3000`

---

## GitHub App Setup

1. Go to **GitHub → Settings → Developer settings → GitHub Apps → New GitHub App**

2. Fill in:
   - **App name**: `ai-code-review-bot-yourname`
   - **Homepage URL**: `http://localhost:8000`
   - **Webhook URL**: `https://xxxx.ngrok-free.app/webhooks/github`
   - **Webhook secret**: `python -c "import secrets; print(secrets.token_hex(32))"`

3. Set permissions:
   - Repository → Pull requests: **Read & Write**
   - Repository → Contents: **Read**
   - Repository → Metadata: **Read**

4. Subscribe to events: ✅ Pull request · ✅ Push

5. Click **Create GitHub App**

6. Generate and download the **Private Key** (PEM file)

7. Copy **App ID**, **Client ID**, **Client Secret** → `.env`

8. Install the app on a test repository

9. Open a Pull Request → watch ReviewBot post inline comments

> **Redeliver webhooks**: GitHub App Settings → **Advanced** → **Recent Deliveries** → Redeliver

---

## How It Works

### Review Flow

```
1. PR opened/updated on GitHub
2. GitHub sends webhook → POST /webhooks/github
3. HMAC-SHA256 signature validated
4. Celery task queued (non-blocking response to GitHub)
5. Worker fetches PR diff via GitHub API
6. DiffProcessor filters/chunks files
7. 7 agents run in parallel via asyncio.gather()
8. Orchestrator merges + deduplicates findings
9. Risk score calculated (0–100)
10. CommentPublisher posts review to GitHub PR
```

### The 7 Agents

| Agent | Focus Areas |
|---|---|
| 🐛 **Bug Hunter** | Null dereferences, off-by-one errors, logic bugs, race conditions, resource leaks |
| 🔐 **Security Auditor** | Hardcoded secrets, SQL injection, XSS, CSRF, insecure deserialization, path traversal |
| ⚡ **Performance Engineer** | N+1 queries, blocking I/O in async, expensive loops, missing caching, memory leaks |
| 🏗️ **Architecture Reviewer** | SOLID violations, tight coupling, layer violations, god classes, dependency issues |
| 🔧 **Quality Expert** | Large functions, duplicate code, poor naming, cyclomatic complexity, missing type hints |
| 📝 **Documentation Reviewer** | Missing docstrings, outdated comments, undocumented public APIs |
| 🧪 **Test Reviewer** | Missing test coverage, edge cases, assertion quality, mocking anti-patterns |

### Example Review Comment

```
🚨 CRITICAL 🔐 Security — Security Auditor

Unsanitized input passed to subprocess.run()

The `command` variable on line 142 is constructed from user-supplied input
without sanitization before being passed to subprocess.run(). This allows
arbitrary command execution.

Suggested Fix:
import shlex
safe_command = shlex.quote(user_input)
subprocess.run(["tool", safe_command], shell=False)

Confidence: 94%
```

---

## API Reference

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/webhooks/github` | GitHub webhook receiver |
| `GET` | `/health` | Health check |
| `GET` | `/repositories` | List monitored repositories |
| `GET` | `/repositories/{id}` | Repository details |
| `GET` | `/pull-requests` | List all pull requests |
| `GET` | `/reviews` | List reviews |
| `POST` | `/review/run` | Manually trigger a review |
| `GET` | `/analytics` | Metrics and stats |
| `POST` | `/auth/github` | GitHub OAuth login |

Full interactive docs: `http://localhost:8000/docs`

---

## Docker (Full Stack)

```bash
cd infrastructure
docker compose up -d
```

Services started:

| Service | Port | Description |
|---|---|---|
| `backend` | 8000 | FastAPI application |
| `celery_worker` | — | Review task worker |
| `celery_flower` | 5555 | Celery task monitor |
| `postgres` | 5432 | PostgreSQL database |
| `redis` | 6379 | Redis broker + cache |
| `prometheus` | 9090 | Metrics collection |
| `grafana` | 3001 | Metrics dashboard |

---

## Testing

```bash
cd backend
pytest tests/ -v --cov=app --cov-report=term-missing
```

Test coverage targets: **90%+**

Test categories:
- `test_webhooks.py` — Webhook signature validation, event handling
- `test_diff_processor.py` — File filtering, chunking, language detection
- `test_review_engine.py` — Agent output parsing, finding merging
- `test_agents.py` — Individual agent prompt + response tests
- `test_api.py` — Route integration tests

---

## CI/CD

GitHub Actions pipeline runs on every push and PR:

```
Push / PR
  └── ci.yml
        ├── Lint (ruff + black)
        ├── Type check (mypy)
        ├── Tests (pytest + PostgreSQL service)
        ├── Coverage upload (Codecov)
        └── Docker build (main branch only)
```

---

## Security

- **Webhook validation** — HMAC-SHA256 signature checked on every request
- **JWT authentication** — Stateless tokens with configurable expiry
- **RBAC** — Role-based access control (user / admin)
- **No secrets in code** — All sensitive config via environment variables
- **SQL injection prevention** — SQLAlchemy ORM, parameterized queries only
- **Input validation** — Pydantic models on all endpoints
- **Audit logging** — All auth events and review actions logged
- **CORS** — Restricted to configured origins
- **OWASP Top 10** — Addressed in security agent prompts and codebase

---

## Dashboard Preview

The React dashboard provides:

- **Overview** — Real-time metrics: reviews, bugs found, security issues, avg review time, acceptance rate
- **Pull Requests** — Split-panel view with PR list + inline findings detail, risk scoring, per-file line annotations
- **Repositories** — Health scores, PR volume, issue distribution per repo
- **Analytics** — Weekly trend charts (area + bar), agent performance breakdown
- **Settings** — Provider configuration, webhook URL, review mode

Built with JetBrains Mono, GitHub-dark color tokens, and zero template components.

---

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `SECRET_KEY` | ✅ | JWT signing secret (min 32 chars) |
| `DATABASE_URL` | ✅ | PostgreSQL connection string |
| `REDIS_URL` | ✅ | Redis connection string |
| `GITHUB_APP_ID` | ✅ | GitHub App ID |
| `GITHUB_APP_PRIVATE_KEY` | ✅ | GitHub App PEM private key |
| `GITHUB_WEBHOOK_SECRET` | ✅ | Webhook HMAC secret |
| `GITHUB_CLIENT_ID` | ✅ | OAuth client ID |
| `GITHUB_CLIENT_SECRET` | ✅ | OAuth client secret |
| `OPENAI_API_KEY` | ✅ | OpenAI API key |
| `ANTHROPIC_API_KEY` | ☑️ | Anthropic API key (if using Claude) |
| `AI_PROVIDER` | ☑️ | `openai` or `anthropic` (default: `openai`) |
| `AI_MODEL` | ☑️ | Model name (default: `gpt-4o`) |
| `DEBUG` | ☑️ | Enable debug mode (default: `false`) |

---

## Roadmap

- [ ] pgvector knowledge base — semantic search over past reviews
- [ ] Learning system — track accepted/ignored suggestions per repo
- [ ] Billing integration — usage metering per organization
- [ ] Slack / Teams notifications
- [ ] Custom rules engine — per-repo review configuration
- [ ] PR summary auto-comment on large diffs
- [ ] SaaS deployment (Railway + Vercel)

---

## Built With

This project was built as a portfolio demonstration of:

- **AI Engineering** — Multi-agent orchestration, LLM provider abstraction, structured JSON outputs, prompt engineering
- **Backend Engineering** — Async FastAPI, SQLAlchemy 2.0, Celery task queues, webhook handling at scale
- **System Design** — Event-driven architecture, separation of concerns, extensible agent pattern
- **Production Readiness** — Docker, CI/CD, monitoring, security, migrations, structured logging

---

## Author

**Sri** ([@srl500](https://github.com/SRL500))  
B.E. Artificial Intelligence & Data Science · SIES Graduate School of Technology  

---

## License

MIT License — see [LICENSE](LICENSE) for details.

---

<div align="center">

Built with Python, FastAPI, and 7 AI agents that never sleep.

</div>
