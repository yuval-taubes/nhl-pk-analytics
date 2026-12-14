import json
import tempfile
import unittest
from pathlib import Path

import pandas as pd

from artifact_io import write_json_atomic
from provenance import collect_database_provenance, collect_run_provenance, utc_now


class ProvenanceTests(unittest.TestCase):
    def test_run_provenance_has_reproducibility_fields(self):
        result = collect_run_provenance()

        self.assertRegex(result["dependency_lock_sha256"], r"^[a-f0-9]{64}$")
        self.assertIn("python", result)
        self.assertIn("generated_at", result)
        self.assertIsNotNone(utc_now().tzinfo)

    def test_atomic_writer_replaces_complete_json(self):
        with tempfile.TemporaryDirectory() as directory:
            destination = Path(directory) / "artifact.json"
            write_json_atomic(destination, {"complete": True})

            self.assertEqual({"complete": True}, json.loads(destination.read_text(encoding="utf-8")))
            self.assertFalse(destination.with_suffix(".json.tmp").exists())

    def test_legacy_database_without_import_table_is_supported(self):
        class LegacyDatabase:
            def query_to_df(self, _query):
                return pd.DataFrame([{"table_name": None}])

        self.assertEqual(
            {"latest_moneypuck_import": None},
            collect_database_provenance(LegacyDatabase()),
        )


if __name__ == "__main__":
    unittest.main()
