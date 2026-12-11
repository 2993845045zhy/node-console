"""Reset the local Node password and invalidate existing sessions."""
import getpass
import json
import os
import secrets
import tempfile
from werkzeug.security import generate_password_hash
from .config import config_path, load_config

def main():
    path = config_path()
    load_config()
    data = json.loads(path.read_text())
    password = getpass.getpass("New Node password (at least 12 characters): ")
    if len(password) < 12 or password != getpass.getpass("Confirm password: "):
        raise SystemExit("Passwords must match and contain at least 12 characters.")
    data["password_hash"] = generate_password_hash(password)
    data["secret_key"] = secrets.token_urlsafe(48)
    with tempfile.NamedTemporaryFile(mode="w", dir=path.parent, delete=False) as output:
        if os.name != "nt":
            os.fchmod(output.fileno(), 0o600)
        json.dump(data, output, indent=2)
        output.write("\n")
        name = output.name
    os.replace(name, path)
    print("Password and session secret updated. Restart the Node dashboard process.")

if __name__ == "__main__":
    main()
