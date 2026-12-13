# OccupAI Automated Testing

Welcome! This project runs automated browser tests for the OccupAI website using **Playwright**. The tests open a browser, interact with the website, and generate reports showing which checks passed or failed.

**Website under test:** https://occupai-backend-final-last.onrender.com/

## Getting the project: ZIP download or Git clone

You can get the project in either of these two ways. **Choose one option**—you do not need to do both.

### Option A: Download the ZIP file

1. Open the [OccupAI-Automation GitHub repository](https://github.com/joshaurellano/OccupAI-Automation.git).
2. Click **Code**, then select **Download ZIP**.
3. Extract the downloaded ZIP file.
4. Open the extracted project folder.
5. Continue to [Set up the project](#2-set-up-the-project).

### Option B: Clone the repository with Git

Cloning downloads the repository into a folder on your computer. It is useful if you want to pull future updates with Git. See the [official GitHub cloning guide](https://docs.github.com/en/repositories/creating-and-managing-repositories/cloning-a-repository) for more information.

#### 1. Install Git

If Git is not installed, download and install it from [git-scm.com](https://git-scm.com/downloads). You can use **Command Prompt**, **PowerShell**, or **Git Bash**.

Check that Git is installed:

```bat
git --version
```

A version number should appear.

#### 2. Clone the repository

1. Open Command Prompt, PowerShell, or Git Bash.
2. Move to the folder where you want to keep the project. For example, to use your Desktop:

   ```bat
   cd %USERPROFILE%\\Desktop
   ```

3. Run:

   ```bat
   git clone https://github.com/joshaurellano/OccupAI-Automation.git
   ```

4. Enter the new project folder:

   ```bat
   cd OccupAI-Automation
   ```

You now have a local copy of the repository.

#### 3. Set up and run the project

Continue with the **Quick start (Windows)** instructions below:

1. Make sure Node.js is installed.
2. Double-click `setup.cmd` from inside the `OccupAI-Automation` folder. The script installs dependencies and creates a fresh `.env` file using the credentials configured in the script.
3. Double-click `run-tests.cmd` to run the tests.

If you prefer to run commands manually, make sure your terminal is in the cloned project folder before running the commands in this README.

**Important:** Cloning or downloading the repository does not create the `.env` file by itself. Run `setup.cmd` to create it. The setup script overwrites an existing `.env` file each time it runs.

---

## Quick start (Windows)

You only need to do the setup once, unless you want to reinstall the project dependencies.

### 1. Install Node.js

1. Visit [nodejs.org](https://nodejs.org/).
2. Download and install the current **LTS** version of Node.js.
3. Finish the installer, then close and reopen any Command Prompt windows.

To check that Node.js is installed, open Command Prompt and run:

```bat
node -v
npm -v
```

Both commands should print a version number.

### 2. Set up the project

1. Extract the project ZIP file to a folder on your computer.
2. Open the extracted `OccupAI-Automation-main` folder.
3. Double-click **`setup.cmd`**.
4. Wait while it installs the project packages and the Chromium browser used by Playwright.
5. When it says setup is finished, press any key to close the window.

The setup script automatically creates a fresh **`.env`** file in the project folder. It fills in the configured admin and driver login credentials for you, so you do not need to download a credentials file or type the logins yourself.

**Important:** Every time you run `setup.cmd`, it replaces the existing `.env` file with the credentials configured in the script. Any custom settings you added to `.env` will be overwritten.

### 3. Run the tests

1. In the same project folder, double-click **`run-tests.cmd`**.
2. The test runner will start and print the results in the Command Prompt.
3. When the run finishes, Playwright will try to open the HTML report in your browser.
4. Press a key when prompted to close the Command Prompt window.

The tests run in a browser without showing the browser window by default. See **Watching the browser during a test** below if you want to watch the interactions.

## What is created?

The `.env` file should be in the project root, in the same folder as `playwright.config.js`. It is created automatically by `setup.cmd`; it contains the login settings required by the tests.

If you cannot see `.env` in File Explorer:

1. Open File Explorer.
2. Select **View → Show → Hidden items** (the exact wording may vary by Windows version).
3. Also enable **File name extensions** and check that the file is named `.env`, not `.env.txt`.

Keep `.env private. Do not upload it to GitHub or send it to other people; it contains login credentials.

## Test results and reports

After running the tests, look for these files and folders in the project directory:

| File or folder | What it contains |
|---|---|
| `playwright-report/` | HTML report with test details and traces where available. |
| `results/results.csv` | Test results in a spreadsheet-friendly format, if generated by the reporter. |
| `results/results.json` | Machine-readable test results. |
| `results/junit.xml` | JUnit-format test results for compatible tools. |
| `screenshots/` | Screenshots, if produced by the tests or reporter. |

Some output files or folders may not appear until a test run generates them. CSV files can be opened in Excel or imported into Google Sheets.

### Understanding the status

- **PASS** — the test behaved as expected.
- **FAIL** — the test did not behave as expected. Review the test output and report for details.
- **SKIPPED / NOT RUN** — the test was not executed, depending on how the test or reporter labels the result.

## What do the tests check?

The default suite contains **30 core test cases**:

- **Admin tests (TC-A01 to TC-A15):** login behavior, validation messages, password visibility, navigation, dashboard summaries, refresh behavior, and logout.
- **Driver tests (TC-D01 to TC-D15):** driver login, dashboard information, access restrictions, payment-panel inputs, available-space information, and logout behavior.

The tests interact with the live website. Although they are designed for checking behavior, avoid running them while someone is actively changing the site or its data.

## Helpful options

### Watch the browser during tests

If you want to see the browser interact with the site, open Command Prompt in the project folder and run:

```bat
npx playwright test --headed
```

### Run one test by its title

For example, to run tests whose title contains `TC-A01`:

```bat
npx playwright test -g "TC-A01"
```

### Open the HTML report again

After a test run, you can open the report again with:

```bat
npx playwright show-report
```

### Run commands manually

If you prefer using Command Prompt instead of double-clicking the `.cmd` files, open Command Prompt in the project folder and run:

```bat
npm install
npx playwright install chromium
```

Then run the tests:

```bat
npx playwright test
```

To open the report:

```bat
npx playwright show-report
```

For normal Windows use, **`setup.cmd` followed by `run-tests.cmd` is the recommended workflow**.

## Troubleshooting

### `setup.cmd` closes or reports an error

- Make sure Node.js is installed by running `node -v` in Command Prompt.
- Check that your computer is connected to the internet.
- Run `setup.cmd` again and read the error message shown before the window closes.
- If needed, open Command Prompt in the project folder and run the commands from the **Run commands manually** section so the error stays visible.

### The `.env` file is missing

- Make sure `setup.cmd` reached the “Setup finished” message.
- Confirm you are looking in the same folder as `playwright.config.js`.
- Show hidden files and file extensions in File Explorer.
- Check that the folder is writable and not read-only.

### Tests fail during login

- Confirm that the configured admin and driver accounts are still valid.
- Make sure `setup.cmd` has been run from the project folder.
- Remember that rerunning `setup.cmd` recreates `.env` using the credentials configured in the script.
- If credentials have changed, update them in `setup.cmd` before running setup again.

### The first run is slow or times out

The website is hosted on a service that may take time to wake up after inactivity. The first test run can therefore be slower than later runs. Wait for the run to finish and try again if a timeout occurs.

### `npx` or Playwright is not recognized

Run these commands from the project folder:

```bat
npm install
npx playwright install chromium
```

Then try `run-tests.cmd` again.

### A test fails but the website appears to work

The tests locate controls using page text and selectors. If the website's labels, buttons, or layout have changed, a test may need to be updated in `tests/occupai.spec.js`.

## Project structure

```text
OccupAI-Automation-main/
├── setup.cmd                 Windows setup: installs dependencies and creates .env
├── run-tests.cmd             Runs the Playwright tests and opens the report
├── .env                      Generated login configuration (keep private)
├── package.json              Project scripts and dependencies
├── playwright.config.js      Playwright configuration
├── global-setup.js           Waits for the hosted website to respond
├── reporters/
│   └── sheet-reporter.js     Writes spreadsheet-style test results
├── results/                  Test output files
├── tests/
│   └── occupai.spec.js       Core automated test cases
├── scripts/
│   └── discover.js           Page-discovery helper
├── bugs.json                  Bug-tracking data
└── test-details.json         Test descriptions and expected results
```

## Security reminder

The setup script writes login credentials into `.env`. Treat that file as a password file:

- Do not commit or upload `.env`.
- Do not include credentials in screenshots, reports, or messages shared publicly.
- If a password is exposed, change it and update the local setup script as appropriate.
