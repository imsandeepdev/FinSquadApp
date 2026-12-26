// Smoke test for FinSquad-Prototype.html: opens it in headless Chrome and walks the real app like a user
// (login, customer onboarding, loan application, group + pledge signatures + GRT, income, KFS, collection),
// failing on any console error. Needs Chrome: set CHROME_PATH if it is not in the macOS default location.
//
//   npm run build && npm run verify
import { chromium } from 'playwright-core';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const chrome = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const browser = await chromium.launch({ executablePath: chrome, headless: true });
const page = await browser.newPage({ viewport: { width: 700, height: 960 } });

const problems = [];
page.on('console', m => { if (m.type() === 'error') problems.push(`console.error: ${m.text().slice(0, 200)}`); });
page.on('pageerror', e => problems.push(`page error: ${String(e).slice(0, 300)}`));

await page.goto(`file://${path.join(here, 'FinSquad-Prototype.html')}`);
const app = page.frameLocator('iframe');

// Exact text first (button labels), then "contains": the smallest match wins, like a finger on the screen.
const tap = async (text, exact = false) => {
  let target = app.getByText(text, { exact: true });
  if (!exact && (await target.count()) === 0) target = app.getByText(text);
  await target.last().click({ timeout: 8000 });
  await page.waitForTimeout(450);
};
const see = text => app.getByText(text).first().waitFor({ timeout: 8000 });
const sign = async who => {
  await tap(who);
  await page.waitForTimeout(500);
  const pad = await app.getByText('Sign here with a finger').last().boundingBox();
  const x = pad.x + pad.width / 2;
  const y = pad.y + pad.height / 2;
  await page.mouse.move(x - 60, y);
  await page.mouse.down();
  for (let i = 0; i <= 10; i++) await page.mouse.move(x - 60 + i * 12, y + Math.sin(i) * 25);
  await page.mouse.up();
  await tap('Done', true);
};

let current = 'start';
const step = async (name, fn) => {
  current = name;
  await fn();
  console.log(`ok   ${name}`);
};

try {
  await step('login', async () => {
    await app.getByPlaceholder('name@loansetu.in').fill('agent@loansetu.in');
    await app.getByPlaceholder('Password').fill('secret123');
    await tap('Log in', true);
    await see('Needs your attention');
  });

  await step('stage 1 · onboard a customer (Aadhaar OTP, live photo, credit check)', async () => {
    await tap('New customer', true);
    await tap('Save & continue');
    await tap('Verify Aadhaar');
    await tap('Send OTP');
    await app.locator('input').last().fill('123456');
    await tap('Verify OTP');
    await tap('Take live photo');
    await see('Matched');
    await tap('Use photo');
    await tap('Save & continue');
    await tap('Save & continue');
    await tap('Run credit check');
    await tap('Continue');
    await see('Step 2 of 10');
  });

  await step('stage 2 · loan application (4 parts)', async () => {
    await tap('Fill loan application');
    for (const part of ['People', 'Documents']) await tap(`Next: ${part}`);
    await tap('Save & continue');
    await see('Assess income');
  });

  await step('stage 4 · group pledge, GRT test', async () => {
    await tap('Form your group');
    await tap('Collect pledge signatures (4 of 5)');
    await sign('Geeta');
    await see('All 5 members signed');
    await tap('Back to group');
    await tap('Request GRT');
    await tap('Request GRT');
    await tap('Confirm slot');
    await tap('Start GRT');
    await tap('Submit GRT');
    await see('GRT passed');
  });

  await step('stage 5-7 · income, KFS (OTP + two signatures), status', async () => {
    await tap('Assess income');
    await tap('Next: Co-applicant');
    await tap('Next: Expenses');
    await tap('See result');
    await tap('Save assessment');
    await tap('I read the KFS out to the customer');
    await tap('Next: Consents');
    await tap('I accept joint liability');
    await tap('Send OTP');
    await sign('1 · Borrower');
    await sign('2 · Co-applicant');
    await app.locator('input').last().fill('123456');
    await tap('Confirm & send');
    await see('Step 7 of 10');
  });

  await step('stage 10 · collect, receipt, close meeting', async () => {
    await tap('Back to Home');
    await see('Needs your attention');
    await tap('Collect', true);
    await page.waitForTimeout(1500);
    await tap('Rampur Center 04');
    await tap('Geeta Nishad');
    await tap('Save & print receipt');
    await tap('Done', true);
    await tap('Close meeting & deposit');
    await tap('Close meeting', true);
    await see('Meeting closed');
  });
} catch (e) {
  problems.push(`stopped at "${current}": ${String(e.message).split('\n')[0]}`);
}

await browser.close();
if (problems.length) {
  console.error(`\nFAILED\n${problems.join('\n')}`);
  process.exit(1);
}
console.log('\nprototype OK: every step passed and the console stayed clean');
