"""Run the analytics test suite and reject unexpected skips."""

from __future__ import annotations

import sys
import unittest
from pathlib import Path


def main() -> int:
    analytics_root = Path(__file__).resolve().parent
    sys.path.insert(0, str(analytics_root))

    suite = unittest.defaultTestLoader.discover(str(analytics_root / "tests"))
    result = unittest.TextTestRunner(verbosity=2).run(suite)

    if result.skipped:
        print("\nUnexpected skipped tests:", file=sys.stderr)
        for test, reason in result.skipped:
            print(f"- {test}: {reason}", file=sys.stderr)
        return 1

    return 0 if result.wasSuccessful() else 1


if __name__ == "__main__":
    raise SystemExit(main())
