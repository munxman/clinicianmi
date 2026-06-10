#!/bin/bash
# One-time setup for running the Council on a Mac, 24/7.
# Usage:  bash setup-mac.sh
set -u

APPDIR="$(cd "$(dirname "$0")" && pwd)"
PLIST="$HOME/Library/LaunchAgents/com.munxman.council.plist"
LABEL="com.munxman.council"
PORT="${COUNCIL_PORT:-3000}"

say()  { printf "\n\033[1m%s\033[0m\n" "$*"; }
ok()   { printf "  \033[32m✓\033[0m %s\n" "$*"; }
fail() { printf "  \033[31m✗\033[0m %s\n" "$*"; }

say "Council setup starting…"

# --- 1. Check Node ---------------------------------------------------------
if command -v node >/dev/null 2>&1; then
  NODE_BIN="$(command -v node)"
  ok "Node found: $NODE_BIN ($(node --version))"
else
  fail "Node.js is not installed."
  echo
  echo "  Fix: go to https://nodejs.org , download the macOS installer (LTS),"
  echo "  double-click it, then run this script again."
  exit 1
fi
NODE_DIR="$(dirname "$NODE_BIN")"
NPM_BIN="$NODE_DIR/npm"
if [ ! -x "$NPM_BIN" ]; then
  NPM_BIN="$(command -v npm || true)"
fi
if [ -z "${NPM_BIN:-}" ]; then
  fail "npm not found next to node."
  exit 1
fi

# --- 2. Check Claude CLI ----------------------------------------------------
CLAUDE_BIN=""
for candidate in "$(command -v claude 2>/dev/null || true)" \
                 "$HOME/.local/bin/claude" \
                 "/usr/local/bin/claude" \
                 "/opt/homebrew/bin/claude"; do
  if [ -n "$candidate" ] && [ -x "$candidate" ]; then
    CLAUDE_BIN="$candidate"
    break
  fi
done
if [ -n "$CLAUDE_BIN" ]; then
  ok "Claude CLI found: $CLAUDE_BIN"
else
  fail "The Claude program is not installed on this Mac."
  echo
  echo "  Fix: paste this line into Terminal, press Enter, and follow the sign-in:"
  echo
  echo "    curl -fsSL https://claude.ai/install.sh | bash && claude"
  echo
  echo "  (Sign in with your normal Claude subscription account, then type"
  echo "   /exit to leave, and run this script again.)"
  exit 1
fi

# --- 3. Install & build -----------------------------------------------------
say "Installing and building (one-time, takes a minute)…"
cd "$APPDIR"
"$NPM_BIN" install --no-audit --no-fund || { fail "npm install failed"; exit 1; }
"$NPM_BIN" run build || { fail "build failed"; exit 1; }
ok "Build complete."

# --- 4. Create the always-on service ----------------------------------------
say "Setting up the always-on service…"
launchctl unload "$PLIST" >/dev/null 2>&1 || true

cat > "$PLIST" <<PLISTEOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>$LABEL</string>
  <key>ProgramArguments</key>
  <array>
    <string>/bin/bash</string>
    <string>-c</string>
    <string>cd "$APPDIR" && exec "$NPM_BIN" start -- -H 0.0.0.0 -p $PORT</string>
  </array>
  <key>EnvironmentVariables</key>
  <dict>
    <key>PATH</key><string>$NODE_DIR:/usr/local/bin:/usr/bin:/bin</string>
    <key>CLAUDE_BIN</key><string>$CLAUDE_BIN</string>
    <key>HOME</key><string>$HOME</string>
  </dict>
  <key>RunAtLoad</key><true/>
  <key>KeepAlive</key><true/>
  <key>StandardOutPath</key><string>$APPDIR/council.log</string>
  <key>StandardErrorPath</key><string>$APPDIR/council.log</string>
</dict>
</plist>
PLISTEOF

launchctl load "$PLIST" || { fail "could not start the service"; exit 1; }
ok "Service installed. It starts now and on every reboot."

# --- 5. Done -----------------------------------------------------------------
HOSTNAME_LOCAL="$(scutil --get LocalHostName 2>/dev/null || hostname -s).local"
say "Done! The Council is running."
echo
echo "  On this Mac:           http://localhost:$PORT"
echo "  Other devices at home: http://$HOSTNAME_LOCAL:$PORT"
echo
echo "  From anywhere (phone, work): install Tailscale — see README, section"
echo "  'Reaching it from anywhere'."
echo
echo "  To stop the service:   launchctl unload $PLIST"
echo "  To see what it's doing: open $APPDIR/council.log"
