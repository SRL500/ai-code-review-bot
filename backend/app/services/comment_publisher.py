import structlog
from app.ai.base_agent import Finding
from app.services.github_service import GitHubService

log = structlog.get_logger()

SEVERITY_EMOJI = {
    "critical": "🚨",
    "warning": "⚠️",
    "suggestion": "💡",
}

CATEGORY_EMOJI = {
    "bug": "🐛",
    "security": "🔐",
    "performance": "⚡",
    "architecture": "🏗️",
    "maintainability": "🔧",
    "documentation": "📝",
    "testing": "🧪",
}

def format_comment_body(finding: Finding) -> str:
    sev = SEVERITY_EMOJI.get(finding.severity, "ℹ️")
    cat = CATEGORY_EMOJI.get(finding.category, "💬")
    
    body = f"""{sev} **{finding.severity.upper()}** {cat} **{finding.category.title()}** — *{finding.agent}*

**{finding.title}**

{finding.explanation}
"""
    if finding.suggested_fix:
        body += f"\n**Suggested Fix:**\n```\n{finding.suggested_fix}\n```\n"
    
    body += f"\n*Confidence: {int(finding.confidence * 100)}%*"
    return body

def format_summary(summary: dict) -> str:
    rec_emoji = {"APPROVE": "✅", "REQUEST_CHANGES": "❌", "COMMENT": "💬"}
    emoji = rec_emoji.get(summary["recommendation"], "💬")
    
    top = "\n".join(f"- {f}" for f in summary["top_findings"])
    
    return f"""## {emoji} AI Code Review Summary

{summary['summary_text']}

| Severity | Count |
|----------|-------|
| 🚨 Critical | {summary['critical_count']} |
| ⚠️ Warning | {summary['warning_count']} |
| 💡 Suggestion | {summary['suggestion_count']} |

### Top Findings
{top}

---
*Reviewed by AI Code Review Bot · [Dashboard](https://your-app.com)*
"""

class CommentPublisher:
    def __init__(self, github_service: GitHubService):
        self.github = github_service
    
    def publish(
        self,
        repo_full_name: str,
        pr_number: int,
        findings: list[Finding],
        summary: dict,
    ) -> int | None:
        try:
            comments = []
            for f in findings:
                if f.line_number:
                    comments.append({
                        "path": f.file_path,
                        "line": f.line_number,
                        "body": format_comment_body(f),
                    })
            
            review_id = self.github.post_review(
                repo_full_name=repo_full_name,
                pr_number=pr_number,
                summary=format_summary(summary),
                comments=comments,
                recommendation=summary["recommendation"],
            )
            log.info("Review posted", review_id=review_id, comments=len(comments))
            return review_id
        except Exception as e:
            log.error("Failed to post review", error=str(e))
            return None