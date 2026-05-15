#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"
if ! command -v node >/dev/null 2>&1; then
  echo "请先安装 Node.js LTS: https://nodejs.org"
  exit 1
fi
(sleep 2 && (open "http://127.0.0.1:4173/" 2>/dev/null || xdg-open "http://127.0.0.1:4173/" || true)) &
exec node serve-dist.mjs
