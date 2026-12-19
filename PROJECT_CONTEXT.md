# Pratibha Thapliyal | Product and engineering context

## Public booking decisions on 19 December 2026

The owner wants anyone arriving from Instagram to be able to book, with a ₹0 monthly target. Prioritize booking, manual bank verification and refund handling. Gmail is the intended sender. Google Calendar OAuth will handle Meet for individual calls. Staff already see each submitted screenshot by expanding the order and then **Receipt and transaction reference**. The owner is considering up to five optional, private diet photos from different angles. The current diet intake accepts audio. Review consent, storage, retention and manual coaching use before enabling photos.

The owner switched to **Render Free and Supabase Free** because Northflank verification was unavailable. GitHub and Render are accessible. The next step is a separate free Supabase project for this staging site. Prefer Singapore for both providers if offered. Keep the budget at ₹0. Stop on a paid upgrade or charge. Staging deployment, external messages, actual events and public release still need separate approval.

Use the generated Render HTTPS origin for staging once assigned. Keep `APP_ORIGIN` blank in the staging template until then. Keep the local rehearsal at `http://127.0.0.1:3000`. The owner left test scheduling to us. Keep 09:00–17:00 IST Monday through Saturday and 15 places for the test group. The real cohort date, public schedule, review coverage and terms remain open.

Use one Google account for Gmail sending and Calendar/Meet. Follow [Render setup and recovery](RENDER.md). The Docker image starts Next.js and a separate loopback-only validation process within one free web service. The mail queue retries at startup and every minute while the service is awake. No keep-alive service or paid cron is configured. Render sleep delays retries. Use Supabase PostgreSQL and a private S3-compatible bucket.

Use `MODE=local` and the original `.env.local` for rehearsal. `npm run render:init` creates the separate ignored `.env.render.local` without overwriting it. `npm run render:check` reports names and status only. Use `npm run google -- --render` for an authorised browser grant. The Docker target uses `DEPLOYMENT=render`, an explicit test email allowlist and synthetic checkout only. In staging `MODE=live` enables real integrations. Wait for permission before deploying. Keep UPI settings out of staging.

The Render changes passed nine local tests and an isolated Next build. The sandbox initially prevented pg_ctl startup. The approved disposable Postgres run passed with local worker and mocked cloud APIs. 100 simultaneous API reads across 1,000 synthetic sessions had p95 of 82 ms. Live Render capacity, Docker boot, Supabase connections, cloud restore and provider delivery remain untested. Northflank references below are historical.

The follow-up review verified signed Supabase S3 bucket access and denial of an unsigned request. A read-only database connection stopped at TLS certificate verification while `DATABASE_CA` was missing. Obtain the official project CA using [the Render setup guide](RENDER.md) and recheck the schema and grants. A hosted URL was unavailable during the review. The ignored environment files were untouched.

The API now handles JSON and uploads forwarded without Content-Length using bounded reads. Invalid payloads get client errors. A committed order keeps its success status when the immediate email retry fails. The portal shows a readable fallback for non-JSON error responses. Eleven automated tests and an isolated production build passed. The browser walkthrough ran at 390, 820, and 1440 px with synthetic users, receipts and voice notes. Local rehearsal emails were captured in the private log.

Render checked out commit `a51f49d7e059094d3fafc6253613ff9e368b2ac0`. That commit included only files in the repository root. Docker could not copy `app/`, `public/`, `server/` or `scripts/` because those directories were absent from GitHub. Restore the actual project directories at the repository root. Environment values are configured separately in Render.

The image for `b537183` built successfully on Render. The service then exited during local configuration validation, before using a database connection. The launcher now reports missing or invalid settings without values. The image supplies its staging mode, Gmail transport and loopback worker address. The generated Render HTTPS URL supplies the default origin. Explicit `APP_ORIGIN` overrides it and must still match browser requests exactly. Use the service's Environment Variables for credentials and the staging allowlist.

## What the owner wants

Help Indian beginners coming from Instagram understand Pratibha's story and choose a service. Pratibha leads consultations and approves follow-up plans. An experienced coach prepares briefs and supports delivery. The owner handles technology. Keep the first group small, about 10–15 mixed-gender members. Prioritise legibility, candid pricing and low recurring cost. No paid language model, synthetic customer testimonials, invented results or automatic health advice.

The latest instructions supersede the earlier sample screens. This version combines the mountain storytelling page with a Next.js App Router member and admin application. The standalone HTML is a visual review copy. The linked Athletic Surrealism demo and Vercel portfolio have separate histories. Do not overwrite either one or restore earlier sample prices accidentally.

## Customer journey

| Entry | Price | Before payment | After staff verification |
| --- | --- | --- | --- |
| /calls/ | ₹500 for 30 min, ₹1,000 for 60 min, ₹1,500 for 120 min | Choose duration, IST calendar day and available start, verify email, reserve | Private consultation with Pratibha, Google Meet link when ready, written follow-up |
| /diet/ | ₹400 for one month | Read the service description and verify email | Record or upload a voice note in English, Hindi or Hinglish, receive a written diet chart and optional coach audio |
| /strong-60/ | ₹5,000 for 60 days | Enter an Indian WhatsApp number, consent to group visibility, verify email, reserve | Staff add the member manually to WhatsApp and share the daily workout and meal schedule, group activities and weekly Google Meet details |
| /today/ and /account/ | Included | Same email code for first registration and return visits | View orders, submit proof, recover after refresh, find active plans and track fulfilment |
| /admin/ | Staff | Verify the configured admin email in a separate browser profile | Check bank credits, request better proof, verify, handle calendar exceptions, deliver plans and record external refunds |

The storytelling header shows Pratibha's name, Services and My coaching. The hero uses a single consultation CTA and the exact one-hour price. The calendar initially selects the 60-minute tier, never a paid order. Keep Before and After side by side at 50/50 with independent arrows. The previous My Journey slides 8 (gym trophy) and 19 (competition pose) were removed using their original indices. Eighteen retained photos plus three new originals make 21. New entries 19, 20 and 21 are the Bengaluru stage pose, the gold stage pose in Telangana and the chief guest portrait. Preserve real faces and photo pixels. Review historic award wording and rights to family and event imagery with the owner before launch.

## Source map

| File | Responsibility |
| --- | --- |
| public/story.html, style.css, coaching-bridge.css | Story, hero typography, responsive framing and booking links. The root rewrite serves story.html. |
| public/journey.js, script.js, layouts.js, media.js | Gallery data and interaction, comparison, motion, media. Photos and fonts are local. Some video thumbnails use YouTube. |
| app/[view]/page.jsx and portal.jsx | Allowed pages and React UI, availability, OTP, checkout, voice capture, member view and staff review. Member forms include a Hindi switch. Staff, the story, some errors and email copy are in English. |
| app/api/[op]/route.js and server/api.mjs | Same-origin requests, authorisation, state changes, catalogue in whole INR, message scheduling, private file responses. |
| server/store.mjs, server/db.mjs, ops/northflank.sql | Original SQLite tables and digests, async query and transaction layer, separate Postgres staging schema. |
| server/media.mjs, scripts/media.mjs, server/objects.mjs | Bounded private worker for audio validation and receipt re-encoding, object uploads and authorised reads. |
| server/config.mjs | Environment validation, IST day calculation, cohort and operating hours. |
| server/calendar.mjs | Google OAuth refresh, FreeBusy, calendar event insertion, reschedule and Meet link retrieval. |
| server/files.mjs | Receipt signatures, audio format and packet duration checks using ffprobe. |
| server/mail.mjs | Nodemailer SMTP or Gmail API using Nodemailer MIME, local terminal delivery, transaction email queue and retries. |
| scripts/ | Setup, diagnostics, local OAuth helper, mail retry worker and portable preview builder. |
| tests/ | Local business-flow tests with temporary data and mocked Google responses. |

## State and trust

- Only the server sets prices. Change prices in the server catalogue, homepage and corresponding member copy together. Signed-in identity comes from the session cookie. The admin role comes from the configured address. There is one staff role. Coach preparation and Pratibha's approval happen operationally outside the app.
- GET /api/state/ returns the current view. GET /api/file/ checks ownership or staff access. GET /api/qr/ requires a signed-in live checkout. POST actions use a trailing slash, exact Origin and the X-PT header with value 1. Actions include code, verify, logout, slots, order, cancel, proof, correct, verifyPayment, voice, reply, move, sync, deliver, refunded and retry.
- Identity is email plus a single-use code. Codes expire after 10 minutes with five attempts and resend limits. Sessions last seven days for members and eight hours for staff. No password database. Local codes and messages appear only in the server terminal. Treat logs as private.
- An order starts as draft with a 20-minute hold. Unpaid drafts can expire or be cancelled. Submission moves it to review and queues email one, promising a reply within 12 hours. A clearer receipt can be requested with a reason. A corrected submission re-enters review. Review and correction orders continue to reserve inventory until resolved. Staff must follow up and release stale cases after reconciliation.
- A screenshot alone never unlocks benefits. Staff independently check the receiving account for the exact credited amount and 12-digit UTR. The second message confirms verification. Verified orders can receive a plan. Delivered orders retain plan access in My coaching. The one-month and 60-day terms describe the service duration. Group expiry, removals and archival are manual. The app records refunds only after staff complete them externally and cancel any event or group access.
- Calls use half-hour starts, Monday to Saturday, 09:00–17:00 IST by default, a rolling 31-day window and 24-hour lead time. Those are adjustable pilot assumptions. Local availability uses the schedule and SQLite. Live availability also removes busy periods in the selected Google calendar. One free change requires at least 12 hours' notice. Late or missed calls go to support. Confirm the new selection and check for calendar conflicts before promising a time.
- The local database controls reservations. Google updates are a separate operation after verification or reschedule. A pending link or outside conflict needs staff intervention. Retry sync in Staff, check the actual calendar, and arrange an alternative with the member or refund if needed. A deterministic event ID reduces duplicates. The user retrieves the Meet link from My coaching. Group links and WhatsApp additions are manual.
- Receipt images are limited to 5 MiB. Audio uploads are limited to 12 MiB and five minutes. Recordings use a microphone on localhost or HTTPS. Browser audio support varies. Files are stored as private SQLite blobs on disk or opaque keys in a private bucket on hosted staging. The owner can enter a plan and attach a diet audio reply before delivery. Plan text is printable. It is the team's job to prepare the actual content.

## Settings for a working pilot

The settings below describe the persistent disk option. The [Northflank guide](NORTHFLANK.md) takes precedence for hosted staging.

Run npm run setup once, then edit the untracked .env.local privately. Use the deployment secret store for the hosted environment. Never put secrets in public, a NEXT_PUBLIC variable, a prompt, a screenshot or source control. Use separate practice and live accounts, storage and secrets.

| Variables | What the owner or coder supplies |
| --- | --- |
| MODE, APP_ORIGIN | The rehearsal template uses `MODE=local` and `APP_ORIGIN=http://127.0.0.1:3000`. For an isolated HTTPS staging or production deployment, use `MODE=live` and the exact browser origin with no path or trailing slash. Update both the server port and origin when changing the local port. |
| DATA_DIR, APP_SECRET | Absolute persistent directory outside public with restricted permissions, plus a high-entropy random secret. The setup helper generates a local secret. Use a fresh independent production secret. |
| ADMIN_EMAIL, SUPPORT_EMAIL | Private staff inbox protected with MFA, and an actively monitored public support address. Never use a shared customer inbox as admin. |
| COHORT_START, COHORT_CAPACITY | Confirmed YYYY-MM-DD India date and seat limit, default 15. Local rehearsal supplies a date a week ahead. Sales close 12 hours before the start. Keep historical cohort records when changing dates. |
| OPEN_HOUR, CLOSE_HOUR, FFPROBE_PATH | Whole hours in IST and the server's ffprobe executable. Install FFmpeg on the host. |
| SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM | SMTP host, 465 with TLS or 587 with STARTTLS, credentials and a verified sender. Use a dedicated app credential. Test receipt in an owner-controlled inbox. |
| PAYEE_NAME, UPI_ID, QR_FILE | Exact merchant display name, verified UPI address and absolute path to the merchant PNG, JPEG or WebP QR outside public. Verify the QR destination separately. No GPay API key or WhatsApp API key is used. |
| GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REFRESH_TOKEN, GOOGLE_CALENDAR_ID | OAuth web client and offline permission for the calendar where Pratibha hosts calls. Use primary or its precise ID. Make sure this calendar reflects any other busy time. |

## Connect Google privately

Enable Google Calendar API for the owner's Google Cloud project. In Google Auth Platform configure Branding, Audience and Data Access. Add the owner as a test user if using External Testing and check Google's refresh token expiry rules for that mode. Under Clients, create a Web application client and add the exact authorized redirect URI `http://127.0.0.1:47831/oauth/callback`. Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in the private `.env.local` of an isolated config copy. Leave `GOOGLE_REFRESH_TOKEN=` blank. Run `npm run google` on the computer that opens the browser. The owner opens the displayed consent URL privately, selects the calendar owner and grants the requested events and free/busy scopes. The helper checks state and uses PKCE, writes the refresh token locally and closes. It expires after five minutes and refuses to overwrite a token. Keep consent URLs private. Transfer the resulting secret to the host using its private settings. Set `GOOGLE_CALENDAR_ID` to the dedicated test calendar's ID under Calendar Settings → Integrate calendar. Confirm the owner has write access and that the calendar supports Google Meet. Use controlled test events without customer guests. [Google OAuth setup](https://developers.google.com/identity/protocols/oauth2/web-server) · [Calendar event creation](https://developers.google.com/workspace/calendar/api/guides/create-events)

## SMTP, payment and operations setup

- Put `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER` and `SMTP_PASS` from the selected provider's SMTP settings into the host's private settings. For `MAIL_FROM`, verify the mailbox or domain with that provider and complete its DNS verification if required. The app uses implicit TLS on 465 or requires STARTTLS on 587. Keep TLS certificate verification enabled. Use a controlled inbox to check actual delivery from `MAIL_FROM` after approval. [Nodemailer SMTP](https://nodemailer.com/smtp)
- Allocate a persistent private volume and set `DATA_DIR` to its absolute path. Use an independent `APP_SECRET` for each deployment. Run setup in a fresh private config copy to generate a secret, then transfer it through the host's private settings. Keep the secret stable across ordinary deploys to preserve sessions. Restrict the directory to the service account and authorized backup operators.
- Schedule `npm run mail` once per minute from the project root using the same private runtime settings and volume. Prevent overlapping scheduled invocations. Failed jobs retry at about one minute, two minutes, four minutes and so on up to one hour. The queue reserves a picked job for two minutes while sending. Staff can retry due jobs in the Staff desk. Name a primary and backup person to monitor pending mail and the 12-hour receipt review queue. Delivery is at least once, so reconcile a duplicate notification by order ID.
- Get `UPI_ID`, `PAYEE_NAME` and the static merchant QR from the verified merchant PSP or bank account. Set those variables in private host settings and set `QR_FILE` to the absolute path of the PNG, JPEG or WebP uploaded to private storage. On a separate phone, scan the QR and open the checkout's UPI link, then compare the merchant name and UPI address displayed by the payment app. Stop at the confirmation screen. Staff review the actual credited amount and UTR in the bank before releasing benefits. [Google Pay merchant requirements](https://support.google.com/pay/business/answer/9054584?hl=en-IN)

## Staging and rollback

Give staging a separate HTTPS origin, app secret, storage, staff inbox, mail credentials, dedicated calendar and controlled recipients. Restrict access to the staging site. Obtain approval before sending a message, creating an event or publishing. Verify SMTP receipt and recovery from a deliberate failure, one event with a Meet link and the same event after reschedule, busy-time exclusion, protected receipt and audio access, duplicate reference rejection, group consent and capacity, and backup restoration.

Use SQLite's online backup API for a consistent snapshot of the database in WAL mode. Keep snapshots outside the public tree with access controls and encryption. Restore into a separate disposable `DATA_DIR` and check integrity, order counts, attachment counts and representative reads before relying on the backup. For rollback, stop checkout traffic and the mail scheduler, preserve a fresh snapshot, then roll back the application with the existing data if compatible. If a database restore is necessary, restore to another volume and reconcile credits, calendar events and queued mail written since the backup before reopening checkout. Preserve the old volume. [Node.js SQLite backup API](https://nodejs.org/docs/latest-v24.x/api/sqlite.html#sqlitebackup-sourcedb-path-options)

## Launch checklist

1. Run the README rehearsal and tests. Confirm the hours, enrolment cutoff, 12-hour staff coverage, pricing, written support, schedule, reschedule and refund terms. Establish a privacy notice and consent, retention and deletion process for receipts, audio, contact details and nutrition information. Have the diet content reviewed by a qualified professional.
2. For the disk option deploy one long-running Node 24 process with a writable persistent volume, FFmpeg, HTTPS and backups. Configure the proxy for multipart bodies up to 12,600,000 bytes and preserve the origin. Protect staff email and logs. Add edge throttling, hardened file scanning and storage encryption before collecting real sensitive data. Verify restores. There is no automatic retention cleanup for the order history or uploads.
3. Use a private staging environment and run npm run doctor. It checks local configuration only. Confirm actual SMTP delivery, failure and retry using a test inbox. Schedule npm run mail every minute from the project directory with the same private data path and configuration. Pending jobs retry on later passes. Delivery is at least once. Monitor pending mail and the review queue daily and within every promised 12-hour window.
4. Test busy Google events, calendar failure, two customers choosing one slot, a reschedule, meeting creation, revoked calendar access, the last group place, expired checkout after transfer, and unauthorised file access. Reconcile any paid-but-expired orders manually. Never tell someone to pay twice. Verify the merchant name on a second device before authorising any real payment.
5. Verify behaviour and capacity on the actual host before any campaign. Shared SQL, private storage and the media worker have local integration coverage. Confirm provider limits, monitoring, restore and mixed load. No external service or payment has been verified.

The app checks WhatsApp permission at reservation and staff confirmation at delivery. It currently keeps the resulting reservation and delivery audit events. Confirm the policy wording and any required versioned consent record before collecting real phone numbers. Confirm a retention and deletion schedule, operator access controls, upload scanning and review coverage before collecting personal data. The pilot prices are ₹500, ₹1,000 and ₹1,500 for the three consultation durations, ₹400 for the one-month diet chart, and ₹5,000 for Strong in 60. The owner should verify the award captions and photo rights before public release.

The original scope was reduced to three services. There is no paid AI, automated nutrition diagnosis, leaderboard, calorie tracker, automated WhatsApp invitation or automatic bank reconciliation in this release.

## Windows rehearsal on 19 December 2026

During the Sandbox settings check, Windows blocked the PowerShell helper and the system npm shortcut launched pnpm. It moved seven dependencies into `node_modules/.ignored`. Each package name and version was checked against package.json and returned to the original location. The [Windows instructions](README.md#run-on-your-computer) now select the portable npm executable explicitly. The subsequent doctor check, all nine tests and the local home, customer, staff, health and state checks passed. The private staging check reports outstanding external configuration as expected.

Ran on Windows build 26300 with Node 24.14.0 and npm 11.9.0. The initial `npm ci` reached a shortcut for pnpm and reported a missing pnpm lockfile. A concurrent npm retry also hit a directory-in-use error. The sequential install with official Node and npm passed, and `package-lock.json` retained its original SHA-256. Setup created a fresh ignored `.env.local` and the rehearsal used the local SQLite database under `.data`.

The first doctor and diet checks failed because FFmpeg and ffprobe were missing. The direct Windows build downloads were interrupted and the incomplete archives failed checksum verification. The npm-distributed Windows tools supplied FFmpeg 4.1-era and ffprobe 5.1-era binaries for synthetic rehearsal. Doctor, all eight tests and the production build passed. Use a current FFmpeg build for staging and production with untrusted uploads.

| Evidence | Result |
| --- | --- |
| Chrome at 390, 820 and 1440 px | Home CTA opened booking. Comparison panes measured equal and the arrows advanced independently. All 21 gallery positions, wraparound and the photo viewer worked. Screenshots are under `.data/rehearsal-evidence`. |
| Consultation in Chrome | All duration prices, available dates and start times, overlap exclusion, separate customer and staff sessions, receipt review and verification log entries, incorrect UTR rejection, file access checks, one free move and member follow-up passed. |
| Diet in Chrome | After adding ffprobe to the server's PATH, a synthetic member WAV, coach WAV and written one-month chart passed. A different member could access neither attachment. The owner could access the coach reply after delivery. |
| Group in Chrome | Reservation required WhatsApp visibility consent. Delivery required staff confirmation of addition. The member saw the delivered schedule. A disposable automated test covered the final seat and release after refund recording. |
| Origin, session and protected files | Chrome rehearsal rejected an alternate origin, a missing action header and unauthenticated booking. Anonymous and unrelated member sessions were denied receipts. Built client JavaScript was checked for private variable names and the configured app secret. |
| Mail and calendar | Local log verified the two payment emails for each product. An injected local delivery failure exercised queue delay, successful retry and sent-job handling. Automated Calendar tests mocked Google responses for retry, reschedule and unavailable free/busy. |
| Restore | A SQLite online backup was restored to a disposable file. The integrity and foreign-key checks, order and queue counts, three delivered products and five matching attachment contents passed. |

Live staging still requires private account configuration and owner approvals. See [Northflank setup](NORTHFLANK.md).

## Northflank implementation on 19 December 2026

- The existing npm lockfile was updated for pg, aws4fetch and sharp. The story assets, comparison, gallery and typography are unchanged. The Dockerfile uses Node 24, FFmpeg and an unprivileged runtime. Docker is unavailable on this Windows computer, so the image and Linux deployment still need verification.
- Concurrent single-use sign-ins, booking, last-seat allocation, payment verification, delivery and external refund recording now check current state inside a transaction. A different slot for an existing reservation returns a conflict. A reference awaiting correction remains reserved. Attaching a voice reply preserves the draft chart in the open staff page. Repeated delivery is rejected. Deliberate plan revisions still need an explicit workflow.
- The disposable Windows Postgres harness initially tried an unsupported password input and inherited a process pipe. Using a temporary private file and closing the inherited handles fixed both test setup errors. The original eight tests and an additional past-appointment test, a clean npm install, doctor and Next.js build passed. The isolated integration test uses real Postgres with a restricted role, a real loopback media worker and intercepted Google and S3 requests. It covers concurrent code consumption, overlapping reservations, last seat, erroneous image, private files, failed mail and recovery, duplicate bank decisions, rollback and refund races.
- A local run completed 100 parallel in-process member state reads with 1,000 synthetic sessions and matching orders. The final run saw a 125 ms 95th percentile and 156 ms maximum. It excluded HTTP, internet latency, file traffic, real sign-ins, remote database pooling and provider limits. It establishes no capacity guarantee for the hosted site.
- Keep the original SQLite volume intact. A new staging database starts empty. Never import synthetic identities into a real customer database. A populated live system needs a separately verified migration before any switch.

- The first browser rerun closed the newly persistent diet form by clicking its summary a second time. The updated walkthrough checks that a partial chart survives the upload. The corrected run passed at 390, 820 and 1440 px. A disposable SQLite restore matched all five attachments. Live Postgres restores and object recovery still need isolated staging.
- Checkout hides a timed-out hold, clears unavailable times on a calendar refresh and provides support links for expired and cancelled holds. The server blocks confirmation of past appointments and started cohorts. Refunded orders remain visible to staff. New group reservations record the WhatsApp number visibility consent event in the same transaction. These additions do not replace approved terms, a complete late-payment process or refund policy.
- A later run found a test assumption that three start times would remain on the first available day. The walkthrough now selects an available start and verifies that it changed. The final rerun passed the full flow and backup checks without resetting practice data. The [Windows tools helper](ops/use-local-tools.ps1) selects the local Node 24 installation for the current shell. [Evidence and file inventory](NORTHFLANK.md#local-evidence-and-changed-files) cover the final checks.

