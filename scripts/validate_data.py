"""Validate data/ by delegating directly to scripts/prove_invariants.py (single source of truth)."""
from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from prove_invariants import run_proofs

if __name__ == "__main__":
    sys.exit(1 if run_proofs(write_report=True, print_summary=True)["hard_error_count"] else 0)
