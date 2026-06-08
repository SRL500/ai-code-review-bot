import structlog
from github import GithubIntegration, Github, Auth
from app.config import settings

log = structlog.get_logger()

def get_installation_client(installation_id: str) -> Github:
    """Get authenticated GitHub client for an app installation."""
    integration = GithubIntegration(
        auth=Auth.AppAuth(
            app_id=int(settings.GITHUB_APP_ID),
            private_key=settings.GITHUB_APP_PRIVATE_KEY,
        )
    )
    installation_auth = integration.get_installation_auth(int(installation_id))
    return Github(auth=installation_auth)

class GitHubService:
    def __init__(self, installation_id: str):
        self.client = get_installation_client(installation_id)
    
    def get_pr_files(self, repo_full_name: str, pr_number: int) -> list[dict]:
        repo = self.client.get_repo(repo_full_name)
        pr = repo.get_pull(pr_number)
        return [
            {
                "filename": f.filename,
                "status": f.status,
                "additions": f.additions,
                "deletions": f.deletions,
                "patch": f.patch,
            }
            for f in pr.get_files()
        ]
    
    def get_pr_info(self, repo_full_name: str, pr_number: int) -> dict:
        repo = self.client.get_repo(repo_full_name)
        pr = repo.get_pull(pr_number)
        return {
            "title": pr.title,
            "body": pr.body or "",
            "author": pr.user.login,
            "head_sha": pr.head.sha,
        }
    
    def post_review(
        self,
        repo_full_name: str,
        pr_number: int,
        summary: str,
        comments: list[dict],
        recommendation: str,
    ) -> int:
        """Post review with inline comments to GitHub."""
        repo = self.client.get_repo(repo_full_name)
        pr = repo.get_pull(pr_number)
        commit = repo.get_commit(pr.head.sha)
        
        review = pr.create_review(
            commit=commit,
            body=summary,
            event=recommendation,  # APPROVE, REQUEST_CHANGES, or COMMENT
            comments=comments,
        )
        return review.id