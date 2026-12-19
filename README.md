# Pratibha Thapliyal coaching

Start with the project root in your editor. Paste the contents of **AI_CODER_PROMPT.md** into the coding assistant. **PROJECT_CONTEXT.md** is the product and engineering guide. Both are included here along with the UI, API, database setup, tests, fonts and photographs.

## Run on your computer

Install Node.js 24 with npm, and FFmpeg with both ffmpeg and ffprobe on your PATH. In a terminal at the level of package.json, run these one at a time.

On Windows, install the [Node.js 24 LTS Windows package](https://nodejs.org/en/download) and download the [Windows FFmpeg essentials build](https://www.gyan.dev/ffmpeg/builds/) linked by FFmpeg. Extract the archive and add its `bin` folder to your Windows user Path. Open a fresh PowerShell and check `node --version`, `npm --version`, `ffmpeg -version` and `ffprobe -version`. If `npm ci` asks for `pnpm-lock.yaml`, run `Get-Command npm -All` and put the Node installation directory ahead of the conflicting shortcut for that shell.

On the prepared Windows computer, PowerShell can block the optional tools script and the default `npm.cmd` shortcut can launch pnpm. Run the following commands from the project root in each new PowerShell window. These changes last for the current window only. They use the portable Node 24, npm and fallback media tools for synthetic samples.

```powershell
$toolsRoot = Join-Path $env:LOCALAPPDATA 'PratibhaCoaching\tools'
$nodeRoot = Join-Path $toolsRoot 'node-v24.14.0-win-x64'
$ffmpegRoot = Join-Path $toolsRoot 'npm-media\node_modules\@ffmpeg-installer\win32-x64'
$probeRoot = Join-Path $toolsRoot 'npm-media\node_modules\@ffprobe-installer\win32-x64'
if (!(Test-Path -LiteralPath "$nodeRoot\npm.cmd")) { throw 'Portable npm is missing' }
$env:Path = "$nodeRoot;$ffmpegRoot;$probeRoot;$env:Path"
& "$nodeRoot\node.exe" --version
& "$nodeRoot\npm.cmd" --version
& "$nodeRoot\npm.cmd" run doctor
```

For the commands below use `& "$nodeRoot\npm.cmd"` in place of `npm` on this computer. This selects the correct launcher even if a conflicting alias exists. The active rehearsal captures local messages in `.data/server.log`. Never share this log. Stop the running server before reinstalling dependencies or rebuilding.

```sh
npm ci
npm run setup
npm run doctor
npm test
npm run build
npm start -- --hostname 127.0.0.1
```

Open **http://127.0.0.1:3000/**. Use that exact address in `APP_ORIGIN`, without the trailing slash. In an older rehearsal configuration, update the origin privately before starting. Stop with Ctrl+C. For later development use `npm run dev -- --hostname 127.0.0.1` instead of the last two commands. Run one server at a time. On a different port, change `APP_ORIGIN` and pass `--port` to the server. `npm run setup` keeps any existing `.env.local` unchanged.

This starts a private rehearsal. Use fictional details only. Sign in to [My coaching](http://127.0.0.1:3000/today/) with `member@example.test` and to the [Staff desk](http://127.0.0.1:3000/admin/) with `admin@example.test` in a separate browser profile. Look for `[LOCAL MAIL]` in the server terminal or its redirected private log. Use a fictional receipt and treat the review, emails, Calendar, Meet, bank and WhatsApp steps as practice. The practice database lives under `.data` and survives restarts. A restart requires a fresh sign-in. The browser scheme, host and port must agree with `APP_ORIGIN` for state-changing requests.

## Test a complete order

1. Open the homepage and choose Book a consultation. Select a duration and available time, then continue with member@example.test. Read its six-digit code in the terminal running the website. Confirm the reservation after signing in.
2. On My coaching, enter a fictional 12-digit UTR such as 100000000001 and select a harmless sample picture such as public/assets/hills.webp. Submit, then read the first simulated email in the terminal.
3. In a separate browser profile or private window open http://127.0.0.1:3000/admin/ and use admin@example.test. Read its own code in the terminal. Expand the order. Re-enter the fictional reference and correct amount, then confirm the simulated credit and verify.
4. Refresh the member dashboard. The second simulated email confirms verification. Practice changing the slot before delivering a plan. In Staff, write the follow-up and deliver it. Reload My coaching to see the result.
5. Repeat for /diet/ with a different reference. Upload a short test recording only after verification. Staff can attach a voice reply before releasing the written chart. The member can print the delivered plan.
6. Repeat for /strong-60/ with a fictional 10-digit Indian number. In rehearsal, simulate the WhatsApp step using the checkbox. A real group admin would add the member manually before confirming. Include a welcome note, weekly link and schedule in the delivery.

The portable story preview is optional. Run `npm run preview` to regenerate it. It embeds the public storytelling assets. Its service links point to the previous hosted design demo, which may show earlier offers. Run the Next app to use the new flows and prices. Never serve private files, .data or this whole repository with a static file server.

## Render staging

Use Render Free with Supabase Postgres and private Storage. See [account setup, configuration, testing and rollback](RENDER.md). Run `npm run render:init` to create a separate ignored settings file, then `npm run render:check` for a redacted checklist. Rehearsal stays independent. Render checkout is synthetic and restricted to approved testers.

## Operating boundary

The original SQLite path requires one Node process with a persistent disk. Run behind HTTPS with secure storage for a real pilot. See the context guide before connecting external accounts. A static export or an ephemeral serverless filesystem will lose critical data. The code contains no live keys, bank connection or automatic transaction validation. No live site is changed by these commands.
