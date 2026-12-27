#!/usr/bin/env bash
# Run as the site owner (ubuntu), never as root.
set -euo pipefail
SITE="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd -P)"
if [[ "$(id -u)" == 0 || "$SITE" != /var/www/parsa-apps/site ]]; then
  echo "Run as ubuntu from /var/www/parsa-apps/site." >&2; exit 1
fi
cd "$SITE"
python3 tools/test_magazine.py
python3 tools/magazine_ai.py --self-test
python3 tools/magazine_ai.py --configure
python3 tools/magazine_ai.py --check
mkdir -p "$HOME/.config/systemd/user"
cat > "$HOME/.config/systemd/user/parsa-magazine-ai.service" <<'UNIT'
[Unit]
Description=Parsa Apps free-model editorial pipeline
After=network-online.target
[Service]
Type=oneshot
WorkingDirectory=/var/www/parsa-apps/site
ExecStart=/usr/bin/python3 /var/www/parsa-apps/site/tools/magazine_ai.py --publish
TimeoutStartSec=8min
UMask=0022
Nice=10
UNIT
cat > "$HOME/.config/systemd/user/parsa-magazine-ai.timer" <<'UNIT'
[Unit]
Description=Parsa Apps magazine twice daily (Tehran time)
[Timer]
OnCalendar=*-*-* 09:10:00 Asia/Tehran
OnCalendar=*-*-* 19:10:00 Asia/Tehran
Persistent=true
AccuracySec=1min
Unit=parsa-magazine-ai.service
[Install]
WantedBy=timers.target
UNIT
systemctl --user daemon-reload
systemctl --user enable --now parsa-magazine-ai.timer
systemctl --user list-timers --all parsa-magazine-ai.timer --no-pager
if [[ "$(loginctl show-user "$(id -un)" -p Linger --value 2>/dev/null || true)" != yes ]]; then
  echo "Note: for runs after logout, enable linger (sudo loginctl enable-linger $(id -un))."
fi
echo "EDITORIAL TIMER ENABLED. No paid fallback. Rejected drafts stay private."
echo "Optional first run: systemctl --user start parsa-magazine-ai.service"
