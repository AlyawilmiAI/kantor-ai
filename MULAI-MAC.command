#!/bin/bash
cd "$(dirname "$0")"
if ! command -v node >/dev/null 2>&1; then
  echo "Node.js belum terpasang. Install dulu dari https://nodejs.org (versi LTS)."
  read -p "Tekan Enter untuk menutup..."
  exit 1
fi
(sleep 2; open http://localhost:3000) &
node server.js
