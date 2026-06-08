import json
import structlog
from fastapi import APIRouter, Request, HTTPException, BackgroundTasks
from app.core.security import verify_webhook_signature
from app.tasks.review_tasks import trigger_pr_review

log = structlog.get_logger()
router = APIRouter()

@router.post("/github")
async def github_webhook(
    request: Request,
    background_tasks: BackgroundTasks,
):
    # Read body once
    body = await request.body()

    # Validate signature
    signature = request.headers.get("X-Hub-Signature-256", "")
    if not verify_webhook_signature(body, signature):
        log.warning("Invalid webhook signature")
        raise HTTPException(status_code=403, detail="Invalid signature")

    try:
        payload = json.loads(body)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid JSON")

    event_type = request.headers.get("X-GitHub-Event", "")
    action = payload.get("action", "")
    log.info("Webhook received", evt=event_type, action=action)

    if event_type == "pull_request" and action in ["opened", "synchronize", "reopened"]:
        pr_data = payload["pull_request"]
        repo_data = payload["repository"]
        installation_id = payload.get("installation", {}).get("id")

        background_tasks.add_task(
            trigger_pr_review,
            pr_number=pr_data["number"],
            repo_full_name=repo_data["full_name"],
            head_sha=pr_data["head"]["sha"],
            installation_id=str(installation_id),
            pr_payload=pr_data,
        )
        log.info("Review queued", repo=repo_data["full_name"], pr=pr_data["number"])
        
    return {"status": "accepted"}