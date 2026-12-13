// scripts/discover.js - logs in and saves what the pages really contain, so the tests can be tuned.
// Usage:  npm run discover            (admin)
//         npm run discover -- driver  (driver)
// Output: discovery/<role>-summary.txt and discovery/<role>-page-N.html
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const fs = require('fs');
const { chromium } = require('@playwright/test');

(async () => {
  const role = process.argv[2] === 'driver' ? 'driver' : 'admin';
  const user = role === 'driver'
    ? { email: process.env.DRIVER_EMAIL, password: process.env.DRIVER_PASSWORD }
    : { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD };
  if (!user.email || !user.password) throw new Error(`Missing ${role} credentials in .env`);

  fs.mkdirSync('discovery', { recursive: true });
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 800 } })).newPage();
  const base = 'https://occupai-backend-final-last.onrender.com/';
  const out = [];

  await page.goto(base, { waitUntil: 'domcontentloaded', timeout: 90_000 });
  await page.evaluate(() => document.querySelectorAll('form').forEach((f) => (f.noValidate = true)));
  await page.locator('input[type="email"], input[name="email"], input[name="username"]').first().fill(user.email);
  await page.locator('input[type="password"]').first().fill(user.password);
  await page.getByRole('button', { name: /sign in/i }).click();
  await page.waitForTimeout(6000);

  const describe = async (label) => {
    const data = await page.evaluate(() => ({
      url: location.href,
      title: document.title,
      headings: [...document.querySelectorAll('h1,h2,h3')].map((h) => h.innerText.trim()).filter(Boolean),
      links: [...document.querySelectorAll('a[href]')].map((a) => `${a.innerText.trim().replace(/\s+/g, ' ')} -> ${a.href}`),
      buttons: [...document.querySelectorAll('button')].map((b) => b.innerText.trim() || b.getAttribute('aria-label') || '(icon)'),
      inputs: [...document.querySelectorAll('input,select,textarea')].map((i) => `${i.tagName} type=${i.type} name=${i.name} id=${i.id}`),
      text: document.body.innerText.slice(0, 1500),
    }));
    out.push(`===== ${label} =====`, JSON.stringify(data, null, 2), '');
    return data;
  };

  const home = await describe('after login');
  fs.writeFileSync(`discovery/${role}-page-0.html`, await page.content());
  const origin = new URL(page.url()).origin;
  const links = [...new Set(home.links.map((l) => l.split(' -> ').pop().split('#')[0]))]
    .filter((h) => h.startsWith(origin) && h !== page.url().split('#')[0] && !/log ?out|sign ?out/i.test(h)).slice(0, 12);
  for (const [i, href] of links.entries()) {
    try {
      await page.goto(href, { waitUntil: 'domcontentloaded', timeout: 45_000 });
      await page.waitForTimeout(3000);
      await describe(href);
      fs.writeFileSync(`discovery/${role}-page-${i + 1}.html`, await page.content());
    } catch (e) { out.push(`===== ${href} =====`, `FAILED: ${e.message}`, ''); }
  }
  fs.writeFileSync(`discovery/${role}-summary.txt`, out.join('\n'));
  console.log(`Done. Look in the "discovery" folder (${role}-summary.txt). Send it to your helper to tune the tests.`);
  await browser.close();
})();