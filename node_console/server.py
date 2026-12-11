"""Authenticated, loopback-only dashboard with a narrow service control API."""
import functools
import http.client
import json
import secrets
import subprocess
import threading
import time
from pathlib import Path
from urllib.parse import urlencode, urlsplit

from flask import Flask, Response, abort, jsonify, redirect, render_template_string, request, send_from_directory, session
from flask.sessions import SecureCookieSessionInterface
from werkzeug.security import check_password_hash
from .config import load_config
from .platform_tools import IS_WINDOWS, WINDOWS_METRICS, windows_task_info, windows_task_action

STATIC = Path(__file__).resolve().parent.parent / "static"
VERBS = ("start", "stop", "restart")
STRATA_GET = frozenset({"health", "metrics", "settings", "config", "mcp", "v1/models", "models", "status", "v1/status", "api/requests", "v1/telemetry", "props", "slots", "api/expert-heat"})
STRATA_POST = frozenset({"settings", "config", "load", "unload"})
MAX_UPSTREAM = 8 * 1024 * 1024
LOGIN = """<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Node · 登录</title><link rel="stylesheet" href="/login.css">
<body><main><div class="brand">Node</div><h1>工作站控制台</h1>
<p>输入本机管理员设置的密码。</p><form method="post">
<input type="hidden" name="csrf" value="{{ csrf }}">
<label for="password">密码</label><input id="password" name="password" type="password" autocomplete="current-password" required autofocus maxlength="1024">
{% if error %}<p role="alert">{{ error }}</p>{% endif %}<button>登录</button>
</form></main></body></html>"""
INDEX = """<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Node</title><link rel="stylesheet" href="/assets/app.css">
<script defer src="/config.js"></script><script defer src="/assets/app.js"></script>
<body><noscript>Node 需要 JavaScript。</noscript></body></html>"""


def run_systemctl(scope, arguments):
    try:
        result = subprocess.run(
            ["/usr/bin/systemctl", scope, *arguments],
            capture_output=True, text=True, timeout=6, check=False,
        )
        return result.returncode, result.stdout
    except (OSError, subprocess.SubprocessError):
        return 1, ""


def local_http(port, path, *, method="GET", body=None, token="", timeout=4):
    headers = {"Accept": "application/json"}
    if token:
        headers["Authorization"] = "Bearer " + token
    if body is not None:
        headers["Content-Type"] = "application/json"
    connection = http.client.HTTPConnection("127.0.0.1", port, timeout=timeout)
    try:
        connection.request(method, path, body=body, headers=headers)
        reply = connection.getresponse()
        content = reply.read(MAX_UPSTREAM + 1)
        if len(content) > MAX_UPSTREAM:
            raise ValueError("Response too large")
        return reply.status, content, reply.getheader("Content-Type", "application/json")
    finally:
        connection.close()


def read_local_json(port, path, token=""):
    try:
        status, body, _ = local_http(port, path, token=token)
        return json.loads(body) if status == 200 else None
    except (OSError, ValueError, http.client.HTTPException):
        return None


class LocalSessionInterface(SecureCookieSessionInterface):
    def get_cookie_secure(self, app):
        # TLS is terminated by Tailscale Serve. Its configured hostname uses Secure cookies.
        return request.host.split(":")[0] not in ("127.0.0.1", "localhost")


def create_app(config=None):
    config = config or load_config()
    app = Flask(__name__, static_folder=None)
    public_host = urlsplit(config["public_url"]).hostname if config["public_url"] else ""
    local_origins = {f"http://127.0.0.1:{config['port']}", f"http://localhost:{config['port']}"}
    allowed_origins = local_origins | ({config["public_url"]} if public_host else set())
    allowed_hosts = {urlsplit(origin).netloc for origin in allowed_origins}
    app.config.update(SECRET_KEY=config["secret_key"], SESSION_COOKIE_NAME="node_session",
                      SESSION_COOKIE_HTTPONLY=True, SESSION_COOKIE_SAMESITE="Strict",
                      MAX_CONTENT_LENGTH=256 * 1024, PERMANENT_SESSION_LIFETIME=12 * 3600)
    app.session_interface = LocalSessionInterface()
    login_lock = threading.Lock()
    failures = []
    units = {
        "model": ("--user", config["model_unit"]),
        "metrics": ("--user", "node-console-metrics.service"),
        "netdata": ("--system", "netdata.service"),
        "cockpit": ("--system", "cockpit.socket"),
    }

    if IS_WINDOWS:
        units = {
            "model": ("--task", config.get("windows_model_task","")),
            "metrics": ("--task", WINDOWS_METRICS),
            "netdata": ("--system", ""),
            "cockpit": ("--system", ""),
        }

    @app.before_request
    def trusted_host():
        if request.host not in allowed_hosts:
            abort(400)

    @app.after_request
    def security_headers(response):
        response.headers["Cache-Control"] = "no-store, private"
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Referrer-Policy"] = "no-referrer"
        response.headers["Content-Security-Policy"] = (
            "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; "
            "font-src 'self' data:; img-src 'self' data: blob:; connect-src 'self'; "
            "frame-src 'none'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'"
        )
        return response

    def authenticated(function):
        @functools.wraps(function)
        def wrapper(*args, **kwargs):
            if session.get("authenticated") is not True:
                if request.path.startswith("/api/") or request.path == "/config.js":
                    return jsonify(error="Authentication required"), 401
                return redirect("/login")
            return function(*args, **kwargs)
        return wrapper

    def valid_origin():
        # Validate both host and scheme. The browser sees HTTPS for the configured Tailnet origin.
        matching = {origin for origin in allowed_origins if urlsplit(origin).netloc == request.host}
        return request.headers.get("Origin") in matching

    def require_action():
        if (not valid_origin() or request.headers.get("X-Workstation-Action") != "1"
                or request.mimetype != "application/json"):
            abort(403)

    @app.get("/")
    @authenticated
    def index():
        return render_template_string(INDEX)

    @app.route("/login", methods=["GET", "POST"])
    def login():
        if session.get("authenticated"):
            return redirect("/")
        if request.method == "GET":
            session["login_csrf"] = secrets.token_urlsafe(32)
            return render_template_string(LOGIN, csrf=session["login_csrf"], error="")
        supplied = request.form.get("csrf", "")
        expected = session.get("login_csrf", "")
        if not valid_origin() or not expected or not secrets.compare_digest(supplied, expected):
            abort(403)
        with login_lock:
            now = time.monotonic()
            failures[:] = [stamp for stamp in failures if now - stamp < 60]
            if len(failures) >= 8:
                return render_template_string(LOGIN, csrf=expected, error="尝试过多，请稍后重试"), 429
            password = request.form.get("password", "")
            if len(password) > 1024 or not check_password_hash(config["password_hash"], password):
                failures.append(now)
                return render_template_string(LOGIN, csrf=expected, error="密码不正确"), 401
            failures.clear()
        session.clear()
        session["authenticated"] = True
        session.permanent = True
        return redirect("/")

    @app.get("/login.css")
    def login_css():
        return send_from_directory(STATIC, "login.css")

    @app.get("/login-font")
    def login_font():
        return send_from_directory(STATIC / "strata" / "fonts", "outfit-latin-wght.woff2", mimetype="font/woff2")

    @app.post("/api/logout")
    @authenticated
    def logout():
        require_action()
        session.clear()
        return jsonify(ok=True)

    @app.get("/config.js")
    @authenticated
    def browser_config():
        value = {
            "publicUrl": config["public_url"] + "/" if config["public_url"] else "",
            "tailnetHost": public_host, "sshUser": config["ssh_user"],
            "modelPort": config["model_port"], "modelRemoteUrl": config["model_remote_url"],
            "cockpitUrl": config["cockpit_url"], "netdataUrl": config["netdata_url"],
            "strataEnabled": config["strata_enabled"], "platform": "windows" if IS_WINDOWS else "linux",
        }
        return Response("window.NODE_CONFIG = " + json.dumps(value) + ";", mimetype="application/javascript")

    @app.get("/assets/<filename>")
    @authenticated
    def asset(filename):
        if filename not in ("app.js", "app.css"):
            abort(404)
        return send_from_directory(STATIC, filename)

    @app.get("/api/telemetry")
    @authenticated
    def telemetry():
        data = read_local_json(config["metrics_port"], "/snapshot")
        return jsonify(data) if data and data.get("updated") else (jsonify(error="Telemetry unavailable"), 503)

    def describe(identifier, scope, unit):
        if not unit:
            if identifier == "model":
                ready = read_local_json(config["model_port"], "/v1/models", config["model_api_key"])
                return dict(id=identifier, state="active" if ready is not None else "unconfigured",
                            actions=[], health={"loaded": True} if ready is not None else None)
            return dict(id=identifier, state="unconfigured", actions=[], health=None)
        if scope == "--task":
            state, instance = windows_task_info(unit)
            loaded = state in ("active", "inactive")
            props = {"InvocationID": instance}
        else:
            _, output = run_systemctl(scope, ["show", unit, "-p", "LoadState", "-p", "ActiveState",
                                              "-p", "Result", "-p", "ExecMainStatus", "-p", "InvocationID"])
            props = dict(line.split("=", 1) for line in output.splitlines() if "=" in line)
            loaded = props.get("LoadState") == "loaded"
            state = props.get("ActiveState", "unknown") if loaded else "unconfigured"
        health = None
        if identifier == "model" and state == "active":
            route = "/health" if config["strata_enabled"] else "/v1/models"
            record = read_local_json(config["model_port"], route, config["model_api_key"])
            if isinstance(record, dict):
                health = {"loaded": record.get("loaded") is True} if config["strata_enabled"] else {"loaded": True}
        return dict(id=identifier, state=state, result=props.get("Result"), exit=props.get("ExecMainStatus"),
                    instance=props.get("InvocationID"), health=health,
                    actions=list(VERBS) if loaded and scope in ("--user","--task") else [])

    @app.route("/api/workstation/services", methods=["GET", "POST"])
    @authenticated
    def services():
        if request.method == "GET":
            return jsonify(services=[describe(key, *unit) for key, unit in units.items()])
        require_action()
        payload = request.get_json(silent=True)
        if not isinstance(payload, dict):
            return jsonify(error="Invalid request"), 400
        key, verb = payload.get("service"), payload.get("action")
        if not isinstance(key, str) or key not in units or verb not in VERBS:
            return jsonify(error="Invalid service or action"), 400
        scope, unit = units[key]
        if scope not in ("--user","--task") or not unit or verb not in describe(key, scope, unit)["actions"]:
            return jsonify(error="Service is read-only or unconfigured"), 403
        if scope == "--task":
            code = 0 if windows_task_action(unit, verb) else 1
        else:
            code, _ = run_systemctl(scope, ["--job-mode=fail", "--no-block", "--no-ask-password", verb, unit])
        return (jsonify(accepted=True), 202) if code == 0 else (jsonify(error="Service manager rejected request"), 503)

    @app.route("/api/workstation/strata/ui/<path:route>", methods=["GET", "POST"])
    @authenticated
    def strata(route):
        if request.method == "GET":
            relative = route[4:] if route.startswith("web/") else route if route.startswith("fonts/") else ""
            if relative and Path(relative).suffix in {".js", ".css", ".json", ".svg", ".woff2"}:
                return send_from_directory(STATIC / "strata", relative)
        permitted = STRATA_GET if request.method == "GET" else STRATA_POST
        if route not in permitted:
            abort(404)
        if request.method == "POST":
            if not valid_origin() or request.mimetype != "application/json":
                abort(403)
        if not config["strata_enabled"]:
            return jsonify(error={"message": "Strata integration is disabled"}), 503
        try:
            query = urlencode(list(request.args.items(multi=True)))
            status, body, _ = local_http(
                config["model_port"], "/" + route + ("?" + query if query else ""),
                method=request.method, body=request.get_data() if request.method == "POST" else None,
                token=config["model_api_key"], timeout=20,
            )
            # The native model integration expects JSON, never an upstream HTML document.
            data = json.loads(body)
            return jsonify(data), status
        except (OSError, ValueError, http.client.HTTPException):
            return jsonify(error={"message": "Strata API unavailable"}), 503

    return app


def main():
    from waitress import serve
    config = load_config()
    serve(create_app(config), host="127.0.0.1", port=config["port"], threads=8,
          max_request_body_size=256 * 1024, channel_timeout=60)


if __name__ == "__main__":
    main()
