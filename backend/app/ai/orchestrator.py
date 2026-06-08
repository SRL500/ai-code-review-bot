import asyncio
import structlog
from app.ai.base_agent import AgentResult, Finding
from app.ai.agents.bug_hunter import BugHunterAgent
from app.ai.agents.security_auditor import SecurityAuditorAgent
from app.ai.agents.performance_engineer import PerformanceEngineerAgent
from app.ai.agents.architecture_reviewer import ArchitectureReviewerAgent
from app.ai.agents.code_quality_expert import CodeQualityExpertAgent
from app.ai.agents.documentation_reviewer import DocumentationReviewerAgent
from app.ai.agents.test_coverage_reviewer import TestCoverageReviewerAgent
from app.ai.diff_processor import ProcessedDiff
from app.ai.providers.openai_provider import OpenAIProvider
from app.ai.providers.anthropic_provider import AnthropicProvider
from app.config import settings

log = structlog.get_logger()

class ReviewOrchestrator:
    """Runs all agents in parallel and merges findings."""
    
    def __init__(self):
        provider = (
            AnthropicProvider() if settings.AI_PROVIDER == "anthropic"
            else OpenAIProvider()
        )
        self.agents = [
            BugHunterAgent(provider),
            SecurityAuditorAgent(provider),
            PerformanceEngineerAgent(provider),
            ArchitectureReviewerAgent(provider),
            CodeQualityExpertAgent(provider),
            DocumentationReviewerAgent(provider),
            TestCoverageReviewerAgent(provider),
        ]
    
    async def run(self, diff: ProcessedDiff, pr_context: dict) -> list[AgentResult]:
        log.info("Starting multi-agent review", agents=len(self.agents))
        
        # Run all agents in parallel
        tasks = [agent.review(diff, pr_context) for agent in self.agents]
        results = await asyncio.gather(*tasks, return_exceptions=True)
        
        agent_results = []
        for r in results:
            if isinstance(r, Exception):
                log.error("Agent failed", error=str(r))
            else:
                agent_results.append(r)
                log.info("Agent completed", agent=r.agent_name, findings=len(r.findings))
        
        return agent_results
    
    def merge_findings(self, agent_results: list[AgentResult]) -> list[Finding]:
        """Merge and deduplicate findings from all agents."""
        all_findings = []
        seen = set()
        
        for result in agent_results:
            for finding in result.findings:
                # Simple dedup by file + line + category
                key = (finding.file_path, finding.line_number, finding.category)
                if key not in seen:
                    seen.add(key)
                    all_findings.append(finding)
        
        # Sort: critical first, then by confidence
        severity_order = {"critical": 0, "warning": 1, "suggestion": 2}
        all_findings.sort(key=lambda f: (severity_order.get(f.severity, 3), -f.confidence))
        
        return all_findings
    
    def generate_summary(self, findings: list[Finding], pr_context: dict) -> dict:
        critical = sum(1 for f in findings if f.severity == "critical")
        warnings = sum(1 for f in findings if f.severity == "warning")
        suggestions = sum(1 for f in findings if f.severity == "suggestion")
        
        recommendation = "APPROVE"
        if critical > 0:
            recommendation = "REQUEST_CHANGES"
        elif warnings > 2:
            recommendation = "REQUEST_CHANGES"
        elif warnings > 0:
            recommendation = "COMMENT"
        
        top_findings = [
            f"[{f.severity.upper()}] {f.file_path}: {f.title}"
            for f in findings[:5]
        ]
        
        return {
            "recommendation": recommendation,
            "critical_count": critical,
            "warning_count": warnings,
            "suggestion_count": suggestions,
            "top_findings": top_findings,
            "summary_text": (
                f"AI Review found {critical} critical issue(s), "
                f"{warnings} warning(s), and {suggestions} suggestion(s)."
            ),
        }