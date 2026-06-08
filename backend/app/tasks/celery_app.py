from celery import Celery
from app.config import settings

celery_app = Celery(
    "code_review_bot",
    broker=settings.REDIS_URL,
    backend=settings.REDIS_URL,
)

celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    task_routes={
        "app.tasks.review_tasks.process_pr_review": {"queue": "reviews"},
    },
)