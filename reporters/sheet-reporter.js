// reporters/sheet-reporter.js
// Writes two sheets after every run:
//   results/results.csv      - every test case (PASS / FAIL / NOT RUN)
//   results/bug-report.csv   - one row per failed test case
// Test steps / expected results / severity come from test-details.json.
// Bug IDs are kept in bugs.json (new real bugs get the next BUG-xxx number automatically).
const fs = require('fs');
const path = require('path');

const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
const readJson = (f, fallback) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return fallback; } };
const clean = (s) => String(s || '').replace(/\u001b\[[0-9;]*m/g, '');
// failures caused by the (free, slow) server or by stopping the run, not by the website's behaviour
const INFRA = /ERR_TIMED_OUT|ERR_CONNECTION|ERR_NETWORK|Test timeout|has been closed|ECONNRESET|net::/i;
const BASE_URL = 'https://occupai-backend-final-last.onrender.com/';

class SheetReporter {
  constructor() {
    this.rows = new Map(); // a retry replaces the earlier attempt
    this.bugs = readJson('bugs.json', {});
    this.details = readJson('test-details.json', {});
  }

  onTestEnd(test, result) {
    const m = test.title.match(/^(TC-[A-Z]+\d+)\s+(.*)$/);
    if (!m) return;
    const [, id, scenario] = m;
    const status = result.status === 'skipped' ? 'NOT RUN' : result.status === 'passed' ? 'PASS' : 'FAIL';
    const skipReason = test.annotations.find((a) => a.type === 'skip')?.description;
    const raw = clean(result.error?.message);
    const bugMessage = raw.match(/BUG: ([^\n]*)/)?.[1] || '';
    const short = raw.split('\n').filter(Boolean).slice(0, 3).join(' | ');
    const d = this.details[id] || {};
    this.rows.set(id, {
      id, feature: test.titlePath()[3] || '', scenario, status,
      steps: (d.steps || []).map((s, i) => `${i + 1}. ${s}`).join('\n'),
      expected: d.expected || '',
      severity: d.severity || 'Medium',
      actual: status === 'PASS' ? 'As expected.' : status === 'NOT RUN' ? skipReason || 'Skipped.' : bugMessage || short,
      raw, bugMessage,
      screenshot: `screenshots/${id}.png`,
      duration: (result.duration / 1000).toFixed(1),
      executedAt: new Date(result.startTime).toISOString(),
    });
  }

  onEnd() {
    fs.mkdirSync('results', { recursive: true });
    const rows = [...this.rows.values()];

    // bug IDs: only real failures get one (server timeouts need a re-run first)
    let max = Math.max(0, ...Object.values(this.bugs).map((v) => Number(String(v).replace(/\D/g, '')) || 0));
    let changed = false;
    for (const r of rows) {
      if (r.status !== 'FAIL') continue;
      r.infra = INFRA.test(r.raw) && !r.bugMessage;
      if (!r.infra && !this.bugs[r.id]) { this.bugs[r.id] = `BUG-${String(++max).padStart(3, '0')}`; changed = true; }
      r.bug = r.infra ? '' : this.bugs[r.id];
    }
    if (changed) fs.writeFileSync('bugs.json', JSON.stringify(this.bugs, null, 2));

    const write = (file, head, lines) =>
      fs.writeFileSync(path.join('results', file), '\ufeff' + [head.map(esc).join(',')].concat(lines.map((l) => l.map(esc).join(','))).join('\n'));

    // ---- test results sheet
    write('results.csv',
      ['TC ID', 'Feature', 'Test Scenario', 'Test Steps', 'Expected Result', 'Actual Result', 'Status', 'Bug ID', 'Screenshot', 'Duration (s)', 'Executed At'],
      rows.map((r) => [r.id, r.feature, r.scenario, r.steps, r.expected, r.actual, r.status, r.bug || '', r.screenshot, r.duration, r.executedAt]));

    // ---- bug report sheet
    const env = `${process.env.DEVICE === 'mobile' ? 'Mobile (Pixel 7)' : 'Desktop'} Chromium | ${BASE_URL}`;
    const fails = rows.filter((r) => r.status === 'FAIL');
    write('bug-report.csv',
      ['Bug ID', 'Title', 'TC ID', 'Feature', 'Severity', 'Priority', 'Status', 'Steps to Reproduce', 'Expected Result', 'Actual Result', 'Screenshot', 'Environment', 'Date Reported', 'Reported By', 'Remarks'],
      fails.map((r) => [
        r.bug, r.bugMessage || `${r.scenario} - failed`, r.id, r.feature,
        r.severity, { Critical: 'P1', High: 'P1', Medium: 'P2', Low: 'P3' }[r.severity] || 'P2',
        r.infra ? 'Needs verification' : 'Open',
        r.steps, r.expected, r.actual, r.screenshot, env, r.executedAt.slice(0, 10), 'QA Automation (Playwright)',
        r.infra ? 'Looks like a server timeout or a stopped run. Re-run this test before reporting it as a bug.' : '',
      ]));

    const c = (s) => rows.filter((r) => r.status === s).length;
    const open = fails.filter((r) => !r.infra).length;
    console.log(`\nResults: ${c('PASS')} PASS, ${c('FAIL')} FAIL, ${c('NOT RUN')} NOT RUN -> results/results.csv`);
    console.log(`Bug report: ${open} bug(s), ${fails.length - open} need verification -> results/bug-report.csv`);
  }
}
module.exports = SheetReporter;