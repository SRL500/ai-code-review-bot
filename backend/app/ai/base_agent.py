import json
from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from typing import Any
from app.ai.providers.base import BaseLLMProvider
from app.ai.diff_processor import ProcessedDiff

@dataclass
class Finding:
    file_path: str
    line_number: int | None
    category: str
    severity: str  # critical, warning, suggestion
    title: str
    explanation: str
    suggested_fix: str | None
    confidence: float
    agent: str

@dataclass
class AgentResult:
    agent_name: str
    findings: list[Finding] = field(default_factory=list)
    error: str | None = None

class BaseAgent(ABC):
    def __init__(self, provider: BaseLLMProvider):
        self.provider = provider
    
    @property
    @abstractmethod
    def agent_name(self) -> str:
        pass
    
    @property
    @abstractmethod
    def system_prompt(self) -> str:
        pass
    
    async def review(self, diff: ProcessedDiff, pr_context: dict) -> AgentResult:
        try:
            user_prompt = self._build_user_prompt(diff, pr_context)
            response = await self.provider.complete(self.system_prompt, user_prompt)
            findings = self._parse_response(response.content)
            return AgentResult(agent_name=self.agent_name, findings=findings)
        except Exception as e:
            return AgentResult(agent_name=self.agent_name, error=str(e))
    
    def _build_user_prompt(self, diff: ProcessedDiff, pr_context: dict) -> str:
        files_text = ""
        for f in diff.files:
            files_text += f"\n### File: {f.filename} ({f.language})\n```diff\n{f.patch}\n```\n"
        
        return f"""
PR Title: {pr_context.get('title', 'N/A')}
PR Description: {pr_context.get('body', 'No description')}
Author: {pr_context.get('author', 'unknown')}

Changed Files ({len(diff.files)} files, +{diff.total_additions}/-{diff.total_deletions}):
{files_text}

Respond ONLY with valid JSON matching this schema:
{{
  "findings": [
    {{
      "file_path": "path/to/file.py",
      "line_number": 42,
      "category": "bug",
      "severity": "critical",
      "title": "Short title",
      "explanation": "Detailed explanation of the issue",
      "suggested_fix": "How to fix it (code snippet if applicable)",
      "confidence": 0.9
    }}
  ]
}}
"""
    
    def _parse_response(self, content: str) -> list[Finding]:
        data = json.loads(content)
        findings = []
        for f in data.get("findings", []):
            findings.append(Finding(
                file_path=f.get("file_path", "unknown"),
                line_number=f.get("line_number"),
                category=f.get("category", "general"),
                severity=f.get("severity", "suggestion"),
                title=f.get("title", "Issue found"),
                explanation=f.get("explanation", ""),
                suggested_fix=f.get("suggested_fix"),
                confidence=float(f.get("confidence", 0.8)),
                agent=self.agent_name,
            ))
        return findings