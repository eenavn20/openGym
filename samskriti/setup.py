"""Generate local-only FreeFrame settings without committing credentials."""
from pathlib import Path
import os
import re
import secrets
import sys

root = Path(__file__).resolve().parent
target = root / ".env.prod"
if target.exists():
    sys.exit("Configuration already exists; not overwriting credentials.")
os.umask(0o077)
db, redis, storage, jwt = (secrets.token_hex(32) for _ in range(4))
settings = {
    "POSTGRES_USER": "freeframe",
    "POSTGRES_PASSWORD": db,
    "POSTGRES_DB": "freeframe",
    "DATABASE_URL": f"postgresql://freeframe:{db}@postgres:5432/freeframe",
    "REDIS_PASSWORD": redis,
    "REDIS_URL": f"redis://:{redis}@redis:6379/0",
    "JWT_SECRET": jwt,
    "FREEFRAME_VERSION": "1.24.2",
    "S3_STORAGE": "minio",
    "S3_BUCKET": "samskriti",
    "S3_ACCESS_KEY": "review-" + secrets.token_hex(8),
    "S3_SECRET_KEY": storage,
    "S3_ENDPOINT": "http://minio:9000",
    "S3_PUBLIC_ENDPOINT": "http://localhost:9002",
    "STORAGE_PORT_BIND": "127.0.0.1:9002",
    "STORAGE_ROUTED": "false",
    "FRONTEND_URL": "http://localhost:8082",
    "NEXT_PUBLIC_API_URL": "/api",
    "CORS_ALLOW_ORIGINS": "http://localhost:8082",
    "TRANSCODER_QUALITIES": "720p,360p",
    "TRANSCODING_CONCURRENCY": "1",
    "API_WORKERS": "2",
    "UPLOAD_CONCURRENCY": "3",
    "SMTP_HOST": "",
    "SMTP_USER": "",
    "SMTP_PASSWORD": "",
}
content = (root / ".env.example").read_text(encoding="utf-8")
for key, value in settings.items():
    pattern = rf"(?m)^{re.escape(key)}=.*$"
    if re.search(pattern, content):
        content = re.sub(pattern, lambda _: f"{key}={value}", content, count=1)
    else:
        content += f"\n{key}={value}\n"
with target.open("x", encoding="utf-8") as f:
    f.write(content)
print("Local configuration created. See README.md for startup.")
