# Samskriti Review inside openGym

This folder provides the separate FreeFrame video-review application using published upstream v1.24.2 containers. It is not a modification of the fitness interface or a full source fork. The deployment files come from https://github.com/Techiebutler/freeframe/tree/v1.24.2 and retain the MIT licence in LICENSE. No private footage, credentials, fitness data or private Samskriti source are included.

## Start on your own Mac or Linux machine

Install Docker with Compose v2.24.4+ and Python 3.10+. From this folder run:

```sh
sh start.sh
```

Then visit http://localhost:8082 on the same machine once the services are ready. Complete the first-run administrator setup. In Settings > Instance > Branding, set the display name to Samskriti Review and upload an authorized logo; choose warm copper (#E8AE7F) and dark appearance where available. These settings are not pre-applied. SMTP configuration may be needed for email codes, invites, notifications and password resets.

The application has its own database, media storage, secrets and Compose project. It uses local ports 8082 and 9002 so the default openGym port 8080 and fitness data are unchanged. Ensure both ports are available. The storage and review ports bind to loopback only. The first-run setup has not been executed on a real server.

## Windows

With Docker Desktop, run `python setup.py` in this folder (only on first setup), followed by:

```sh
docker compose -p samskriti-review --env-file .env.prod -f docker-compose.prod.yml -f docker-compose.images.yml -f docker-compose.storage.yml -f compose.local.yml up -d --no-build
```

## Team access

The local preview is not reachable by remote teammates. For production, configure an always-on host and HTTPS for both review and S3 endpoints, private bucket access, SMTP, backups, storage limits and secure network routing. Use the official deployment guide: https://github.com/Techiebutler/freeframe/blob/v1.24.2/docs/deployment.md. Review security updates before exposing the pinned version. Do not publish .env.prod, backups or media to GitHub. Back up both object storage and database; never run down -v unless intending to erase stored data.

GitHub itself cannot run this multi-container backend as a Pages site. There is no live review URL until a server is running. The source manifests and scripts are free of mandatory app licence fees; power, bandwidth, hardware or hosting may cost money.
