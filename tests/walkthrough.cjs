const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require('playwright-core');

const origin = 'http://127.0.0.1:3000';
const evidence = path.resolve('.data/rehearsal-evidence');
const serverLog = path.resolve('.data/server.log');
const proof = path.resolve('public/assets/hills.webp');
const memberAudio = path.join(evidence, 'member-sample.wav');
const coachAudio = path.join(evidence, 'coach-sample.wav');
const tag = Date.now().toString(36);
const memberEmail = 'member+' + tag + '@example.test';
const staffEmail = 'admin@example.test';
const plan = {
  call: 'Synthetic consultation follow-up for the rehearsal.',
  diet: 'Sample one-month chart for the rehearsal. Example chart text.',
  group: 'Rehearsal welcome and sample weekly schedule.'
};
const encoding = fs.readFileSync(serverLog)[0] === 255 ? 'utf16le' : 'utf8';
const ok = label => console.log('PASS ' + label);
const realAssetErrors = [];
const go = (page, url) => page.goto(origin + url, {waitUntil:'domcontentloaded'});
async function poll(fn, message) {
  const limit = Date.now() + 12000;
  while (Date.now() < limit) {
    const value = await fn();
    if (value) return value;
    await new Promise(resolve => setTimeout(resolve, 130));
  }
  throw new Error(message);
}
function synthesizeWav(file, tone) {
  const samples = 16000, frequency = 8000;
  const frame = Buffer.alloc(44 + 2 * samples);
  frame.write('RIFF', 0); frame.writeUInt32LE(frame.length - 8, 4);
  frame.write('WAVEfmt ', 8); frame.writeUInt32LE(16, 16);
  frame.writeUInt16LE(1, 20); frame.writeUInt16LE(1, 22);
  frame.writeUInt32LE(frequency, 24); frame.writeUInt32LE(2 * frequency, 28);
  frame.writeUInt16LE(2, 32); frame.writeUInt16LE(16, 34);
  frame.write('data', 36); frame.writeUInt32LE(2 * samples, 40);
  for (let i = 0; i < samples; i++) {
    frame.writeInt16LE(Math.round(2500 * Math.sin(2 * Math.PI * tone * i / frequency)), 44 + 2 * i);
  }
  fs.writeFileSync(file, frame);
}
async function status(context, route, code, options) {
  const response = await context.request.fetch(origin + '/api/' + route, options);
  assert.equal(response.status(), code, route.split('?')[0]);
  return response;
}
const post = (data, from = origin, header = true) => ({
  method:'POST', data, headers:{origin:from, ...(header ? {'x-pt':'1'} : {})}
});
async function login(page, email) {
  const previous = fs.statSync(serverLog).size;
  await page.getByLabel('Email', {exact:true}).fill(email);
  await page.getByRole('button', {name:'Send a code'}).click();
  await page.getByLabel('Six-digit code').waitFor();
  const pattern = /\[LOCAL MAIL\] (\S+) Your Pratibha coaching code (\d{6}) is your sign-in code/g;
  const pin = await poll(() => [...fs.readFileSync(serverLog).subarray(previous).toString(encoding).matchAll(pattern)]
    .find(match => match[1] === email)?.[2], 'Local code entry missing');
  await page.getByLabel('Six-digit code').evaluate((input, code) => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, code);
    input.dispatchEvent(new Event('input', {bubbles:true}));
  }, pin);
  await page.getByRole('button', {name:'Verify email'}).click();
  await page.getByText(email, {exact:true}).waitFor();
}
async function waitForSave(page) {
  await page.getByRole('status').filter({hasText:'Changes saved.'}).waitFor();
}
async function verifyStaff(page, name, ref, price, reject = false) {
  await page.reload({waitUntil:'domcontentloaded'});
  const job = page.locator('.sheet > fieldset > details').filter({has:page.locator('summary').filter({hasText:name})})
    .filter({hasText:memberEmail});
  await job.locator('summary').first().click();
  await job.getByText('Receipt and transaction reference').click();
  await poll(() => job.getByRole('img', {name:'UPI receipt'}).evaluate(img => img.complete && img.naturalWidth > 0),
    'Staff receipt failed to load');
  await job.getByLabel('Amount credited in rupees').fill(price);
  await job.getByLabel('I checked the credit in the receiving account.').check();
  const bankRef = job.getByLabel('Credited UTR from bank');
  if (reject) {
    await bankRef.fill('900123456788');
    await job.getByRole('button', {name:'Verify and notify'}).click();
    await page.getByRole('alert').filter({hasText:'Check the credited amount and reference'}).waitFor();
    ok('staff rejects incorrect UTR for the correct amount');
  }
  await bankRef.fill(ref);
  await job.getByRole('button', {name:'Verify and notify'}).click();
  await waitForSave(page);
  await job.locator('summary').first().filter({hasText:'Payment verified'}).waitFor();
  return job;
}
const articleFor = (page, title) => page.locator('article').filter({has:page.getByRole('heading', {name:title, exact:true})});
async function uploadProof(page, article, ref) {
  await article.getByLabel('UPI reference (12 digits)').fill(ref);
  await article.getByLabel('Payment screenshot, up to 5 MB').setInputFiles(proof);
  await article.getByRole('button', {name:'Submit for review'}).click();
  await article.getByText('Payment under review', {exact:true}).waitFor();
  await waitForSave(page);
  return (await article.locator('small').first().textContent()).trim();
}
async function finish(page, job, field, text) {
  await job.getByLabel(field).fill(text);
  await job.getByRole('button', {name:'Deliver to member'}).click();
  await waitForSave(page);
}
async function assertEmail(subject, id) {
  await poll(() => {
    const log = fs.readFileSync(serverLog, encoding);
    return log.includes('[LOCAL MAIL] ' + memberEmail + ' ' + subject + ' Order ' + id);
  }, 'Missing simulated email: ' + subject);
}
(async () => {
  fs.mkdirSync(evidence, {recursive:true});
  synthesizeWav(memberAudio, 440);
  synthesizeWav(coachAudio, 660);
  const browser = await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless:true, args:['--no-default-browser-check', '--disable-background-networking']});
  try {
    const member = await browser.newContext({viewport:{width:390,height:844}, isMobile:true, hasTouch:true, reducedMotion:'reduce'});
    const staff = await browser.newContext({viewport:{width:1440,height:900}, reducedMotion:'reduce'});
    const anon = await browser.newContext();
    const outsider = await browser.newContext();
    for (const context of [member, staff, anon, outsider]) {
      await context.route(url => url.origin !== origin && ['http:', 'https:'].includes(url.protocol), route => route.abort());
      context.on('response', response => {
        const url = new URL(response.url());
        if (url.origin === origin && response.status() >= 400 && /\.(webp|woff|ttf|css|js)$/.test(url.pathname))
          realAssetErrors.push(url.pathname + ' ' + response.status());
      });
    }
    const customer = await member.newPage(), desk = await staff.newPage();
    await status(anon, 'state/', 200);
    await status(anon, 'slots/', 403, post({product:'60'}, 'http://localhost:3000'));
    await status(anon, 'slots/', 403, post({product:'60'}, origin, false));
    await status(anon, 'order/', 401, post({product:'diet'}));
    ok('exact Origin, request header and session are enforced');

    for (const width of [390, 820, 1440]) {
      const view = await browser.newContext({viewport:{width,height:width === 390 ? 844 : 900},
        isMobile:width === 390, hasTouch:width <= 820, reducedMotion:'reduce'});
      await view.route(url => url.origin !== origin && ['http:', 'https:'].includes(url.protocol), route => route.abort());
      const page = await view.newPage();
      page.on('pageerror', error => realAssetErrors.push(error.name + ': ' + error.message));
      await go(page, '/');
      const home = page.locator('#home').getByRole('link', {name:'Book a consultation'});
      await home.waitFor();
      assert.match(await page.locator('#home .reserve').textContent(), /60 minutes for ₹1,000/);
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({path:path.join(evidence, 'home-' + width + '.png')});
      const before = page.locator('#before-photos'), after = page.locator('#after-photos');
      const a = await before.boundingBox(), b = await after.boundingBox();
      assert.ok(Math.abs(a.width - b.width) <= 1 && Math.abs(a.y - b.y) <= 1 && a.x < b.x, 'Comparison widths at ' + width);
      await page.getByRole('button', {name:'Next Before photo'}).click();
      await page.getByRole('status', {name:'Before photo 2 of 2'}).waitFor();
      await page.getByRole('status', {name:'After photo 1 of 3'}).waitFor();
      await page.getByRole('button', {name:'Next After photo'}).click();
      await page.getByRole('status', {name:'After photo 2 of 3'}).waitFor();
      await page.getByRole('status', {name:'Before photo 2 of 2'}).waitFor();
      await page.locator('.comparison').screenshot({path:path.join(evidence, 'comparison-' + width + '.png')});
      assert.equal(await page.locator('#slides .journey-card').count(), 21);
      const next = page.getByRole('button', {name:'Next photo', exact:true});
      for (let i = 0; i < 20; i++) await next.click();
      assert.match(await page.locator('#journey-count').textContent(), /21\s*\/\s*21/);
      await next.click();
      assert.match(await page.locator('#journey-count').textContent(), /01\s*\/\s*21|^1\s*\/\s*21/);
      await page.locator('.journey-card[data-active=true]').click();
      await page.locator('#viewer[open]').waitFor();
      await page.getByRole('button', {name:'Close photograph'}).click();
      await home.click();
      await page.getByRole('heading', {name:'Talk to Pratibha'}).waitFor();
      await page.locator('.cal button:not([disabled])').first().waitFor();
      assert.equal(await page.locator('button[aria-pressed=true]').first().textContent(), '60 min / ₹1,000');
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'Booking overflows at ' + width);
      await page.screenshot({path:path.join(evidence, 'calls-' + width + '.png'), fullPage:true});
      await view.close();
      ok('home CTA, fonts, 50/50 comparison, independent arrows, 21-slide viewer and booking layout at ' + width + 'px');
    }

    await go(customer, '/');
    await customer.locator('#home').getByRole('link', {name:'Book a consultation'}).click();
    const chooseSlot = async (page, position = 0) => {
      await page.locator('.cal button:not([disabled])').first().click();
      const time = page.getByRole('button', {name:/^\d{1,2}:\d{2}\s?[ap]m$/i}).nth(position);
      await time.click();
      return (await time.textContent()).trim();
    };
    const calendars = {};
    for (const [duration, price] of [['30','₹500'],['60','₹1,000'],['120','₹1,500']]) {
      const durationButton = customer.getByRole('button', {name:duration + ' min / ' + price});
      await durationButton.click();
      assert.equal(await durationButton.getAttribute('aria-pressed'), 'true');
      const response = await status(member, 'slots/', 200, post({product:duration}));
      calendars[duration] = (await response.json()).slots;
      assert.ok(calendars[duration].length > 0);
    }
    assert.ok(calendars['30'].length > calendars['60'].length && calendars['60'].length > calendars['120'].length);
    await customer.getByRole('button', {name:'60 min / ₹1,000'}).click();
    await customer.locator('.cal button[disabled]').first().waitFor();
    await chooseSlot(customer);
    await customer.getByRole('button', {name:/Continue with email/}).click();
    await login(customer, memberEmail);
    await customer.getByRole('button', {name:/Reserve and continue/}).click();
    await customer.waitForURL('**/today/');
    const call = articleFor(customer, '60 minute call');
    await call.getByText('Awaiting payment').waitFor();
    const state = await status(member, 'state/', 200);
    const initial = (await state.json()).orders.find(order => order.product === '60');
    const newSlots = (await (await status(anon, 'slots/', 200, post({product:'30'}))).json()).slots;
    assert.ok(!newSlots.includes(initial.slot) && !newSlots.includes(initial.slot + 30 * 60000));
    ok('all call tiers, unavailable date, IST slot and overlap exclusion after hold');

    await go(desk, '/admin/');
    await login(desk, staffEmail);
    const isolatedPage = await outsider.newPage();
    await go(isolatedPage, '/today/');
    await login(isolatedPage, 'other+' + tag + '@example.test');
    await go(isolatedPage, '/admin/');
    await isolatedPage.getByText('Staff only.').waitFor();
    assert.equal((await (await status(member, 'state/', 200)).json()).staff, false);
    assert.equal((await (await status(staff, 'state/', 200)).json()).staff, true);
    ok('customer and staff sign in in separate contexts and member cannot open staff queue');

    const callRef = '710'+String(Date.now()).slice(-9);
    const callId = await uploadProof(customer, call, callRef);
    await assertEmail('Payment under verification', callId);
    assert.equal(await call.getByRole('button', {name:'Reschedule once'}).count(), 0);
    const proofUrl = 'file/?id='+callId+'&kind=proof';
    await status(anon, proofUrl, 401);
    await status(outsider, proofUrl, 404);
    const ownerProof = await status(member, proofUrl, 200);
    assert.match(ownerProof.headers()['cache-control'], /private, no-store/);
    await verifyStaff(desk, '60 minute call', callRef, '1000', true);
    await assertEmail('Payment verified', callId);
    await customer.reload({waitUntil:'domcontentloaded'});
    await call.getByText('Practice booking. No external meeting created.').waitFor();
    ok('receipt review and verification emails in private log and owner/staff-only receipt');
    await call.getByRole('button', {name:'Reschedule once'}).click();
    // Previous rehearsals can leave only one open start on this date.
    // The current booking is already excluded. Verify the move below.
    await chooseSlot(customer);
    await call.getByRole('button', {name:'Confirm free change'}).click();
    await waitForSave(customer);
    await call.getByText('Contact support for changes.').waitFor();
    const moved = (await (await status(member, 'state/', 200)).json()).orders.find(order => order.id === callId);
    assert.ok(moved.slot !== initial.slot && moved.moved === 1);
    await status(member, 'move/', 400, post({id:callId, slot:initial.slot}));
    await desk.reload({waitUntil:'domcontentloaded'});
    const callJob = desk.locator('.sheet > fieldset > details').filter({hasText:memberEmail}).filter({hasText:'60 minute call'});
    await callJob.locator('summary').first().click();
    await finish(desk, callJob, 'Written follow-up plan', plan.call);
    await customer.reload({waitUntil:'domcontentloaded'});
    await call.getByText(plan.call).waitFor();
    ok('one free move, second move rejected, member sees staff follow-up after reload');

    await go(customer, '/diet/');
    await customer.getByRole('heading', {name:'One month / ₹400'}).waitFor();
    await customer.getByRole('button', {name:/Reserve and continue/}).click();
    await customer.waitForURL('**/today/');
    const diet = articleFor(customer, 'Personal diet chart');
    await diet.getByText('Awaiting payment').waitFor();
    assert.equal(await diet.getByRole('button', {name:'Record a voice note'}).count(), 0);
    const dietRef = '720'+String(Date.now()).slice(-9);
    const dietId = await uploadProof(customer, diet, dietRef);
    const dietJob = await verifyStaff(desk, 'Personal diet chart', dietRef, '400');
    await assertEmail('Payment under verification', dietId);
    await assertEmail('Payment verified', dietId);
    await customer.reload({waitUntil:'domcontentloaded'});
    await diet.getByLabel('Or choose an audio file').setInputFiles(memberAudio);
    await diet.getByRole('button', {name:'Share with the coaching team'}).click();
    await waitForSave(customer);
    await diet.getByText(/Voice note received/).waitFor();
    const voiceUrl = 'file/?id='+dietId+'&kind=voice';
    await status(outsider, voiceUrl, 404);
    assert.equal((await status(staff, voiceUrl, 200)).headers()['content-type'], 'audio/wav');
    await desk.reload({waitUntil:'domcontentloaded'});
    await dietJob.locator('summary').first().click();
    await dietJob.getByLabel('One-month diet chart').fill('Partially written chart');
    await dietJob.getByText('Add voice reply').click();
    await dietJob.getByLabel('Or choose an audio file').setInputFiles(coachAudio);
    await dietJob.getByRole('button', {name:'Attach voice reply'}).click();
    await waitForSave(desk);
    const replyUrl = 'file/?id='+dietId+'&kind=reply';
    await status(member, replyUrl, 403);
    assert.equal(await dietJob.getByLabel('One-month diet chart').inputValue(), 'Partially written chart');
    ok('attaching voice reply preserves the unfinished chart');
    await finish(desk, dietJob, 'One-month diet chart', plan.diet);
    await customer.reload({waitUntil:'domcontentloaded'});
    await diet.getByText(plan.diet).waitFor();
    await diet.getByRole('button', {name:'Print or save as PDF'}).waitFor();
    await diet.locator('audio').waitFor();
    await status(member, replyUrl, 200);
    await status(outsider, replyUrl, 404);
    ok('one-month diet, synthetic member note, private coach reply unlocks with chart delivery');

    await go(customer, '/strong-60/');
    await customer.getByRole('heading', {name:'60 days / ₹5,000'}).waitFor();
    await customer.getByLabel('WhatsApp number (+91)').fill('900'+String(Date.now()).slice(-7));
    const groupButton = customer.getByRole('button', {name:/Reserve and continue/});
    assert.equal(await groupButton.isDisabled(), true);
    await status(member, 'order/', 400, post({product:'group', phone:'9000000000', consent:false}));
    await customer.getByLabel(/Other members may see my number/).check();
    await groupButton.click();
    await customer.waitForURL('**/today/');
    const group = articleFor(customer, 'Strong in 60');
    const groupRef = '730'+String(Date.now()).slice(-9);
    const groupId = await uploadProof(customer, group, groupRef);
    const groupJob = await verifyStaff(desk, 'Strong in 60', groupRef, '5000');
    await assertEmail('Payment under verification', groupId);
    await assertEmail('Payment verified', groupId);
    await groupJob.locator('summary').first().click();
    await groupJob.getByLabel('Welcome, schedule and weekly Meet link').fill(plan.group);
    await groupJob.getByRole('button', {name:'Deliver to member'}).click();
    await desk.getByRole('alert').filter({hasText:'Confirm WhatsApp enrolment first.'}).waitFor();
    await groupJob.getByLabel('I added this member to WhatsApp.').check();
    await finish(desk, groupJob, 'Welcome, schedule and weekly Meet link', plan.group);
    await customer.reload({waitUntil:'domcontentloaded'});
    await group.getByText(plan.group).waitFor();
    assert.deepEqual(realAssetErrors, []);
    ok('WhatsApp visibility consent, manual addition gate and member group schedule');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(String(error.stack).replace(/\d{6,}/g,'[redacted]')); process.exitCode = 1; });
