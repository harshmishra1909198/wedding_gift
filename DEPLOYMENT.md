# Deploying GiftSetu on a VPS

## Prepare

Use Node 22 LTS, MySQL 8, Nginx and PM2. Create a dedicated OS user, application directory and MySQL database/user. Keep MySQL on a private interface. Use a separate migration credential if your runtime credential is restricted.

Copy `.env.example` to `.env` on the server. Set `DATABASE_URL`, a random `AUTH_SECRET`, `DATA_ENCRYPTION_KEY`, `CRON_SECRET`, `NEXTAUTH_URL` and `NEXT_PUBLIC_APP_URL` (the public HTTPS origin). Generate secrets with `openssl rand -hex 32`. Set `AUTH_TRUST_HOST=true` only behind your controlled reverse proxy. Restrict `.env` to the deployment user (`chmod 600 .env`). Leave payment integrations disabled until their provider testing and launch review are complete.

```sh
npm ci
npm run db:deploy
npm run build
pm2 start deploy/ecosystem.config.cjs
pm2 save
```

Configure PM2 startup for your OS/user. `deploy/nginx.conf` is a starting point: replace the hostname, configure your TLS certificate and HTTPS redirect, and run `nginx -t` before reloading. Keep the Node port private. The proxy overwrites forwarded client IP headers so direct client-supplied values cannot bypass rate limiting. Add an edge rate limit before exposing the site.

Do not run the demo seed in production. Provision the initial admin, plans and categories with a controlled database operation using a securely hashed password; no default administrator is created automatically. The development seed is deliberately blocked in production.

Check `/api/health`: HTTP 200 means the database responds; HTTP 503 means it is unavailable. Verify registration, private-event access, reservations and RSVP in a staging database before pointing a public domain at the application.

## Reservation expiry

Reservations also expire opportunistically when a registry is loaded or a reservation is created/updated. Schedule a request every five minutes for unattended cleanup:

- POST `https://YOUR_DOMAIN/api/reservations/expire`
- Header: `x-cron-secret: YOUR_CRON_SECRET`

Store the header in a permission-restricted curl config or your scheduler’s secret store; do not put the secret directly into a world-readable crontab. Configure retries/alerts for failed runs.

## Backups and restore

Configure a MySQL client login profile or restricted option file so credentials are not exposed in shell arguments. Schedule a daily transaction-consistent backup, encrypt it and transfer it to storage outside the VPS. Example commands using a locally configured client profile:

```sh
mysqldump --login-path=giftsetu-backup --single-transaction --routines --triggers giftsetu > giftsetu-backup.sql
mysql --login-path=giftsetu-restore giftsetu_restore < giftsetu-backup.sql
```

Use timestamped filenames in your backup scheduler, apply an explicit retention policy, and regularly test restore into a separate database. Back up the encryption key separately: losing it makes encrypted data unrecoverable. Never restore over the live database without an approved maintenance plan.

## Operations and limitations

Keep one PM2 instance while rate limits are process-local. Move rate limiting to Redis or your gateway before scaling. Capture PM2/Nginx logs with retention; avoid logging request bodies, guest contact data or secrets. Monitor health-check failures and database storage. Keep dependencies patched and retain a rollback artifact before deployment.

Database-backed end-to-end and concurrency tests must pass in staging. This checkout was built and unit-tested. After Docker was started, the local migration, demo seed and all three MySQL reservation integration tests passed. Full staging acceptance is still required. No deployment, live payment, outbound WhatsApp notification or production database migration was performed.

Photo uploads require a writable, persistent `uploads/images/` directory. Back it up alongside MySQL. Preserve it across releases. The supplied Nginx config allows 6 MB requests for the 5 MB image limit plus multipart overhead.
