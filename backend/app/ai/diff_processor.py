import re
from dataclasses import dataclass, field
from typing import Optional

IGNORED_EXTENSIONS = {
    ".png", ".jpg", ".jpeg", ".gif", ".svg", ".ico", ".pdf",
    ".zip", ".tar", ".gz", ".exe", ".dll", ".so", ".pyc",
    ".min.js", ".min.css", ".lock", ".sum",
}

IGNORED_PATHS = {
    "node_modules/", "vendor/", ".git/", "dist/", "build/",
    "__pycache__/", ".pytest_cache/", "coverage/",
}

MAX_DIFF_CHARS = 8000  # Per file chunk sent to AI

@dataclass
class FileDiff:
    filename: str
    status: str  # added, modified, removed
    additions: int
    deletions: int
    patch: str
    language: str = "unknown"

@dataclass 
class ProcessedDiff:
    files: list[FileDiff] = field(default_factory=list)
    total_additions: int = 0
    total_deletions: int = 0
    skipped_files: list[str] = field(default_factory=list)

class DiffProcessor:
    """Extracts, filters, and chunks diffs from GitHub PR files."""
    
    def process_pr_files(self, files: list[dict]) -> ProcessedDiff:
        result = ProcessedDiff()
        
        for file in files:
            filename = file.get("filename", "")
            
            if self._should_skip(filename):
                result.skipped_files.append(filename)
                continue
            
            patch = file.get("patch", "")
            if not patch:
                continue
            
            # Chunk if too large
            if len(patch) > MAX_DIFF_CHARS:
                patch = patch[:MAX_DIFF_CHARS] + "\n... [truncated for review]"
            
            diff = FileDiff(
                filename=filename,
                status=file.get("status", "modified"),
                additions=file.get("additions", 0),
                deletions=file.get("deletions", 0),
                patch=patch,
                language=self._detect_language(filename),
            )
            result.files.append(diff)
            result.total_additions += diff.additions
            result.total_deletions += diff.deletions
        
        return result
    
    def _should_skip(self, filename: str) -> bool:
        lower = filename.lower()
        for ext in IGNORED_EXTENSIONS:
            if lower.endswith(ext):
                return True
        for path in IGNORED_PATHS:
            if path in filename:
                return True
        return False
    
    def _detect_language(self, filename: str) -> str:
        ext_map = {
            ".py": "python", ".js": "javascript", ".ts": "typescript",
            ".jsx": "javascript", ".tsx": "typescript", ".java": "java",
            ".go": "go", ".rs": "rust", ".rb": "ruby", ".php": "php",
            ".cs": "csharp", ".cpp": "cpp", ".c": "c", ".sh": "bash",
            ".yaml": "yaml", ".yml": "yaml", ".json": "json",
            ".sql": "sql", ".html": "html", ".css": "css",
        }
        for ext, lang in ext_map.items():
            if filename.endswith(ext):
                return lang
        return "unknown"