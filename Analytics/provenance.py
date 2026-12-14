"""Small, dependency-free helpers for auditable analytics run artifacts."""

from __future__ import annotations

import hashlib
import os
import platform
from datetime import datetime, timezone
from pathlib import Path


ANALYTICS_ROOT = Path(__file__).resolve().parent
REPOSITORY_ROOT = ANALYTICS_ROOT.parent


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


def sha256_file(path: Path) -> str | None:
    if not path.exists():
        return None
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def git_revision() -> str | None:
    revision = os.getenv("GITHUB_SHA")
    if revision:
        return revision

    git_dir = REPOSITORY_ROOT / ".git"
    head_path = git_dir / "HEAD"
    if not head_path.exists():
        return None
    head = head_path.read_text(encoding="utf-8").strip()
    if not head.startswith("ref: "):
        return head or None
    reference = head.removeprefix("ref: ")
    reference_path = git_dir / reference
    if reference_path.exists():
        return reference_path.read_text(encoding="utf-8").strip()
    packed_refs = git_dir / "packed-refs"
    if packed_refs.exists():
        for line in packed_refs.read_text(encoding="utf-8").splitlines():
            if line and not line.startswith(("#", "^")):
                revision, packed_reference = line.split(" ", 1)
                if packed_reference == reference:
                    return revision
    return None


def collect_database_provenance(db) -> dict:
    """Capture the last import ledger without publishing its local source path."""
    table_check = db.query_to_df(
        "SELECT to_regclass('public.mp_import_runs')::text AS table_name"
    )
    if table_check.empty or not table_check.iloc[0]["table_name"]:
        return {"latest_moneypuck_import": None}

    latest_import = db.query_to_df(
        """
        SELECT to_jsonb(run) - 'source_root' AS import_run
        FROM mp_import_runs run
        ORDER BY import_id DESC
        LIMIT 1
        """
    )
    return {
        "latest_moneypuck_import": (
            latest_import.iloc[0]["import_run"] if not latest_import.empty else None
        )
    }


def collect_run_provenance(db=None) -> dict:
    provenance = {
        "generated_at": utc_now().isoformat(),
        "git_revision": git_revision(),
        "python": platform.python_version(),
        "platform": platform.platform(),
        "dependency_lock_sha256": sha256_file(ANALYTICS_ROOT / "requirements.txt"),
    }
    if db is not None:
        provenance["database"] = collect_database_provenance(db)
    return provenance
