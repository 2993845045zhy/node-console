"""Exercise the real host telemetry adapter on each CI platform."""
import importlib
import json
import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
from werkzeug.security import generate_password_hash

class TelemetryTest(unittest.TestCase):
    def test_platform_snapshot(self):
        with tempfile.TemporaryDirectory() as temporary:
            path = Path(temporary) / "config.json"
            data = dict(secret_key="test-" + "x"*64, password_hash=generate_password_hash("fixture password"),
                        port=31800, metrics_port=31801, model_port=31802, ssh_user="test-user",
                        public_url="", model_unit="", windows_model_task="", strata_enabled=False)
            path.write_text(json.dumps(data))
            if os.name != "nt":
                path.chmod(0o600)
            with patch.dict(os.environ, {"NODE_CONFIG":str(path)}):
                metrics = importlib.import_module("node_console.metrics")
                snapshot = metrics.collect()
            self.assertTrue(snapshot["host"]["name"])
            self.assertEqual(snapshot["host"]["platform"],"windows" if os.name=="nt" else "linux")
            self.assertTrue(snapshot["ram"]["total"] > 0)
            self.assertTrue(any(d.get("system") and d.get("mounted") for d in snapshot["disks"]))
            json.dumps(snapshot, allow_nan=False)
