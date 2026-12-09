#!/usr/bin/env bash
# Sync the statistics panel (stats/) from the repo checkout into /opt/qardu-panel and restart it.
# Usage: sudo bash deploy/scripts/deploy-panel.sh      (run from the repo checkout, after git pull)
#
# Never touches the live data: data/ (SQLite, credentials, backups), web/img/uploads and
# web/img/avatars are excluded from the sync. First run creates the service user, directories and
# systemd unit; it does NOT create accounts or copy a database (see deploy/README.md section 6).
set -euo pipefail

REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
SRC="$REPO_DIR/stats"
DEST=/opt/qardu-panel
SVC_USER=qardu-panel

[ "$(id -u)" -eq 0 ] || { echo "Run with sudo." >&2; exit 1; }
[ -f "$SRC/server.py" ] || { echo "Missing $SRC/server.py" >&2; exit 1; }
# Same interpreter as the portal (python3.14, see install-python.sh). The panel needs Python >= 3.9,
# so Ubuntu 20.04's system python3 (3.8) is not enough.
PYTHON=${PYTHON:-python3.14}
for tool in "$PYTHON" rsync curl; do command -v "$tool" >/dev/null || { echo "Missing: $tool (run deploy/scripts/install-python.sh for Python)" >&2; exit 1; }; done
PYTHON_BIN=$(readlink -f "$(command -v "$PYTHON")")
"$PYTHON_BIN" -c 'import sys; sys.exit(sys.version_info < (3, 9))' || { echo "$PYTHON_BIN is older than Python 3.9" >&2; exit 1; }

id "$SVC_USER" >/dev/null 2>&1 || useradd -r -s /usr/sbin/nologin "$SVC_USER"
install -d -o "$SVC_USER" -g "$SVC_USER" -m 755 "$DEST"
install -d -o "$SVC_USER" -g "$SVC_USER" -m 700 "$DEST/data"
install -d -o "$SVC_USER" -g "$SVC_USER" -m 755 "$DEST/web/img/uploads" "$DEST/web/img/avatars"

echo "== sync code (data and uploads are excluded)"
rsync -a --delete \
    --exclude 'data/' --exclude 'web/img/uploads/' --exclude 'web/img/avatars/' \
    --exclude '.venv/' --exclude '__pycache__/' --exclude '.git/' --exclude '.playwright-mcp/' \
    --exclude 'credentials.txt' --exclude '*.db' \
    "$SRC"/ "$DEST"/
chown -R "$SVC_USER:$SVC_USER" "$DEST"
chmod 700 "$DEST/data"

runuser -u "$SVC_USER" -- "$PYTHON_BIN" -c 'import sys' 2>/dev/null \
    || { echo "User $SVC_USER cannot run $PYTHON_BIN (is it under /root?); re-run install-python.sh." >&2; exit 1; }
sed "s|@PYTHON@|$PYTHON_BIN|" "$REPO_DIR/deploy/systemd/qardu-panel.service" > /etc/systemd/system/qardu-panel.service
chmod 644 /etc/systemd/system/qardu-panel.service
systemctl daemon-reload
systemctl enable qardu-panel >/dev/null
systemctl restart qardu-panel

echo "== health check"
for _ in 1 2 3 4 5 6 7 8 9 10; do
    code=$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:8000/panel/api/config || true)
    [ "$code" = "200" ] && { echo "panel OK (/panel/api/config -> 200)"; exit 0; }
    sleep 1
done
echo "Panel did not become healthy: journalctl -u qardu-panel -n 50" >&2
exit 1
