#!/bin/bash
set -euo pipefail

# =============================================================
# Install Kiro (AWS agentic IDE) for vibe-coding this project
# =============================================================
# Usage: ./scripts/install-kiro.sh
#
# Kiro is a standalone IDE (Code OSS fork) with built-in
# Claude-powered agents. It signs in with a free AWS Builder ID,
# separate from your Innovation Sandbox credentials.
#
# On macOS this uses Homebrew when available. On other systems
# it opens https://kiro.dev/downloads for the right installer.
# =============================================================

OS="$(uname -s)"
KIRO_URL="https://kiro.dev/downloads"

already_installed() {
  if [ -d "/Applications/Kiro.app" ]; then return 0; fi
  if command -v kiro >/dev/null 2>&1; then return 0; fi
  return 1
}

open_url() {
  local url="$1"
  case "$OS" in
    Darwin) open "$url" ;;
    Linux)  command -v xdg-open >/dev/null && xdg-open "$url" || echo "   → $url" ;;
    *)      echo "   → $url" ;;
  esac
}

echo "🔍 Checking for Kiro..."
if already_installed; then
  echo "✅ Kiro is already installed."
  echo
  echo "Next steps:"
  echo "  1. Launch Kiro and sign in with your AWS Builder ID (free)."
  echo "  2. File → Open Folder → this repo."
  echo "  3. Make sure your sandbox AWS_* env vars are exported in"
  echo "     the shell you launch Kiro from, so its terminal can"
  echo "     run ./scripts/deploy.sh against your sandbox account."
  exit 0
fi

case "$OS" in
  Darwin)
    if command -v brew >/dev/null 2>&1; then
      echo "🍺 Installing Kiro via Homebrew cask..."
      if brew install --cask kiro; then
        echo "✅ Kiro installed."
      else
        echo "⚠️  Homebrew cask install failed (the cask may not be published"
        echo "    under that name). Opening the download page instead..."
        open_url "$KIRO_URL"
      fi
    else
      echo "🌐 Homebrew not found. Opening the Kiro download page..."
      open_url "$KIRO_URL"
      echo
      echo "   Download the macOS .dmg, drag Kiro to Applications, then re-run"
      echo "   this script to verify."
    fi
    ;;
  Linux)
    echo "🐧 Linux detected. Kiro ships as .deb / .rpm / AppImage."
    echo "   Opening the download page..."
    open_url "$KIRO_URL"
    ;;
  MINGW*|MSYS*|CYGWIN*)
    echo "🪟 Windows detected. Opening the download page..."
    open_url "$KIRO_URL"
    ;;
  *)
    echo "❓ Unrecognized OS: $OS"
    echo "   Visit $KIRO_URL to download manually."
    ;;
esac

echo
echo "📚 Once installed:"
echo "  • Sign in with AWS Builder ID (free, separate from sandbox creds)."
echo "  • Open this repo. Kiro will read .kiro/steering/*.md if present."
echo "  • Your shell's AWS_* env vars are inherited by Kiro's terminal —"
echo "    deploy scripts still hit your Innovation Sandbox account."
echo
echo "⚠️  A Kiro agent running 'aws …' will use whatever AWS creds are"
echo "    in the shell that launched it. Same risk model as any agent."
