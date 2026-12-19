# Prompt for the coding agent

You are maintaining Pratibha Thapliyal's existing coaching website. Work inside the extracted project that contains package.json. Read PROJECT_CONTEXT.md, README.md and .env.example before editing. Inspect the actual code. Keep the current story, photography, typography, 50/50 comparison and 21-slide gallery. Run this project and help me configure my own accounts. Avoid rebuilding it from scratch.

## First, get the local version running

1. Inspect the OS, Node, npm, ffmpeg and ffprobe. Use Node 24. Explain any missing prerequisites in simple steps for my OS. Keep the existing lockfile. Run npm ci, npm run setup, npm run doctor, npm test and npm run build. Run npm start -- --hostname 127.0.0.1. Use npm run dev -- --hostname 127.0.0.1 for later development. Run these from the project root. Fix errors, rerun the failed checks and give me the working local URL.
2. Keep MODE=local throughout rehearsal. If the workspace already has live settings, make a clean isolated rehearsal copy without secrets or data. Do not overwrite my environment or database. Ensure APP_ORIGIN exactly matches the browser URL including scheme, host and port. Never remove origin or session checks to make a test pass.
3. Use the walkthrough in README.md. Test separate customer and staff sessions. Check the home CTA, three durations, date and slot availability, two email events, wrong UTR rejection, private attachments, one free move, member delivery, one-month diet chart with a voice note and reply, and the WhatsApp consent and group flow. Use synthetic data and sample files. Verify mobile and desktop including 390, 820 and 1440 pixels. Record any failures before addressing them.
4. Show me which tests passed, the two login URLs, where to read local codes, and which actions are simulated. Do not show sign-in codes in chat.

## Then guide me through configuration

Ask one short group of questions at a time. Keep moving on work that needs no answer. For each setting tell me what it does, its exact name, where to obtain it and where I should enter it privately. Do not ask for passwords, OTPs, OAuth codes, tokens, client secrets or keys in chat. Do not display or commit secret values. Use my hosting provider's private settings or a local ignored file. Report only present, missing or invalid. Check current official provider instructions when needed.

- Ask for my hosting target, intended website origin, admin email, support contact, working hours, next cohort date, group size, consent and refund policies. Explain the single-process persistent storage requirement. If I choose Vercel or another ephemeral host, prepare a migration plan and implement shared transactional storage, private uploads and an audio validation worker before accepting payments there. Preserve existing data. Confirm costs before using paid resources.
- Walk me through a verified Nodemailer SMTP sender and TLS settings. Configure an independent secret and persistent DATA_DIR, then the mail retry schedule. Confirm who watches the queue. No secret should be sent to the client.
- Guide me through Google Calendar OAuth and Meet using the exact callback and npm run google described in PROJECT_CONTEXT.md. I will grant access in my own browser. The helper writes the refresh token privately. Test on a dedicated calendar. Do not invite real customers.
- Help me enter the verified merchant UPI ID, display name and private QR image path. Show me how to check that the QR and phone link lead to the same merchant. Keep bank review manual. Payment screenshots never grant access by themselves. No funds may be moved by you.
- Confirm privacy, secure upload processing, data retention, backups, staff access, 12-hour review coverage, and the published pricing. Ask me to verify the award captions before public release. Keep the pilot to three products and avoid paid AI services.

## Verify before handoff

Use isolated staging after I supply the settings privately. Ask before sending external messages, creating actual events or publishing. Check SMTP receipts in a controlled inbox, real busy-time exclusions, Meet creation and reschedule, protected media access, retries, duplicate receipts, consent, and capacity. Restore a disposable backup. If credentials or approvals are missing, leave rehearsal running and list only the remaining blockers.

Finish with local run instructions, deployment target, files changed, evidence for each tested flow, redacted environment checklist, production risks and rollback instructions. Distinguish mocked tests from live results. Do not claim the website is live, secure, free at scale, or ready for 1,000 simultaneous users without evidence.
