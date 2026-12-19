# Archived Northflank plan

The project switched to [Render and Supabase](RENDER.md). The Docker entrypoint now targets Render. Do not follow the historical deployment steps below.

**Current status**  Local rehearsal runs on Windows. Northflank is the selected target for restricted staging. No account has been connected, no message or event has been sent, and no public deployment has taken place. The Northflank build has no real checkout. Do not enter any actual payment details during testing.

## What the owner needs to provide

1. Open [Northflank](https://app.northflank.com/) and select the free Sandbox. The owner will complete any verification privately. Stop if the dashboard shows a charge or a paid upgrade. Check for room for a separate free Supabase project. Keep any existing project, files and database intact. No Cloudflare account, paid AI service, WhatsApp API, payment API, Northflank API token or GitHub personal token is required for this test.
2. Privately choose the staff inbox, support email, one or two controlled member inboxes, a Google sender/calendar owner and a future test cohort date. The staff and member addresses must differ. Use the generated HTTPS address when Northflank assigns it. Keep 09:00–17:00 IST Monday through Saturday and 15 seats for testing. Confirm the public schedule separately.
3. Before external testing, explicitly approve a private staging deployment, sending to your test inboxes and creating or moving events on the test calendar. Each permission is separate. Before public use, confirm refund terms, support coverage, privacy and retention, photos and pricing. Share only account readiness, decisions and non-sensitive errors in chat.

**Budget**  [Northflank Sandbox](https://northflank.com/pricing) lists two always-on services, two jobs and one database within its stated resource allowance. It requires a valid payment method. No keep-alive cron is needed. Northflank [advises against production use of the free tier](https://northflank.com/docs/v1/application/billing/pricing-on-northflank). Check the estimate for both services, builds and the retry job together. Stop before any charge or paid upgrade and get the owner's approval.

[Supabase Free](https://supabase.com/pricing) lists a 500 MB database, 1 GB of file storage and 5 GB egress. Inactive projects may pause after a week. File storage is the first concern. For example, 1,000 members keeping a 0.3 MB receipt, five 0.4 MB pictures, a 1.5 MB voice note and a 1 MB reply each would use about 4.8 GB before copies, replacements and backups. This is a planning example. No five-photo collection is enabled. If more capacity is needed, review a separate private bucket such as [Cloudflare R2 Standard](https://developers.cloudflare.com/r2/pricing/) first. It has metered usage above the free allowance. Test the S3 compatibility and copy/verify every object before changing endpoints. No switch or billing is authorised.

## Prepare private settings on Windows

Open PowerShell in the folder with package.json. Use the local Node 24 and npm setup in [README](README.md). `npm run staging:init` has already generated two separate secrets in the ignored `.env.northflank.local` file. Running it again preserves the file. Open this file privately in an editor. Keep `.env.local` in local mode. The hosted option never reads a local SQLite file.

```powershell
npm.cmd run staging:init
npm.cmd run staging:check
```

The check reports only present, missing or invalid, without a connection test. Missing required fields produce a nonzero exit. `DATABASE_CA` is optional when the database certificate already chains to a trusted CA. Keep the template [ops/northflank.env.example](ops/northflank.env.example) empty of credentials. Never send a screenshot of the settings, an OAuth URL, an OTP, a token, a secret, an access key or a database connection string. Never put these in public files, client code, build arguments or a variable beginning with NEXT_PUBLIC.

### 1. Supabase database

Create a **new empty staging project** in a region near the Northflank service. Avoid a paid project. In Database → Roles create a dedicated login named `coaching_app` with a unique private password and no special administrative privileges. If using a trusted SQL client, create the role with `CREATE ROLE coaching_app LOGIN;` and use the interactive psql command `\password coaching_app` so the password stays out of SQL history. See [Postgres roles](https://supabase.com/docs/guides/database/postgres/roles).

In the staging SQL editor run [ops/northflank.sql](ops/northflank.sql) once as the project administrator. It creates a private schema, indexes and grants for the app. It stops on an existing schema. Never expose the coaching schema in Data API settings. A new project starts with no customers. Keep all original SQLite data and backups.

| Private setting | Source and purpose |
| --- | --- |
| `DATABASE_URL` | In [Supabase Connect](https://supabase.com/docs/guides/database/connecting-to-postgres), select the session pooler on port 5432. Use the project-specific username with `coaching_app` replacing the default role and the URL-encoded role password. Omit query parameters. The app uses a four-connection pool and session settings. Avoid transaction pooling on port 6543. |
| `DATABASE_CA` | If required, obtain the root certificate for the selected endpoint from Database settings. Paste the PEM using literal backslash-n line separators. TLS hostname and certificate checks stay enabled. |

### 2. Private screenshots and voice messages

In Supabase Storage create a **private** bucket using a lowercase name with hyphens. Keep public access disabled, allow the expected audio MIME types and WebP, and allow up to 12 MiB per object. Do not grant anonymous read policies. Under Storage settings, enable the S3 connection and generate dedicated staging [S3 credentials](https://supabase.com/docs/guides/storage/s3/authentication). These keys bypass Storage RLS across the project. Keep the staging project isolated. Only the web app may use these keys.

| Private setting | Source and purpose |
| --- | --- |
| `S3_ENDPOINT` | Copy the exact HTTPS S3 endpoint from Storage settings, ending in `/storage/v1/s3` with no trailing slash. |
| `S3_REGION` | Use the region from that screen for request signing. |
| `S3_BUCKET` | Use the private bucket name for opaque media objects. |
| `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` | Copy the generated S3 pair privately to sign server requests. Supabase publishable and service-role keys are unnecessary. |

The app checks the owner or staff before serving files. It never returns object credentials or links to the bucket. Screenshots are decoded, resized if needed, stripped of metadata and saved as WebP. Check receipt legibility in staging. Original proof is limited to 5 MiB. The media worker inspects audio packets with ffprobe and enforces one audio stream, up to five minutes and 12 MiB. Each web or worker instance accepts up to two concurrent uploads before asking callers to retry. These checks do not replace malware scanning, OS patches and resource isolation. Upload happens before the database transaction. Failed transactions and replaced files can leave private orphan objects. Inventory them against the database and backups before approving any deletion.

### 3. One Google account for Gmail and Calendar

Use the owner's browser. In [Google Cloud Console](https://console.cloud.google.com/) create or select an isolated project. Enable the Gmail API and Google Calendar API. In Google Auth Platform set Branding, Audience and Data Access. For testing add the sending Google account as a test user. The coaching customers use the website's email codes. They do not have to consent to your Google account.

Create a **Web application** OAuth client in Clients. Register this exact authorised redirect URI.

```text
http://127.0.0.1:47831/oauth/callback
```

| Private setting | Source and purpose |
| --- | --- |
| `MAIL_TRANSPORT` | Keep `gmail` for the Gmail API over HTTPS. Nodemailer formats the message. |
| `MAIL_FROM` | Use the authenticated Gmail address or a verified sender alias on that account. |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Copy from the Web application OAuth client into the ignored staging file privately. |
| `GOOGLE_CALENDAR_ID` | In Google Calendar create a separate test calendar owned by this account. Settings and sharing → Integrate calendar → Calendar ID. Confirm that this calendar can create Meet conferences. Never use the primary calendar for staging. |
| `GOOGLE_REFRESH_TOKEN` | Leave blank for the helper. It writes the returned permission in the same ignored file. |

Run `npm.cmd run google -- --staging` on the owner's computer. Open the printed consent link privately in the browser on that computer. The helper listens only on loopback for five minutes and refuses to overwrite an existing token. The ordinary `npm.cmd run google` still uses the original disk installation's `.env.local`. The staging helper requests `calendar.events`, `calendar.freebusy` and `gmail.send` together. Never share either browser URL. External OAuth apps in Testing normally get [seven-day refresh tokens for these scopes](https://developers.google.com/identity/protocols/oauth2). Resolve verification and token lifecycle before public operations.

[Google's Gmail API](https://developers.google.com/workspace/gmail/api/guides/sending) uses the signed-in sender. [Gmail sending limits](https://support.google.com/mail/answer/22839) still apply to sign-in codes, reviews and delivery. The website has no separate Meet API key. It requests Meet conferences through [Calendar events](https://developers.google.com/workspace/calendar/api/guides/create-events). No real customer invitations are needed.

**Optional SMTP path for the disk installation**  For a verified Gmail SMTP sender, enable two-step verification and obtain a dedicated [Google app password](https://support.google.com/accounts/answer/185833) if offered. Choose `MAIL_TRANSPORT=smtp`, `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=465` for implicit TLS or `587` for STARTTLS, `SMTP_USER` equal to the full mailbox and `SMTP_PASS` equal to the app password in private settings. Set `MAIL_FROM` to the verified sender. The selected Northflank Gmail API setup skips all four SMTP credentials.

### 4. Northflank services and job

Keep the source in a private GitHub repository you control. Share only the intended repository through the Northflank GitHub integration. Exclude all private files, local evidence, logs, databases, build directories and credentials. Do not push or publish until approved. Use the [Dockerfile build](https://northflank.com/docs/v1/application/getting-started/build-and-deploy-your-code) from the repository root. One image serves all three processes. Supply variables only at runtime. Keep auto-deployment and the job disabled until costs and external actions are approved.

| Runtime setting | Source and purpose |
| --- | --- |
| `DEPLOYMENT`, `MODE` | The dedicated staging template uses `northflank` and `live`. This enables real integrations only in the separate test deployment. The server refuses QR access and merchant details on Northflank. Leave rehearsal at `MODE=local`. |
| `APP_ORIGIN` | Copy the exact HTTPS origin of the web service from Northflank networking with no trailing slash, path or query. Include a port only if the browser origin includes it. No custom domain is required. |
| `APP_SECRET` | The setup helper generated an independent session and code signing secret. Keep it stable across restarts. |
| `ADMIN_EMAIL` | Owner-approved staff email for the single staff role. Protect the mailbox with MFA. |
| `STAGING_EMAILS` | Comma-separated controlled test inboxes including the staff inbox and separate member inboxes. Only these addresses can sign in or receive test email. |
| `SUPPORT_EMAIL` | Monitored customer help address and email reply destination. This address is displayed publicly. |
| `OPEN_HOUR`, `CLOSE_HOUR` | Owner-selected integer hours in India time, Monday through Saturday. Defaults are 9 and 17 with half-hour starts and 24 hours' lead time. |
| `COHORT_START`, `COHORT_CAPACITY` | Next group date in YYYY-MM-DD India time and the owner-approved seat count. Current default is 15. Group bookings close 12 hours before start. |
| `MEDIA_URL` | Copy the private worker address from [Northflank networking](https://northflank.com/docs/v1/application/network/configure-ports), for example `http://media:8080`. No trailing slash or public worker port. |
| `MEDIA_SECRET` | Separately generated private worker credential, shared only between the app and media worker. |
| `PORT`, `FFPROBE_PATH` | Use port 3000 on the web service and 8080 on the worker. The image installs ffprobe on PATH. A custom binary location is optional. |

1. **Worker**  Use the same image, override the command with `npm run media`, give it only `MEDIA_SECRET` and `PORT=8080`. Make the port private. The probe path is `/health`. Do not grant the worker any database, Google or S3 credentials.
2. **Web**  Use the default container command and `PORT=3000`. Enter all staging settings from the private file in the service's runtime variables. Keep staging behind provider access restrictions or a private test network where available. Only expose the web port via HTTPS with approval. Configure a request limit supporting 12,600,000 bytes. Preserve Origin and host headers. Check `/api/health/` for static configuration and `/api/state/` for database connectivity. Run `npm run doctor` in the web runtime. A healthy probe cannot verify mail, Meet, the worker or private files.
3. **Retry job**  Use the same deployment image with `npm run mail` and [cron schedule](https://northflank.com/docs/v1/application/run/run-an-image-once-or-on-a-schedule) `* * * * *` UTC with concurrency **Forbid**. Keep it disabled until explicitly approved. Check the cost estimate for its frequency. The job currently uses the same configuration checks as the web service, so restrict access to the runtime secrets. The outbox leases work for two minutes and retries after roughly 1, 2, 4 minutes up to one hour. Delivery is at least once. Reconcile duplicates by order ID. The owner must name a primary reviewer and backup for the staff desk, due email queue and 12-hour bank review promise.

## Verification before public use

- Test two independent controlled recipients and staff. Verify login delivery, wrong-code lockout, review and verified messages, failure recovery, duplicate submissions, original receipt access and receipt replacement. Confirm no public bucket access. Check corrupted files, clips over five minutes and burst uploads.
- Block a real test calendar interval and confirm it disappears. With approval, create one test appointment with a Meet link, move it once, verify the same event changed, then remove only approved test events. Check revoked access and pending links. Do not involve customers.
- Rehearse a rejected UTR, a mismatched amount, competing claims, duplicate receipt, concurrent last seat, cancellation, paid after expiry, manual refund, WhatsApp consent and manual group addition. No screenshot grants access by itself. Staff check the actual bank credit manually.
- For a future approved payment release, obtain `UPI_ID`, `PAYEE_NAME` and a verified static QR from the merchant bank or PSP. `QR_FILE` in the disk build must point to a private mounted image outside public. Scan it on another device and compare the displayed merchant and address to the checkout UPI link. Stop before confirmation. The current Northflank build will require a separate reviewed release to enable any merchant checkout. Refunds occur in the bank, never through this application.
- Review [remaining product gaps](PILOT_AUDIT.md) including late credits, refund requests and deadlines, receipt history, stale reviews, calendar conflicts, intake consent, staff access, retention, backups, upload scanning and monitoring. Only the existing three products are in scope. Confirm ₹500/₹1,000/₹1,500 calls, ₹400 one-month diet and ₹5,000 Strong in 60. Check award captions and image permissions before release. Keep the optional five-photo intake disabled pending consent and retention decisions.
- Recheck actual mixed traffic with approval. The local API test produced 100 successful dashboard reads with 1,000 synthetic orders. This does not cover 100 simultaneous media uploads, Gmail limits, Supabase network latency or the Northflank resource ceiling.

## Backup, recovery and rollback

The disk installation needs one persistent Node process with `DATA_DIR` pointing outside public. Use the SQLite online backup process in [PROJECT_CONTEXT](PROJECT_CONTEXT.md). Preserve the original database and all uploads. There is no automatic import into Supabase. Before moving any real records, freeze writes and mail, copy into a separate destination, compare row counts and media checksums, verify access and reconcile every payment and pending event. Keep the original store read-only until signed off.

For staging, capture a consistent PostgreSQL dump of the coaching schema and a separately encrypted private-object copy with a key and checksum manifest during a write pause. [Supabase database backups](https://supabase.com/docs/guides/platform/backups) do not preserve the actual Storage files. Restore both into disposable, isolated resources after checking cost and obtaining approval. Disable outbound jobs, verify grants, counts, representative orders, files, missing-object detection and audit history. Confirm loss and recovery windows with the owner. A SQLite restore has been tested locally. The cloud restore is outstanding.

To roll back, close checkout and disable the scheduled job. Preserve a fresh snapshot. Pin the last tested image with its matching environment and schema. If incompatible, restore copies into separate storage and change runtime settings only after comparing receipts, bank credits, sent and queued mail and calendar changes. Avoid replaying notifications or creating duplicate meetings. Leave staging offline if no verified prior deployment exists. Local rehearsal stays independent.

## Local evidence and changed files

The Windows rehearsal used Node 24.14.0 and npm 11.9.0. The portable FFmpeg fallback is for synthetic samples only. Install current maintained builds for handling real untrusted files. The Docker image needs a Linux build in staging. No local Docker engine was available.

| Check | Result on this computer |
| --- | --- |
| Clean install, setup, doctor, build and start | Passed. Existing rehearsal settings were preserved. Health and both login pages responded over the loopback origin. |
| `npm test` | 9 passed. Single-use codes, staff identity, overlap, receipts, pricing, UTR reuse during correction, free move, past appointments, group capacity, consent audit, refund, duplicate delivery, diet recordings, protected files, story assets and mocked Calendar success and failure. |
| `npm run test:postgres` | Passed against disposable PostgreSQL with a restricted app login. Includes transaction rollback, concurrent sign-in, last-seat, slot, verification and refund races, failed mail retry, real worker with synthetic WebP and WAV, intercepted S3 and Google endpoints. Set `PG_TEST_BIN` to a local folder with initdb, postgres and pg_ctl. This harness creates and removes only a temporary cluster. No provider TLS, pooling or receipt at an actual inbox was tested. |
| Dashboard load sample | 100 concurrent member state reads with 1,000 synthetic sessions and orders. The last run had a 125 ms 95th percentile and 156 ms maximum in-process, over local PostgreSQL. |
| Chrome | The home CTA, fonts, 50/50 independent controls, 21-slide viewer and booking layout passed at 390, 820 and 1440 px. Separate staff and customer sessions completed all three journeys, including durations, blocked times, wrong UTR, both logged messages, file restrictions, one move, chart draft preservation, voice reply and manual group consent and delivery. |
| Local recovery | A forced mail failure retried without resending the completed job. A separate restored SQLite snapshot passed integrity, foreign keys, row counts and byte checks on five files. The browser bundles were checked for private configuration. |

The Windows browser harness is [tests/walkthrough.cjs](tests/walkthrough.cjs). It requires Chrome and playwright-core and reads codes internally from the private redirected server log. It adds synthetic practice orders. Use a fresh rehearsal directory for repeated runs to avoid consuming practice rate limits or seats. The generated screenshots live under `.data/rehearsal-evidence` and stay out of the deployment.

| Area | Source files |
| --- | --- |
| Deployment and versions | Dockerfile, .dockerignore, .env.example, package.json, package-lock.json, next.config.mjs, ops/northflank.env.example, ops/northflank.sql, ops/use-local-tools.ps1 |
| Booking and staff | app/[view]/portal.jsx, app/api/health/route.js, server/api.mjs, server/config.mjs |
| Data and media | server/store.mjs, server/db.mjs, server/objects.mjs, server/media.mjs, scripts/media.mjs |
| Google, email and configuration | server/calendar.mjs, server/mail.mjs, scripts/google.mjs, scripts/mail.mjs, scripts/staging.mjs |
| Verification and documentation | tests/coaching.test.mjs, tests/postgres.integration.mjs, tests/walkthrough.cjs, PROJECT_CONTEXT.md, README.md, PILOT_AUDIT.md, NORTHFLANK.md |

The separate ignored staging file contains locally generated application and worker secrets. Keep this file out of any sharing or publishing process.
