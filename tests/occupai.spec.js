// tests/occupai.spec.js
// OccupAI presentation set: 15 ADMIN tests (TC-A01..A15) + 15 DRIVER tests (TC-D01..D15).
// One screenshot per test case -> ./screenshots/<TC-ID>.png
//
// Credentials come from .env: ADMIN_EMAIL, ADMIN_PASSWORD, DRIVER_EMAIL, DRIVER_PASSWORD

const { test, expect } = require('@playwright/test');
const fs = require('fs');

const ADMIN  = { email: process.env.ADMIN_EMAIL  || '', password: process.env.ADMIN_PASSWORD  || '' };
const DRIVER = { email: process.env.DRIVER_EMAIL || '', password: process.env.DRIVER_PASSWORD || '' };

fs.mkdirSync('screenshots', { recursive: true });

// ---------------------------------------------------------------- selectors
const SEL = {
  email:    (p) => p.locator('input[type="email"], input[name="email"], input[name="username"]').first(),
  password: (p) => p.locator('input[type="password"], input[name="password"]').first(),
  signIn:   (p) => p.getByRole('button', { name: /sign in/i }),
  logout:   (p) => p.locator('a[href*="logout" i], a[href*="signout" i], [aria-label*="log out" i], [aria-label*="sign out" i], [aria-label*="logout" i], [title*="log out" i], [title*="sign out" i], [title*="logout" i]')
                    .or(p.getByText(/sign out|log ?out/i)).first(),
  // driver payment panel
  payButton: (p) => p.getByText(/pay actual parking with gcash/i).first(),
  mobile:    (p) => p.locator('input[placeholder*="09"], input[type="tel"], input[name*="mobile" i], input[name*="phone" i]').first(),
  duration:  (p) => p.locator('select').filter({ has: p.locator('option', { hasText: /daily/i }) }).first(),
  discount:  (p) => p.locator('select').filter({ has: p.locator('option', { hasText: /none/i }) }).first(),
};

// ---------------------------------------------------------------- helpers
const bodyText = (p) => p.locator('body').innerText();
const num = (text, re) => { const m = text.match(re); return m ? Number(m[1]) : null; };

// Wait until the page stops changing (data finished loading). Digits are ignored so a ticking clock does not count.
async function settle(p, { quiet = 2500, max = 20_000 } = {}) {
  const start = Date.now();
  let last = null, since = Date.now();
  while (Date.now() - start < max) {
    const cur = (await bodyText(p).catch(() => '')).replace(/\d/g, '#');
    if (cur !== last) { last = cur; since = Date.now(); }
    else if (Date.now() - since >= quiet) return;
    await p.waitForTimeout(500);
  }
}

const readAdmin = (t) => ({
  available: num(t, /available spaces\D{0,5}(\d+)/i),
  inUse: num(t, /spaces in use\D{0,5}(\d+)/i),
  total: num(t, /total spaces\D{0,5}(\d+)/i),
  pct: num(t, /spaces in use\D{0,5}(\d+)\s*%/i),
});
const readDriver = (t) => {
  const m = t.match(/(\d+)\s*available out of\s*(\d+)/i);
  return {
    available: m ? Number(m[1]) : null,
    total: m ? Number(m[2]) : null,
    totalCard: num(t, /total spaces\D{0,5}(\d+)/i),
    used: num(t, /spaces used\D{0,5}(\d+)\s*%/i),
  };
};

// Open a page, retrying when the free Render server hiccups (net::ERR_TIMED_OUT etc.)
async function open(page, url = '/') {
  for (let attempt = 1; ; attempt++) {
    try {
      return await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45_000 });
    } catch (err) {
      if (attempt >= 3) throw err;
      await page.waitForTimeout(3000);
    }
  }
}

// Fill the login form. Works even if the username has no "@" (turns off the browser's email check).
async function fillCreds(p, user, password = user.password) {
  await p.evaluate(() => document.querySelectorAll('form').forEach((f) => (f.noValidate = true)));
  await SEL.email(p).fill(user.email);
  if (password) await SEL.password(p).fill(password);
}

async function login(page, user) {
  await open(page, '/');
  await fillCreds(page, user);
  await SEL.signIn(page).click();
  // success = the password field is gone (we left the login page)
  await page.locator('input[type="password"]').first().waitFor({ state: 'detached', timeout: 30_000 }).catch(() => {});
  await page.waitForLoadState('domcontentloaded');
  await settle(page);                // wait until the data has finished loading
}

async function logout(page) {
  await SEL.logout(page).click();
  await page.waitForLoadState('domcontentloaded');
  await page.waitForTimeout(1500);
}

// A failed login must leave us on the login page
async function expectStillOnLogin(p) {
  await expect(p.locator('input[type="password"]').first()).toBeVisible();
  await expect(p.locator('body')).toContainText(/welcome back/i);
}

// Click every icon in the left sidebar (never the logout one). One screenshot per item.
async function checkSidebarMenu(p, id) {
  const errors = [];
  p.on('response', (r) => { if (r.status() >= 500) errors.push(`${r.status()} ${r.url()}`); });
  p.on('pageerror', (e) => errors.push(`JS error: ${e.message}`));

  const items = p.locator('aside a, aside button, nav a, nav button, [class*="sidebar" i] a, [class*="sidebar" i] button');
  const total = await items.count();
  expect(total, 'No left sidebar menu items were found').toBeGreaterThanOrEqual(3);

  const problems = [];
  let opened = 0;
  for (let i = 0; i < total; i++) {
    const item = items.nth(i);
    const info = await item.evaluate((el) => ({
      label: (el.innerText || el.getAttribute('aria-label') || el.getAttribute('title') || '').trim(),
      href: el.getAttribute('href') || '',
    })).catch(() => null);
    if (!info) continue;
    if (/log ?out|sign ?out/i.test(`${info.label} ${info.href}`)) continue; // never click logout
    if (info.label.length <= 1 && !info.href) continue;                     // profile letter / empty
    const name = (info.label || info.href || `item${i + 1}`).replace(/\W+/g, '-').slice(0, 25);
    try {
      await item.click({ timeout: 10_000 });
      await p.waitForLoadState('domcontentloaded').catch(() => {});
      await settle(p, { max: 15_000 });
    } catch (e) {
      problems.push(`"${name}": could not be clicked`);
      continue;
    }
    opened++;
    await p.screenshot({ path: `screenshots/${id}-menu${opened}-${name}.png`, fullPage: true, timeout: 10_000 }).catch(() => {});
    const text = (await bodyText(p).catch(() => '')).trim();
    if (text.length < 20 || /\b404\b|not found|internal server error|something went wrong/i.test(text)) problems.push(`"${name}": page looks empty or broken`);
  }
  expect(opened, 'Fewer than 3 sidebar items could be opened').toBeGreaterThanOrEqual(3);
  expect([...problems, ...errors], `Sidebar problems:\n${[...problems, ...errors].join('\n')}`).toEqual([]);
}

// Register a test. The screenshot is ALWAYS taken (pass or fail).
//   opts.as = 'admin' | 'driver'  -> log in first
function T(id, title, fn, opts = {}) {
  test(`${id} ${title}`, async ({ page }) => {
    const user = opts.as === 'admin' ? ADMIN : opts.as === 'driver' ? DRIVER : null;
    if (opts.as === 'driver') test.skip(!DRIVER.password, 'DRIVER_PASSWORD is missing in .env');
    if (opts.as === 'admin') test.skip(!ADMIN.password, 'ADMIN_PASSWORD is missing in .env');
    if (opts.timeout) test.setTimeout(opts.timeout);
    try {
      if (user) await login(page, user); else await open(page, '/');
      await fn(page);
    } finally {
      await page.screenshot({ path: `screenshots/${id}.png`, fullPage: true, timeout: 10_000 }).catch(() => {});
    }
  });
}

const AS_ADMIN = { as: 'admin' };
const AS_DRIVER = { as: 'driver' };

// =====================================================================
// ADMIN (15)
// =====================================================================
test.describe('Admin', () => {
  T('TC-A01', 'Login page displays branding and form fields', async (p) => {
    await expect(p.locator('body')).toContainText(/welcome back/i);
    await expect(SEL.email(p)).toBeVisible();
    await expect(SEL.password(p)).toBeVisible();
    await expect(p.getByText(/forgot password/i)).toBeVisible();
    await expect(SEL.signIn(p)).toBeVisible();
  });

  T('TC-A02', 'Valid admin login opens the Parking Overview', async (p) => {
    await expect(p.locator('body')).toContainText(/parking overview/i);
    await expect(p.locator('input[type="password"]')).toHaveCount(0);
  }, AS_ADMIN);

  T('TC-A03', 'Loading indicator is shown while signing in', async (p) => {
    await p.route('**/*', async (route) => {            // slow the sign-in request so the spinner can be seen
      if (route.request().method() === 'POST') await new Promise((s) => setTimeout(s, 2500));
      await route.continue();
    });
    await fillCreds(p, ADMIN);
    const btn = await SEL.signIn(p).elementHandle();
    const before = (await btn.innerText()).trim();
    await btn.click();
    await p.waitForTimeout(600);
    await p.screenshot({ path: 'screenshots/TC-A03-loading.png' }).catch(() => {});
    const state = await btn.evaluate((el) => ({
      busy: el.disabled || el.getAttribute('aria-busy') === 'true',
      spinner: !!el.querySelector('svg, [class*="spin" i], [class*="load" i]'),
      text: el.innerText.trim(),
    }));
    expect(state.busy || state.spinner || state.text !== before, 'No loading indicator was shown on the Sign in button').toBeTruthy();
  });

  T('TC-A04', 'Password field is masked', async (p) => {
    await SEL.password(p).fill('Secret123');
    await expect(SEL.password(p)).toHaveAttribute('type', 'password');
  });

  T('TC-A05', 'Password reveal (eye) toggle works', async (p) => {
    await SEL.password(p).fill('Secret123');
    const toggle = p.locator('button[aria-label*="password" i], button[aria-label*="show" i], button[aria-label*="eye" i], .toggle-password, [data-toggle-password], [class*="eye" i]').first();
    expect(await toggle.count(), 'BUG: no password reveal (eye) toggle on the login page').toBeGreaterThan(0);
    await toggle.click();
    await expect(p.locator('input[name="password"], #password').first()).toHaveAttribute('type', 'text');
  });

  T('TC-A06', 'Blank Email and Password are rejected', async (p) => {
    await SEL.signIn(p).click();
    await p.waitForTimeout(2500);
    await expectStillOnLogin(p);
  });

  T('TC-A07', 'Wrong password for a valid admin email is rejected', async (p) => {
    await fillCreds(p, ADMIN, 'definitely-wrong-password');
    await SEL.signIn(p).click();
    await p.waitForTimeout(4000);
    await expectStillOnLogin(p);
  });

  T('TC-A08', 'SQL-like text in the login fields is handled safely', async (p) => {
    await fillCreds(p, { email: "' OR '1'='1' --" }, "' OR '1'='1");
    const resp = await Promise.all([
      p.waitForResponse((r) => r.request().method() === 'POST', { timeout: 20_000 }),
      SEL.signIn(p).click(),
    ]).then(([r]) => r).catch(() => null);
    expect(resp, 'BUG: server did not respond (page kept loading) when SQL-like text was entered').not.toBeNull();
    expect(resp.status(), 'BUG: server error on SQL-like input').toBeLessThan(500);
    await p.waitForLoadState('domcontentloaded');
    await expectStillOnLogin(p); // must NOT be logged in
  });

  T('TC-A09', 'Forgot Password link opens the recovery page', async (p) => {
    await p.getByText(/forgot password/i).click();
    await expect(p).toHaveURL(/forgot-password/);
  });

  T('TC-A10', 'Dashboard shows Parking Overview, Live status and Updated time', async (p) => {
    await expect(p.locator('body')).toContainText(/parking overview/i);
    await expect(p.locator('body')).toContainText(/live/i);
    await expect(p.locator('body')).toContainText(/updated\s*\d{1,2}:\d{2}/i);
  }, AS_ADMIN);

  T('TC-A11', 'Dashboard shows all the summary cards', async (p) => {
    const cards = {
      'Available Spaces': /available spaces/i, 'Spaces in Use': /spaces in use/i, 'Total Spaces': /total spaces/i,
      'Most Vehicles Today': /most vehicles today/i, 'Peak Vehicles Today': /peak vehicles today/i,
      "Today's Revenue": /today.?s revenue/i, 'Current Parking Price': /current parking price/i, 'Camera status': /camera status/i,
    };
    await expect.poll(async () => {
      const t = await bodyText(p);
      return Object.entries(cards).filter(([, re]) => !re.test(t)).map(([name]) => name);
    }, { timeout: 30_000, message: 'Some summary cards are missing' }).toEqual([]);
  }, AS_ADMIN);

  T('TC-A12', 'Available, In use, Total and the percentage add up', async (p) => {
    // keeps checking until the data has loaded; fails with the last problem found
    await expect.poll(async () => {
      const n = readAdmin(await bodyText(p));
      if (Object.values(n).includes(null) || !n.total) return 'numbers not loaded yet';
      if (n.available + n.inUse !== n.total) return `Available (${n.available}) + In use (${n.inUse}) should equal Total (${n.total})`;
      const want = Math.round((n.inUse / n.total) * 100);
      if (n.pct !== want) return `Percentage in use is ${n.pct}% but should be ${want}%`;
      return 'OK';
    }, { timeout: 30_000, intervals: [1000] }).toBe('OK');
  }, AS_ADMIN);

  T('TC-A13', 'Updated time refreshes automatically', async (p) => {
    const read = async () => (await bodyText(p)).match(/updated\s*(\d{1,2}:\d{2}:\d{2})/i)?.[1] || null;
    await expect.poll(read, { timeout: 30_000, message: 'No "Updated hh:mm:ss" time found on the dashboard' }).not.toBeNull();
    const first = await read();
    await expect.poll(read, { timeout: 30_000, intervals: [1000], message: 'The Updated time did not change' }).not.toBe(first);
  }, AS_ADMIN);

  T('TC-A14', 'Every left sidebar menu item opens without an error', async (p) => {
    await checkSidebarMenu(p, 'TC-A14');
  }, { ...AS_ADMIN, timeout: 240_000 });

  T('TC-A15', 'Logout returns to the Login page', async (p) => {
    await logout(p);
    await expect(p.locator('body')).toContainText(/welcome back/i);
  }, AS_ADMIN);
});

// =====================================================================
// DRIVER (15)
// =====================================================================
test.describe('Driver', () => {
  T('TC-D01', 'Valid driver login opens the parking screen', async (p) => {
    await expect(p.locator('input[type="password"]')).toHaveCount(0);
    await expect(p.locator('body')).toContainText(/open parking spaces|spaces available/i);
  }, AS_DRIVER);

  T('TC-D02', 'Parking screen shows the location and opening hours', async (p) => {
    await expect(p.locator('body')).toContainText(/105 penafrancia/i);
    await expect(p.locator('body')).toContainText(/open daily/i);
  }, AS_DRIVER);

  T('TC-D03', 'Parking screen shows how many spaces are available', async (p) => {
    await expect(p.locator('body')).toContainText(/\d+\s*spaces available/i);
    await expect(p.locator('body')).toContainText(/\d+\s*available out of\s*\d+/i);
  }, AS_DRIVER);

  T('TC-D04', 'Total Spaces, In Use and Spaces Used cards are shown', async (p) => {
    const t = await bodyText(p);
    for (const label of [/total spaces/i, /in use/i, /spaces used/i]) expect(t).toMatch(label);
  }, AS_DRIVER);

  T('TC-D05', 'Available, Total and Spaces Used numbers are consistent', async (p) => {
    // keeps checking until the data has loaded; fails with the last problem found
    await expect.poll(async () => {
      const d = readDriver(await bodyText(p));
      if (d.available === null || !d.total) return 'numbers not loaded yet';
      if (d.totalCard !== d.total) return `Total Spaces card (${d.totalCard}) does not match the "out of" number (${d.total})`;
      const want = Math.round(((d.total - d.available) / d.total) * 100);
      if (d.used !== want) return `Spaces Used is ${d.used}% but should be ${want}%`;
      return 'OK';
    }, { timeout: 30_000, intervals: [1000] }).toBe('OK');
  }, AS_DRIVER);

  T('TC-D06', 'Driver cannot open the admin pages', async (p) => {
    const leaks = [];
    for (const path of ['/admin', '/dashboard', '/admin/overview', '/admin/revenue', '/revenue', '/reports', '/settings']) {
      const r = await p.goto(path, { waitUntil: 'domcontentloaded', timeout: 45_000 }).catch(() => null);
      const text = await bodyText(p).catch(() => '');
      await p.screenshot({ path: `screenshots/TC-D06-${path.replace(/\W/g, '_')}.png`, timeout: 10_000 }).catch(() => {});
      if (r && r.status() < 400 && /parking overview|revenue dashboard|prediction center|record payment/i.test(text)) leaks.push(path);
    }
    expect(leaks, `BUG: driver can see admin pages: ${leaks.join(', ')}`).toEqual([]);
  }, AS_DRIVER);

  T('TC-D07', 'Payment panel shows the vehicle and the daily price', async (p) => {
    await expect(p.locator('body')).toContainText(/paying for/i);
    await expect(p.locator('body')).toContainText(/car/i);
    await expect(p.locator('body')).toContainText(/php\s*\d+\s*\/\s*day/i);
  }, AS_DRIVER);

  T('TC-D08', 'Duration dropdown offers Daily, Weekly and Monthly', async (p) => {
    const options = (await SEL.duration(p).locator('option').allInnerTexts()).join(' | ');
    for (const plan of [/daily/i, /weekly/i, /monthly/i]) expect(options, `Duration options: ${options}`).toMatch(plan);
  }, AS_DRIVER);

  T('TC-D09', 'Choosing the Weekly duration changes the price', async (p) => {
    const sel = SEL.duration(p);
    const label = (await sel.locator('option').filter({ hasText: /weekly/i }).first().textContent()).trim();
    await sel.selectOption({ label });
    await p.waitForTimeout(1500);
    await expect(p.locator('body')).toContainText(/php\s*\d+\s*\/\s*week/i);
  }, AS_DRIVER);

  T('TC-D10', 'Discount dropdown is set to None by default', async (p) => {
    const selected = await SEL.discount(p).evaluate((s) => s.options[s.selectedIndex].text);
    expect(selected).toMatch(/none/i);
  }, AS_DRIVER);

  T('TC-D11', 'Paying with a blank mobile number does not start the payment', async (p) => {
    const popup = p.waitForEvent('popup', { timeout: 4000 }).catch(() => null);
    await SEL.payButton(p).click();
    await p.waitForTimeout(2500);
    expect(await popup, 'BUG: payment started without a mobile number').toBeNull();
    expect(p.url()).not.toMatch(/paymongo|checkout/i);
    await expect(p.locator('body')).toContainText(/mobile number/i);
  }, AS_DRIVER);

  T('TC-D12', 'Paying with an invalid mobile number does not start the payment', async (p) => {
    await SEL.mobile(p).fill('123');
    const popup = p.waitForEvent('popup', { timeout: 4000 }).catch(() => null);
    await SEL.payButton(p).click();
    await p.waitForTimeout(2500);
    expect(await popup, 'BUG: payment started with an invalid mobile number').toBeNull();
    expect(p.url()).not.toMatch(/paymongo|checkout/i);
  }, AS_DRIVER);

  T('TC-D13', 'Driver and admin see the same available spaces', async (p) => {
    let driverView = null;
    await expect.poll(async () => {
      const d = readDriver(await bodyText(p));
      driverView = d.total ? { available: d.available, total: d.total } : null;
      return driverView !== null;
    }, { timeout: 30_000, message: 'Could not read the available spaces on the driver screen' }).toBe(true);
    await p.screenshot({ path: 'screenshots/TC-D13-driver.png', fullPage: true, timeout: 10_000 }).catch(() => {});
    await logout(p);
    test.skip(!ADMIN.password, 'ADMIN_PASSWORD is missing in .env');
    await login(p, ADMIN);
    const want = JSON.stringify(driverView);
    await expect.poll(async () => {
      const a = readAdmin(await bodyText(p));
      return JSON.stringify({ available: a.available, total: a.total });
    }, { timeout: 30_000, intervals: [1000], message: `Driver sees ${want} but the admin dashboard shows something else` }).toBe(want);
  }, AS_DRIVER);

  T('TC-D14', 'Driver logout returns to the Login page', async (p) => {
    await logout(p);
    await expect(p.locator('body')).toContainText(/welcome back/i);
  }, AS_DRIVER);

  T('TC-D15', 'Browser Back button after logout does not show the parking screen', async (p) => {
    await logout(p);
    await p.goBack({ waitUntil: 'domcontentloaded' }).catch(() => {});
    await p.waitForTimeout(1500);
    const text = await bodyText(p);
    expect(/open parking spaces|spaces available/i.test(text), 'BUG: the signed-in parking screen is still shown after logout + Back').toBe(false);
  }, AS_DRIVER);
});