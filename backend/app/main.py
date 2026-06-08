import structlog
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from contextlib import asynccontextmanager
from prometheus_fastapi_instrumentator import Instrumentator

from app.core.logging import setup_logging
from app.db.session import engine
from app.db.base import Base

setup_logging()
log = structlog.get_logger()

@asynccontextmanager
async def lifespan(app: FastAPI):
    log.info("Starting AI Code Review Bot")
    try:
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
        log.info("Database tables ready")
    except Exception as e:
        log.error("DB init failed", error=str(e))
    yield
    log.info("Shutting down")
    await engine.dispose()

app = FastAPI(
    title="AI Code Review Bot",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global error handler so 500s show the real error in logs
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    log.error("Unhandled exception", error=str(exc), path=str(request.url))
    return JSONResponse(status_code=500, content={"detail": str(exc)})

# Import routes AFTER app is created
from app.api.routes import webhooks, repositories, pull_requests, reviews, analytics, auth, health

app.include_router(webhooks.router, prefix="/webhooks", tags=["Webhooks"])
app.include_router(auth.router, prefix="/auth", tags=["Auth"])
app.include_router(repositories.router, prefix="/repositories", tags=["Repositories"])
app.include_router(pull_requests.router, prefix="/pull-requests", tags=["Pull Requests"])
app.include_router(reviews.router, prefix="/reviews", tags=["Reviews"])
app.include_router(analytics.router, prefix="/analytics", tags=["Analytics"])
app.include_router(health.router, tags=["Health"])

Instrumentator().instrument(app).expose(app)