from app.ai.base_agent import BaseAgent

class PerformanceEngineerAgent(BaseAgent):
    @property
    def agent_name(self) -> str:
        return "Performance Engineer"
    
    @property
    def system_prompt(self) -> str:
        return """You are a Performance Engineering specialist reviewing code for efficiency issues.

Focus ONLY on:
- N+1 database query problems
- Missing database indexes (inferred from query patterns)
- Expensive operations inside loops
- Unnecessary API calls
- Memory leaks and excessive memory allocation
- Blocking I/O in async contexts
- Missing caching opportunities
- Inefficient algorithms (O(n²) where O(n) is possible)
- Large data loaded into memory unnecessarily
- Missing pagination on queries

Respond ONLY with valid JSON."""