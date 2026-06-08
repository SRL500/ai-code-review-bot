import pytest
from app.ai.diff_processor import DiffProcessor

def test_skips_binary_files():
    processor = DiffProcessor()
    files = [{"filename": "image.png", "patch": "...", "additions": 1, "deletions": 0, "status": "added"}]
    result = processor.process_pr_files(files)
    assert len(result.files) == 0
    assert "image.png" in result.skipped_files

def test_processes_python_file():
    processor = DiffProcessor()
    files = [{
        "filename": "app/main.py",
        "patch": "@@ -1,3 +1,5 @@\n+import os\n+\n def main():\n     pass",
        "additions": 2, "deletions": 0, "status": "modified"
    }]
    result = processor.process_pr_files(files)
    assert len(result.files) == 1
    assert result.files[0].language == "python"

def test_truncates_large_diffs():
    processor = DiffProcessor()
    big_patch = "+" + "x" * 10000
    files = [{"filename": "big.py", "patch": big_patch, "additions": 1, "deletions": 0, "status": "modified"}]
    result = processor.process_pr_files(files)
    assert len(result.files[0].patch) <= 8100  # 8000 + truncation message

def test_skips_node_modules():
    processor = DiffProcessor()
    files = [{"filename": "node_modules/lodash/index.js", "patch": "+code", "additions": 1, "deletions": 0, "status": "added"}]
    result = processor.process_pr_files(files)
    assert len(result.files) == 0