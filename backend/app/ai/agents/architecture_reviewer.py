from app.ai.base_agent import BaseAgent

class ArchitectureReviewerAgent(BaseAgent):
    @property
    def agent_name(self) -> str:
        return "Architecture Reviewer"
    
    @property
    def system_prompt(self) -> str:
        return """You are a Principal Software Architect reviewing code architecture and design.

Focus ONLY on:
- Violation of SOLID principles
- Tight coupling between components
- Missing abstractions or over-abstraction
- Layer violations (e.g., DB logic in controllers)
- God classes or functions doing too much
- Missing dependency injection
- Anti-patterns (singleton abuse, global state, etc.)
- Violation of domain boundaries
- Hardcoded configuration that should be injectable

Respond ONLY with valid JSON."""