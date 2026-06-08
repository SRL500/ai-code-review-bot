import asyncio
import time
from datetime import datetime
import structlog

from app.tasks.celery_app import celery_app
from app.ai.diff_processor import DiffProcessor
from app.ai.orchestrator import ReviewOrchestrator
from app.services.github_service import GitHubService
from app.services.comment_publisher import CommentPublisher

log = structlog.get_logger()

def trigger_pr_review(
    pr_number: int,
    repo_full_name: str,
    head_sha: str,
    installation_id: str,
    pr_payload: dict,
):
    """Called from webhook handler — queues the Celery task."""
    process_pr_review.delay(
        pr_number=pr_number,
        repo_full_name=repo_full_name,
        head_sha=head_sha,
        installation_id=installation_id,
        pr_payload=pr_payload,
    )

@celery_app.task(name="app.tasks.review_tasks.process_pr_review", bind=True, max_retries=3)
def process_pr_review(
    self,
    pr_number: int,
    repo_full_name: str,
    head_sha: str,
    installation_id: str,
    pr_payload: dict,
):
    """Main Celery task: fetch diff → run agents → post review."""
    start = time.time()
    log.info("Processing PR review", repo=repo_full_name, pr=pr_number)
    
    try:
        github_svc = GitHubService(installation_id=installation_id)
        
        # 1. Fetch files
        files = github_svc.get_pr_files(repo_full_name, pr_number)
        pr_info = github_svc.get_pr_info(repo_full_name, pr_number)
        
        # 2. Process diff
        processor = DiffProcessor()
        processed_diff = processor.process_pr_files(files)
        
        if not processed_diff.files:
            log.info("No reviewable files found", repo=repo_full_name, pr=pr_number)
            return
        
        # 3. Run agents (sync wrapper for async)
        orchestrator = ReviewOrchestrator()
        agent_results = asyncio.run(orchestrator.run(processed_diff, pr_info))
        merged_findings = orchestrator.merge_findings(agent_results)
        summary = orchestrator.generate_summary(merged_findings, pr_info)
        
        # 4. Publish comments
        publisher = CommentPublisher(github_svc)
        publisher.publish(repo_full_name, pr_number, merged_findings, summary)
        
        duration = time.time() - start
        log.info(
            "Review complete",
            repo=repo_full_name,
            pr=pr_number,
            findings=len(merged_findings),
            duration=f"{duration:.1f}s"
        )
        
    except Exception as exc:
        log.error("Review failed", error=str(exc), repo=repo_full_name, pr=pr_number)
        raise self.retry(exc=exc, countdown=60)