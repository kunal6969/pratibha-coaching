# Render Free and Supabase Free

Render access is available. Start with an isolated Supabase project. Keep rehearsal at `http://127.0.0.1:3000` with `MODE=local`. No staging deployment, emails, events or charges have been authorised. No real checkout is available on Render.

## 1. Create a separate free project

1. Open [New Supabase project](https://database.new/) in your own account. Choose a Free organisation with a project slot. Use the name `pratibha-coaching-staging`. Prefer Singapore for both [Supabase](https://supabase.com/docs/guides/platform/regions) and [Render](https://render.com/docs/regions).
2. Generate a strong database password and save it in your password manager. Keep this administrator password out of the app and chat. Stop before any charge or upgrade. Leave existing projects intact.
3. Once the project is ready, share only its readiness and region. Do not send credentials or screenshots containing secrets.

## 2. Configure the database and private bucket

Use the ignored `.env.render.local` on this computer. The helper `npm run render:init` already created it with two independent secrets. Do not edit `.env.local` or the former Northflank configuration. Run `npm run render:check` for names and status only. Follow the [Windows npm instructions](README.md) first. Keep secrets out of Git, build arguments, public assets and NEXT_PUBLIC variables.

- Create a dedicated [Postgres login role](https://supabase.com/docs/guides/database/postgres/roles) called `coaching_app` without admin rights. Set its password privately using the dashboard or the interactive psql command `\password coaching_app`. Run [the existing provider-independent schema](ops/northflank.sql) once in the new project's SQL editor as administrator. The historic filename is retained. Never expose the coaching schema via the Data API.
- In [Connect](https://supabase.com/docs/guides/database/connecting-to-postgres) use the session pooler on port 5432 for `DATABASE_URL`. Replace the default username prefix with `coaching_app` keeping the project suffix, and URL-encode that role's password. Omit query parameters.
- The supplied pooler connection returned a certificate verification error during the December 19 check. In Supabase open **Database → Settings → SSL Configuration → Download Certificate**. Open the downloaded PEM certificate and use its full contents, including the BEGIN and END lines, for `DATABASE_CA`. In the ignored local file use literal backslash-n separators between lines. In Render Environment you can paste the PEM directly. The application verifies the certificate and database hostname. [Supabase SSL instructions](https://supabase.com/docs/guides/platform/ssl-enforcement)
- In Storage create a **private** bucket named `coaching-private`. Keep anonymous access disabled. Allow WebP and supported audio, with a 12 MiB object limit. Copy the bucket name to `S3_BUCKET`. Get `S3_ENDPOINT` and `S3_REGION` from the project's S3 connection settings. Use the HTTPS endpoint ending in /storage/v1/s3 without a trailing slash. Generate `S3_ACCESS_KEY_ID` and `S3_SECRET_ACCESS_KEY` for private server requests. [These credentials bypass RLS across the project](https://supabase.com/docs/guides/storage/s3/authentication). No Supabase service-role or anonymous API key is needed.

## 3. Connect one Google account

In [Google Cloud](https://console.cloud.google.com/) enable Gmail API and Google Calendar API. Configure Google Auth Platform branding and audience and add the owner as a test user. Create a Web application OAuth client. Register exactly `http://127.0.0.1:47831/oauth/callback`.

- Enter `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` from that client. In Google Calendar create a separate test calendar owned by the same account. Copy its Settings and sharing → Integrate calendar → Calendar ID to `GOOGLE_CALENDAR_ID`.
- Keep `GOOGLE_REFRESH_TOKEN` blank. Run `npm run google -- --render` locally and grant access privately in the owner's browser. The helper writes the token directly to the ignored Render file. Never share its URL, callback or codes. [External testing grants can expire after seven days](https://developers.google.com/identity/protocols/oauth2).
- Keep `MAIL_TRANSPORT=gmail`. Use the signed-in Gmail sender or verified alias as `MAIL_FROM`. No separate Meet API key or SMTP password is needed. Set `ADMIN_EMAIL` to the protected staff inbox, `SUPPORT_EMAIL` to the publicly displayed help address and `STAGING_EMAILS` to comma-separated staff and distinct controlled member addresses. No customer inboxes.
- Set `COHORT_START` to a future test date in YYYY-MM-DD IST. Keep `OPEN_HOUR=9`, `CLOSE_HOUR=17`, Monday–Saturday and `COHORT_CAPACITY=15`.

## 4. Deploy only with permission

Keep the repository private. After approval, connect just that GitHub repository in Render → New → Web Service. Choose Docker, repository root, Free and Singapore if offered. Disable automatic deployments. The image uses the supplied PORT and starts the app plus a separate media validation process on loopback. Use `/api/health/` for configuration health and `/api/state/` to verify database access. The Render URL is publicly reachable, including the public story. Only listed testers can sign in. Obtain approval before publishing any URL.

If Docker reports that `/app`, `/public`, `/server` or `/scripts/render.mjs` is missing, check the deployed GitHub commit. Preserve the extracted folder structure when adding the project. The branch must contain `Dockerfile`, `package.json`, `app/`, `public/`, `server/` and `scripts/` at its root. Leave Render’s Root Directory blank and use `.` for the Docker build context.

Copy private settings to the service’s **Environment Variables** at runtime. **Add variable → Import from .env** can load the entries from the ignored local file. The runtime image sets `DEPLOYMENT=render`, `MODE=live`, `MAIL_TRANSPORT=gmail` and the loopback `MEDIA_URL`. Keep the generated `APP_SECRET` for session signing and `MEDIA_SECRET` for worker authentication. Render supplies the generated HTTPS origin automatically. To use a specific domain, set `APP_ORIGIN` to the exact HTTPS browser origin without a trailing slash. Do not put UPI credentials or a QR file here.

When the service logs **Render configuration incomplete**, check the lines immediately below it. The launcher reports missing or invalid settings by name and exits before connecting to providers. Use **Manual Deploy → Deploy latest commit** to build the current launcher after saving corrected environment variables.

[Render Free](https://render.com/docs/free) sleeps after 15 idle minutes, can take about a minute to wake, shares 750 instance hours per workspace monthly and blocks SMTP ports. The durable mail queue retries on startup and every minute while awake. No keep-alive or paid [cron job](https://render.com/docs/cronjobs) is active. [Supabase Free](https://supabase.com/pricing) includes 1 GB file storage and 500 MB database capacity. Free projects can pause after inactivity. Confirm storage and usage before accepting personal files. No uptime or concurrency guarantee has been established.

## Before public use

The December 19 check verified signed S3 bucket access and confirmed the S3 bucket request was denied without authorization. PostgreSQL schema and grants still need verification after TLS connects. The local config still needed `APP_ORIGIN`, `ADMIN_EMAIL`, `SUPPORT_EMAIL`, `MAIL_FROM`, `STAGING_EMAILS`, `COHORT_START`, and the browser-generated `GOOGLE_REFRESH_TOKEN`. Recheck the local file with `npm run render:check`. Verify the same settings in Render Environment separately.

Get approval separately for test messages and test events. Check actual inbox delivery, failed mail recovery after sleep, busy times, Meet creation and one move, concurrent booking, duplicate UTR, protected media, consent and last-seat enforcement. Restore both a database snapshot and an encrypted object copy to disposable storage. A database backup alone omits Storage objects. Keep the original SQLite data and uploads intact. No real data migration has been attempted.

Confirm review staff and backup coverage within 12 hours, prices, award captions, refund terms, privacy, deletion and optional photo consent. Keep payment handling manual. For a future separately approved release obtain `UPI_ID`, `PAYEE_NAME` and a private merchant QR for `QR_FILE` from the bank or PSP. Compare the QR and UPI link on a phone without paying. A screenshot alone cannot grant access.

For rollback suspend the Render service, preserve database and object snapshots, then restore the last compatible image and settings. Reconcile bank decisions, mail and events before resuming. If there is no prior working release, leave staging stopped. The local installation remains independent.
