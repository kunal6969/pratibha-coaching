# Pratibha Coaching | Public booking audit

19 December 2026 · Windows rehearsal · Three services · ₹0 monthly target

Anyone following the Instagram link should be able to browse. Email verification identifies the member. Staff check actual bank credits and prepare the plans. The first priority is that a member who has transferred money can always get a decision on the original order, even if a hold expires or a calendar changes.

[Booking and refunds](#booking-payment-and-refund-fixes) · [Diet photos and group delivery](#private-coaching-and-group-delivery) · [Release checks](#public-release-checks) · [Hosting and cron](#hosting-and-cron) · [All accounts and settings](#accounts-and-private-settings)

## What already works

- The home page links to all three services. The hero takes visitors to a 60-minute consultation. The other options are 30 and 120 minutes. The local catalogue and displayed prices agree at ₹500, ₹1,000 and ₹1,500. The one-month chart costs ₹400 and Strong in 60 costs ₹5,000. Confirm those prices before posting the public link.
- Members sign in with an email code. The server controls prices, access to files, reservation conflicts and the one free reschedule. The staff desk shows the review deadline, pending email count and actions for requesting clearer proof, verifying a credit, delivering a plan and recording a completed external refund.
- To see a screenshot, sign in at [Staff desk](http://127.0.0.1:3000/admin/) using the configured staff inbox in a separate browser profile. Expand the member's order, then **Receipt and transaction reference**. The picture and submitted UTR appear inside that section. Each corrected upload replaces the prior picture. Receipt access is restricted to staff and the order owner. [Staff receipt view](app/%5Bview%5D/portal.jsx#L79) · [File access](server/api.mjs#L43)
- A screenshot starts a review. Staff independently find the credit in the receiving account, check the exact amount and 12-digit UTR, enter both and tick the bank check before verification. The payment emails acknowledge the review and then confirm the decision. Keep this manual.
- Diet members can send a voice note after verification. Staff can attach audio and release it with a written chart. Strong in 60 already checks WhatsApp visibility permission and asks staff to confirm that they added the member. The actual group operation happens in WhatsApp.

## Booking, payment and refund fixes

The table preserves the initial findings. The Northflank update rejects a different time for the same active order, clears stale selections after availability reload, hides timed-out checkout, reserves UTRs during correction, blocks past appointment verification, preserves incomplete chart text during reply uploads, blocks repeated delivery and shows completed refunds to staff. Late-credit reconciliation, full refund tracking, consent policy, deliberate plan revisions and provider verification remain open.

These findings come from normal order flows in a disposable local database, Chrome checks using synthetic screen data, and a review of the handlers. Each row includes a way to check the proposed fix.

| Original finding | Fix and check |
| --- | --- |
| A customer chooses a different 60-minute time with an existing hold. The server silently returns the first order. Reproduced locally. | Show the existing time and status. Offer **Resume** or an explicit change for an unpaid hold. Retrying the same reservation should return it once. A different selection must never appear confirmed for the old time. [Reservation lookup](server/api.mjs#L102) |
| A time disappears while the member signs in. The refreshed list can show no selected time while **Reserve** still submits the old one. Reproduced with a simulated availability change. | Clear stale selections, refresh slots after a conflict and require a new choice. Keep the server's conflict check. [Calendar](app/%5Bview%5D/portal.jsx#L20) |
| The checkout form stayed enabled past its 20-minute deadline in a browser simulation. Late proof was rejected with HTTP 403 in the local API. Expired orders were absent from the staff list. | Refresh on expiry and when returning from the UPI app. Hide payment actions and provide **Already paid** with the original order ID. Staff need order lookup and a late-payment queue for expired or accidentally cancelled holds. Recheck availability after bank reconciliation. Never ask the member to pay twice. [Checkout](app/%5Bview%5D/portal.jsx#L165) · [Staff list](server/api.mjs#L26) |
| A submitted UTR can be reused for another review while the first receipt awaits correction. The first member's resubmission then failed with HTTP 409. Neither review automatically granted access. | Keep a history of submitted references. Flag competing claims for a bank check. Allow a documented correction or release of a mistyped UTR. Only one verified order may consume a real credit. Test both a corrected typo and two members claiming one credit. [Reference checks](server/api.mjs#L133) |
| Review and correction can reserve a slot or the last seat indefinitely. Staff can request better proof or record a refund, but lack a close-as-unpaid action. | Give staff a follow-up date, escalation and a reasoned closure after reconciliation. Keep unresolved credits visible. Release inventory only on a verified outcome. [Orders](server/api.mjs#L20) |
| In a time-controlled test, staff could verify a credit after the appointment ended. The local message still said the call was booked. | Separate payment status from appointment status. Offer an agreed replacement or a refund if the time has passed or a group has begun. Recheck before confirming. [Verification](server/api.mjs#L168) |
| Calendar creation can fail after a credit or move is saved. The member can receive a booking or reschedule confirmation while Google still needs attention. The current flow already offers staff a manual sync retry. | Show **Payment verified — scheduling pending** until Google confirms. Give staff a visible conflict queue, retry status and a way to agree an alternative without consuming the member's free move. Test an occupied time, revoked access and a delayed Meet link. [Calendar sync](server/api.mjs#L210) · [Google requests](server/calendar.mjs#L39) |
| Staff can record a completed refund through a prompt with the original UTR. Members have no refund request or status tracker. The staff list omits refunded orders. | Publish eligibility, deadlines and handling for missed calls, wrong amounts, duplicate transfers, unavailable slots and group withdrawal. Track request, decision, amount, reason, operator, external refund reference and date. Show the outcome to the member and keep the record searchable. Staff handle any money movement outside the site and reconcile calendar and group access. [Refund handler](server/api.mjs#L199) |
| Repeating the same group delivery produced two update emails in the local test. A genuine edit currently overwrites the earlier plan. | Make retries of one submission harmless. Keep deliberate revisions distinct. Test a double click and a retry after a lost connection, then an intentional edited plan. [Delivery](server/api.mjs#L187) |

## Private coaching and group delivery

| Area | What to add or confirm |
| --- | --- |
| Five optional diet photos | The current diet form accepts audio. Add up to five optional image slots after payment verification, such as front, back, left, right and a 45-degree view. Offer clear clothed-photo guidance, preview, replace, remove and skip. Let the member omit their face. A member who skips photos should still get the chart. Keep payment screenshots separate. |
| Photo privacy | Explain purpose, actual viewers, retention period, withdrawal and deletion before upload. Record the consent version and time. Restrict each file to its owner and authorized reviewers. Remove location metadata, constrain size and image dimensions, decode and scan privately, and include backups in the deletion procedure. Test a sixth photo, a different member, a failed upload and deletion. |
| Intake and assessment | Ask about goals, training experience, equipment and availability. A coach can use optional images as context. Base training level on the member's experience and current activity. Define who reviews nutrition information and approves each plan. |
| Diet delivery | An unsaved chart disappeared when staff attached a voice reply in a browser simulation. Preserve drafts across attachment changes. Allow a requested replacement for an unclear voice note. State the delivery window, when the month starts, what revisions are included and how the member can respond. [Staff editor](app/%5Bview%5D/portal.jsx#L76) |
| Printable plans | Chrome print mode showed two delivered plans when a member had two. Each **Print or save as PDF** action should print only the selected plan. [Print styles](app/theme.css) |
| Group onboarding | A generic welcome message passed delivery without a schedule or weekly link. Capture the schedule and meeting details explicitly. Add an onboarding checklist, number correction, permission history, removal date and withdrawal path. Record actual addition separately from plan delivery. Keep WhatsApp additions and removals manual. |
| Group dates | Display the enrolment cutoff and the reason a group is closed or full. Sales currently close 12 hours before midnight IST on the start date. Keep each reservation tied to its own cohort when dates change. Make the 60-day end and staff removal process explicit. |
| Staff responsibility | One configured address has the staff role. Use a single designated operator for this setup. If more people need direct access, give them named roles, separate bank checks from coaching access, and record the preparer and approver. Track actions and revoke access when staff change. |

## Public release checks

1. Add clear support, service, cancellation, rescheduling, refund and privacy information before checkout. The portal has an email help link. The home page lacks a direct support link and the service forms lack policy links. Document consent and deletion for receipts, audio, nutrition information, phone numbers and any future photos. Set a retention period for each category.
2. Assign a primary and backup reviewer for the promised 12-hour response, including weekends. Give the queue an overdue view, order or UTR search and alerts for new receipts, corrections, pending Calendar sync, mail failures and failed backups. Staff currently have to open or refresh the desk. A daily check alone can miss the deadline.
3. Keep exact-origin and session checks. Protect the staff mailbox with multi-factor authentication. Restrict logs and backups. Apply request limits at the host as well as in the app. Limit upload processing concurrency. The current code checks image signatures, file sizes and audio stream duration. Add full image validation and private scanning before real intake. [Upload handler](server/files.mjs) · [OWASP file upload guidance](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html)
4. Confirm the award wording and photo rights with Pratibha. In particular reconcile the **Ms. Asia** heading with the gallery's third-place caption, and check **Ms. World**, **After winning Miss World** and **3× Ms. India** against the exact events, categories, placements and years. Confirm whether the first group is mixed-gender given the footer's focus on women and mothers. [Home page](public/story.html#L55) · [Gallery captions](public/journey.js#L10)
5. Make all three services easy to find on mobile. Chrome hid the header's Services link at 390×844 and 820×1180. It was visible at 1440×900. The lower service links worked. Keep the three services, existing typography and images, independent comparison controls and 21 slides.
6. Complete the Hindi experience for customer-facing dates, weekday names, validation, errors and transactional emails. Check keyboard navigation, screen reader labels, microphone permissions, upload recovery and the switch to and from UPI inside Instagram's browser on Android and iPhone.
7. Add a public sharing image, social preview and descriptive page titles. The three service pages currently inherit the same title and search exclusion as private pages. Decide whether to index the public offers. Keep private pages excluded. Keep prices consistent across the server catalogue, story and translated checkout copy.

### Recovery and administration

- **Email and sign-in.** Show the resend wait, clear an old code after an address change, and provide a way to sign in again after a session expires without losing a prepared plan. Distinguish lost connectivity from a rejected order. Check the saved state before retrying an upload or payment action. The current request may wait for several pending emails after the database change. Move slow delivery work off the checkout response while preserving the durable queue. [Sign-in](app/%5Bview%5D/portal.jsx#L129) · [Email queue](server/mail.mjs#L16)
- **Receipts and refunds.** Offer a full-size, readable receipt preview on phones and an order history with dated decisions. Include the latest image and the outcome of earlier corrections according to the retention policy. Agree on a way to handle overpayments, short payments and one transfer claimed by two people. Reconcile refunds against the receiving account and original order.
- **Call changes.** Show the old and proposed times together and the 12-hour deadline. Specify what staff do if Pratibha needs to cancel, a call is missed or the Meet link is pending. Delivery currently removes the join and retry controls. Prevent premature delivery from hiding an upcoming appointment. Include time off and other calls in the selected calendar. [Member actions](app/%5Bview%5D/portal.jsx#L180)
- **Queue size.** The staff endpoint currently returns all matching jobs, including completed orders. Separate upcoming, overdue, completed and exception cases, paginate older records and show only the details needed for the current task. [Staff query](server/api.mjs#L26)
- **Deployment diagnostics.** The doctor checks configuration and ffprobe. Also verify the absolute data directory is writable and persistent, that the QR lives outside public files and opens as the intended image, and that the public hostname remains exact after HTTPS forwarding. The live configuration currently requires all three integrations together. [Configuration checks](server/config.mjs#L16)

## Verification record

Local doctor and all eight automated tests passed. Automated tests cover code reuse, staff access, calendar retry and failure with mocked Google responses, consultations, diet audio, capacity, expired holds and gallery assets. Chrome measured equal comparison panes and counted 21 slides at all three widths. The earlier rehearsal checked customer and staff sessions and restored a disposable SQLite snapshot. The additional cases above used synthetic orders or simulated browser responses. The standing rehearsal remains at [127.0.0.1:3000](http://127.0.0.1:3000/).

Before a public launch, use restricted HTTPS staging with separate storage, app secret, test inbox and dedicated calendar. After approval, test actual mail delivery, retries, busy exclusions, one Meet event across a reschedule, pending links and a lost permission. Also check simultaneous bookings, the final seat, delayed transfers, UTR corrections, media permissions, consent, refund records, disk persistence after a restart and a fresh restore. Keep real customers out of staging. Measure capacity before an Instagram campaign. [Rollback and recovery](PROJECT_CONTEXT.md#staging-and-rollback)

## Hosting and cron

The owner selected Render Free and Supabase. See [Render setup](RENDER.md). The old preview ping remains disabled. Mail retries run at startup and every minute while awake. Sleeping can delay mail.

## Accounts and private settings

The original settings below describe the disk pilot. For hosted staging use the Gmail API and dedicated Calendar with a single Google grant. See [the hosted checklist](RENDER.md).

The site already uses Next.js, React, Nodemailer and Node SQLite. The owner supplies accounts and approves access in their own browser. The existing pilot needs no additional ChatGPT or WordPress plugin, customer Google login, separate Meet key, WhatsApp API, payment gateway key, SMS key, image analysis service or paid AI subscription.

Keep the running rehearsal in `MODE=local`. For staging, use an isolated project copy and its ignored `.env.local`, or the host's private server settings. Put the QR file and data outside `public/`. Use a different secret, data directory and set of test accounts for each environment. Keep credential values, OAuth URLs, codes and screenshots out of chat, client-side variables and source control. The names below match [.env.example](.env.example).

### Hosting and staff

| Setting | Purpose and source |
| --- | --- |
| `MODE` | Controls simulated or real integrations. Keep local rehearsal on `local`. Use `live` only on an authorized isolated HTTPS deployment after configuring all required services. |
| `APP_ORIGIN` | The browser origin from your chosen hostname, including scheme and any non-default port. Omit a trailing slash or path. It must match the origin of the submitted form. |
| `DATA_DIR` | Absolute path to your private persistent volume directory for SQLite, including receipts and audio. Check access and restart persistence. |
| `APP_SECRET` | Server secret used to protect code and session digests in live mode. Generate independently with `npm run setup` in a clean private project copy. That helper creates a random secret without printing it and preserves an existing file. |
| `FFPROBE_PATH` | Path to the current ffprobe binary from the host's FFmpeg installation. The app uses it to validate audio streams and duration. Install ffmpeg as well for tests. |
| `ADMIN_EMAIL` | An owner-controlled, MFA-protected staff inbox. Anyone who controls its sign-in codes can approve payments and see private submissions. |
| `SUPPORT_EMAIL` | Monitored public support inbox for help and email replies. Assign an operator and backup. |
| `OPEN_HOUR`, `CLOSE_HOUR` | Choose whole-hour IST boundaries for the Monday–Saturday call schedule. The current rehearsal offers 09:00–17:00 with half-hour starts and 24 hours' lead time. |
| `COHORT_START`, `COHORT_CAPACITY` | Supply the actual India start date in `YYYY-MM-DD` and positive seat limit. The practice date is generated. Public booking can still have a small capped cohort. |

### Gmail for login and order messages

1. Use a dedicated sending mailbox. In Google Account → Security, enable 2-Step Verification. If the account supports it, create an app password for this site in the private Google account screen. Enter it directly as `SMTP_PASS`. This credential is separate from the normal mailbox password. If that option is unavailable, use another verified SMTP sender or implement mail OAuth. [Google app passwords](https://support.google.com/accounts/answer/185833)
2. For Gmail set `SMTP_HOST` to `smtp.gmail.com`, `SMTP_PORT` to `587`, `SMTP_USER` to the full sending address and `MAIL_FROM` to that verified address. Nodemailer requires STARTTLS on 587. The app also supports immediate TLS on 465 with providers that offer it. [Google SMTP settings](https://support.google.com/mail/answer/7104828?hl=en) · [Nodemailer](https://nodemailer.com/smtp)
3. With approval, verify that a controlled inbox receives the login, payment review, verification and plan messages. Check replies, spam placement and a controlled retry. Personal Gmail has sending limits. Sign-ins, resends, updates and corrections all consume capacity. Monitor delivery during an Instagram campaign and keep the support inbox accessible. [Gmail limits](https://support.google.com/mail/answer/22839?hl=en)

### Google Calendar and Meet

1. Use the Google account that will host calls. On a computer create a dedicated test calendar. Open its Settings → Integrate calendar and use the Calendar ID as `GOOGLE_CALENDAR_ID`. Check the account can write to it and create Meet links. The app checks a single calendar. Add other unavailable times to that calendar. [New calendar](https://support.google.com/calendar/answer/37095?hl=en) · [Calendar ID](https://support.google.com/calendar/answer/44105?hl=en)
2. In Google Cloud create or select the owner's project and enable Google Calendar API. In Google Auth Platform, complete Branding, Audience and Data Access. For External Testing, add the calendar owner as a test user. The helper requests `calendar.events` to manage appointments and `calendar.freebusy` to check availability. These scopes can cover multiple calendars in the authorizing account. [Consent settings](https://developers.google.com/workspace/guides/configure-oauth-consent) · [Scopes](https://developers.google.com/workspace/calendar/api/auth)
3. Under Clients create a **Web application** OAuth client. Register exactly `http://127.0.0.1:47831/oauth/callback` as an authorized redirect URI. Save `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` privately in the isolated local copy. Leave `GOOGLE_REFRESH_TOKEN=` empty. [Google web OAuth](https://developers.google.com/identity/protocols/oauth2/web-server)
4. Run `npm run google` on the computer that opens the browser. Open the printed consent URL privately and grant access within five minutes. The helper saves `GOOGLE_REFRESH_TOKEN` into that copy's ignored file. Transfer the four settings through the host's private settings. External Testing refresh tokens for these Calendar permissions expire after seven days. Confirm the account's ongoing consent configuration before public booking. [Local helper](scripts/google.mjs) · [Token expiry](https://developers.google.com/identity/protocols/oauth2)
5. Calendar creates the Meet conference. A personal account supports a two-person 120-minute session. When a third participant joins, the standard no-subscription limit is 60 minutes. Plan weekly group calls accordingly. Keep the coach's preparation outside a long two-person consultation. [Calendar conferences](https://developers.google.com/workspace/calendar/api/guides/create-events) · [Meet limits](https://support.google.com/meet/answer/7317473?hl=en)

### Merchant UPI and WhatsApp

1. Obtain `UPI_ID` and `PAYEE_NAME` from your verified merchant bank or payment provider. Download the matching static QR. In Google Pay for Business use **QR code → Download or share**. Store a PNG, JPEG or WebP outside the public site and set `QR_FILE` to its absolute server path. [Merchant QR guide](https://support.google.com/pay-offline-merchants/answer/9232302?hl=en-GB)
2. On an approved staging checkout scan the QR from another phone. Separately open the checkout's UPI link. Compare the resolved UPI address and recipient with the merchant account in both flows. Check that the phone link shows the correct order amount. A static QR may require entering the amount. Stop before authorization and close both flows.
3. The WhatsApp group administrator uses their normal account to add consenting members after verification, share schedules and weekly links, and handle removal. The site's checkbox records the operator's confirmation through the delivery action. The site cannot check the actual WhatsApp roster.

### Redacted local configuration check

| Status | Local setting names |
| --- | --- |
| Present | `MODE`, `APP_ORIGIN`, `DATA_DIR`, `APP_SECRET`, `ADMIN_EMAIL`, `SUPPORT_EMAIL`, `OPEN_HOUR`, `CLOSE_HOUR`, `COHORT_CAPACITY`, `FFPROBE_PATH`, `SMTP_PORT`, `GOOGLE_CALENDAR_ID` |
| Missing | `COHORT_START`, `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REFRESH_TOKEN`, `PAYEE_NAME`, `UPI_ID`, `QR_FILE` |

Present includes rehearsal defaults. Hosted account access, mailbox delivery, real busy times, Meet creation, merchant matching and external schedules still require staging checks. A new deployment also needs the actual hosting origin, private persistent path, independent secret, staff and support inboxes, hours and cohort settings.
