#!/usr/bin/env sh
set -eu
cd "$(dirname "$0")"
if [ ! -f .env.prod ]; then
  python3 setup.py
fi
docker compose -p samskriti-review --env-file .env.prod -f docker-compose.prod.yml -f docker-compose.images.yml -f docker-compose.storage.yml -f compose.local.yml config --quiet
docker compose -p samskriti-review --env-file .env.prod -f docker-compose.prod.yml -f docker-compose.images.yml -f docker-compose.storage.yml -f compose.local.yml up -d --no-build
printf '%s\n' 'After startup, open http://localhost:8082 and complete the setup wizard.'
