import re
import unittest
from unittest.mock import patch

from werkzeug.security import generate_password_hash
from node_console.server import create_app


class ServerTest(unittest.TestCase):
    def setUp(self):
        self.config = dict(
            secret_key="test-only-" + "a" * 64, password_hash=generate_password_hash("test password 123"),
            port=31800, metrics_port=31801, model_port=31802, public_url="https://node.example.ts.net",
            ssh_user="developer", cockpit_url="", netdata_url="", model_remote_url="",
            model_unit="local-model.service", model_api_key="test-internal-key", strata_enabled=False,
        )
        with patch("node_console.server.IS_WINDOWS", False):
            self.app = create_app(self.config)
        self.app.testing = True
        self.client = self.app.test_client()
        self.origin = "http://127.0.0.1:31800"
        self.headers = {"Origin": self.origin, "X-Workstation-Action": "1"}

    def request(self, method, path, **kwargs):
        return self.client.open(path, method=method, base_url=self.origin, **kwargs)

    def login(self):
        html = self.request("GET", "/login").get_data(as_text=True)
        csrf = re.search(r'name="csrf" value="([^"]+)"', html).group(1)
        response = self.request("POST", "/login", data={"csrf": csrf, "password": "test password 123"},
                                headers={"Origin": self.origin})
        self.assertEqual(response.status_code, 302)

    def test_requires_authentication(self):
        for path in ("/api/telemetry", "/api/workstation/services", "/config.js",
                     "/api/workstation/strata/ui/metrics"):
            self.assertEqual(self.request("GET", path).status_code, 401)
        self.assertEqual(self.request("GET", "/").status_code, 302)
        self.assertEqual(self.client.get("/", base_url="http://unexpected.example").status_code, 400)

    def test_login_csrf_and_logout(self):
        self.assertEqual(self.request("POST", "/login", data={"password": "test password 123"}).status_code, 403)
        self.login()
        self.assertEqual(self.request("GET", "/").status_code, 200)
        self.assertNotIn("test-internal-key", self.request("GET", "/config.js").get_data(as_text=True))
        self.assertEqual(self.request("POST", "/api/logout", json={}).status_code, 403)
        self.assertEqual(self.request("POST", "/api/logout", headers=self.headers, json={}).status_code, 200)
        self.assertEqual(self.request("GET", "/api/telemetry").status_code, 401)

    def test_service_allowlist_and_origin(self):
        self.login()
        with patch("node_console.server.run_systemctl") as run:
            self.assertEqual(self.request("POST", "/api/workstation/services", headers=self.headers,
                 json={"service": "arbitrary.service", "action": "restart"}).status_code, 400)
            self.assertEqual(self.request("POST", "/api/workstation/services", headers=self.headers,
                 json={"service": "netdata", "action": "restart"}).status_code, 403)
            self.assertEqual(self.request("POST", "/api/workstation/services", headers={"Origin":"https://other.example"},
                 json={"service": "model", "action": "restart"}).status_code, 403)
            run.assert_not_called()
            run.side_effect = [(0, "LoadState=loaded\nActiveState=inactive\n"), (0, "")]
            response = self.request("POST", "/api/workstation/services", headers=self.headers,
                 json={"service": "model", "action": "start"})
            self.assertEqual(response.status_code, 202)
            run.assert_called_with("--user", ["--job-mode=fail", "--no-block", "--no-ask-password", "start", "local-model.service"])

    def test_strata_routes_are_narrow(self):
        self.login()
        self.assertEqual(self.request("GET", "/api/workstation/strata/ui/unknown").status_code, 404)
        self.assertEqual(self.request("POST", "/api/workstation/strata/ui/v1/chat/completions",
                                      headers=self.headers, json={}).status_code, 404)
        self.assertEqual(self.request("POST", "/api/workstation/strata/ui/config", json={}).status_code, 403)
        self.assertEqual(self.request("GET", "/api/workstation/strata/ui/metrics").status_code, 503)
        with self.request("GET", "/api/workstation/strata/ui/web/sprite.svg") as response:
            self.assertEqual(response.status_code, 200)

    def test_windows_task_route(self):
        config = {**self.config, "windows_model_task": "LocalModel"}
        with patch("node_console.server.IS_WINDOWS", True):
            self.app = create_app(config)
        self.app.testing = True
        self.client = self.app.test_client()
        self.login()
        with patch("node_console.server.windows_task_info", return_value=("inactive","123")) as info, \
                patch("node_console.server.windows_task_action", return_value=True) as action:
            r = self.request("POST", "/api/workstation/services", headers=self.headers,
                             json={"service":"model","action":"start"})
            self.assertEqual(r.status_code, 202)
            info.assert_called_once_with("LocalModel")
            action.assert_called_once_with("LocalModel","start")
            self.assertEqual(self.request("POST", "/api/workstation/services", headers=self.headers,
                json={"service":"netdata","action":"restart"}).status_code,403)

    def test_remote_cookie_secure(self):
        remote = self.config["public_url"]
        page = self.client.get("/login", base_url=remote)
        self.assertIn("Secure", page.headers.get("Set-Cookie", ""))
        self.assertIn("SameSite=Strict", page.headers.get("Set-Cookie", ""))


if __name__ == "__main__":
    unittest.main()
