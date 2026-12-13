# OccupAI Automated Tests

This project tests the **OccupAI admin website** automatically using [Playwright](https://playwright.dev).
It opens a browser, clicks through the website like a real person, checks that things work, and
**takes a screenshot for every test case**.

- Website tested: https://occupai-backend-final-last.onrender.com/
- Number of tests: 30 (15 for the Admin account, 15 for the Driver account)
- Based on our test case sheet (OccupAI TestCases)

---

## What you need first

1. **Node.js** (version 18 or newer). Download it from https://nodejs.org and install it.
   To check, open a terminal and type `node -v`.
2. **The admin and driver logins** (email and password for each). Ask the project owner. They are not stored in this repo.

---

## Option A: Easy way (Windows)

1. **Double-click `setup.cmd`.**
   It installs everything and then asks for the login:
   - Paste the `.env` download link from the project owner, **or**
   - Just press Enter and type the logins.
2. **Double-click `run-tests.cmd`.**
   The tests run, then a report opens in your browser.

That's it.

---

## Option B: Manual way (Windows, Mac, Linux)

Open a terminal inside this folder and run:

```bash
npm install
npm run setup
```

This creates a file called `.env`. Open it and fill in the login:

```
ADMIN_EMAIL=your-admin-email
ADMIN_PASSWORD=your-admin-password
DRIVER_EMAIL=your-driver-email
DRIVER_PASSWORD=your-driver-password
```

Then run the tests:

```bash
npx playwright test
```

Open the report:

```bash
npx playwright show-report
```

---

## Where are the results?

| What | Where |
|------|-------|
| Screenshots (one per test case, like `TC-A01.png`) | `screenshots/` folder |
| Test results (PASS / FAIL / NOT RUN, with steps and expected result) | `results/results.csv` |
| **Bug report** (one row per failed test) | `results/bug-report.csv` |
| Visual report with traces for failed tests | `playwright-report/` (open with `npx playwright show-report`) |
| Machine-readable results | `results/junit.xml` and `results/results.json` |

Both CSV files open in Excel or can be pasted into Google Sheets.

### Test results sheet
Columns: **TC ID, Feature, Test Scenario, Test Steps, Expected Result, Actual Result, Status, Bug ID**, plus screenshot, duration and time of the run.

- **PASS**: the website behaved as expected.
- **FAIL**: something did not match. The Actual Result column shows why.
- **NOT RUN**: the test was skipped on purpose (for example a login is missing in `.env`).

### Bug report sheet
Made automatically after every run. Columns: **Bug ID, Title, TC ID, Feature, Severity, Priority, Status, Steps to Reproduce, Expected Result, Actual Result, Screenshot, Environment, Date Reported, Reported By, Remarks**.

- A real failure gets the next Bug ID (BUG-001, BUG-002, ...) and the status **Open**.
- A failure caused by a server timeout or by stopping the run gets the status **Needs verification** and no Bug ID. Run the test again before reporting it.
- Bug IDs are saved in `bugs.json`, so the same bug keeps the same ID on the next run. You can edit the file to use your own IDs.
- Steps, expected results and severity come from `test-details.json`. Edit that file to change the wording.

---

## What is tested

**Admin (TC-A01 to TC-A15):** login page, valid login, loading indicator, password masking and eye toggle,
blank and wrong credentials, SQL-like text, forgot password, the Parking Overview header and summary cards,
that the numbers add up, the Updated time refreshing, every left sidebar item, and logout.

**Driver (TC-D01 to TC-D15):** driver login, location and hours, available spaces and summary cards,
that the numbers are consistent, blocked access to admin pages, the payment panel (price, Duration options,
Discount, blank and invalid mobile number), the same available spaces as the admin, logout, and the Back button after logout.

Nothing here changes data on the website, so the tests are safe to run any time.
The older, larger test list is kept in `extra-tests/occupai.full.spec.js` (not run by default).

---

## Project files

```
occupai-tests/
├── setup.cmd             Windows one-click setup
├── run-tests.cmd         Windows one-click test run
├── .env                  Login (private, never upload it)
├── .env.example          Empty template of .env
├── bugs.json             Bug IDs for failed tests (kept between runs)
├── test-details.json     Steps, expected result and severity per test
├── playwright.config.js  Test settings
├── reporters/
│   └── sheet-reporter.js Creates results.csv
├── scripts/
│   ├── setup-env.js      Creates .env from the template
│   └── discover.js       Saves what the pages contain (npm run discover)
├── extra-tests/
│   └── occupai.full.spec.js  Extra test cases (not run by default)
└── tests/
    └── occupai.spec.js   The 30 core test cases
```

---

## Troubleshooting

**The first run is very slow or the first tests fail.**
The website is hosted on a free server that "goes to sleep". Open the website in your browser once, wait for it to load, then run the tests again.

**Every test fails at login.**
Check `.env`. The email and password must be correct, with no extra spaces.

**"npx" or "playwright" is not recognized.**
Install Node.js, then run `npm install` again.

**A test fails but the website looks fine.**
The tests find things by their on-screen text. If a button or label was renamed, update the matching text in `tests/occupai.spec.js` (look for the `SEL` section near the top).

**Tests fail only because a word on the page is different.**
Run `npm run discover` (admin) and `npm run discover -- driver`. The `discovery/` folder shows the real page text and links, so you can fix the text patterns in `tests/occupai.spec.js`.

**I want to watch the browser while it runs.**
Run `npx playwright test --headed`.

**I want to run just one test.**
Run `npx playwright test -g "TC-L001"`.

---

## Important

- **Never upload `.env` to GitHub or share it publicly.** It contains the admin password. The `.gitignore` file already blocks it.
- The tests use a live website. Avoid running them while someone else is changing settings.
