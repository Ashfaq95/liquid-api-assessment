import type { FullConfig, FullResult, Reporter, TestCase, TestResult } from '@playwright/test/reporter';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { SERVICE_FAILURE_PREFIX } from './core/http-client';
import { apiConfig } from './config';

type FailureKind = 'Assertion failure' | 'Service failure' | 'Timed out';

interface TestRow {
  file: string;
  title: string;
  status: TestResult['status'];
  durationMs: number;
  failureKind?: FailureKind;
  errorLine?: string;
}

/**
 * Writes a small Markdown summary of the latest run (committed to the repo), so reviewers can
 * see the result without opening the bulky HTML report. Failures are split into assertion
 * failures (wrong data) and service failures (network, rate limit, 5xx gateway errors).
 */
class SummaryReporter implements Reporter {
  private readonly outputFile: string;
  private readonly rows: TestRow[] = [];
  private startedAt = new Date();
  /** Folder that holds playwright.config.ts; all paths in the summary are relative to it. */
  private projectDir = process.cwd();
  private playwrightVersion = '';

  constructor(options: { outputFile?: string } = {}) {
    this.outputFile = options.outputFile ?? 'reports/test-report-summary.md';
  }

  onBegin(config: FullConfig): void {
    this.startedAt = new Date();
    if (config.configFile) this.projectDir = path.dirname(config.configFile);
    this.playwrightVersion = config.version;
  }

  onTestEnd(test: TestCase, result: TestResult): void {
    const errorText = result.errors.map((error) => stripAnsi(error.message ?? '')).join('\n');
    this.rows.push({
      file: path.relative(this.projectDir, test.location.file),
      title: test.title,
      status: result.status,
      durationMs: result.duration,
      failureKind: failureKindOf(result.status, errorText),
      errorLine: errorText.split('\n').find((line) => line.trim() !== '')?.trim(),
    });
  }

  onEnd(result: FullResult): void {
    // Nothing ran (for example `--list`): keep the last real summary.
    if (this.rows.length === 0) return;

    const count = (predicate: (row: TestRow) => boolean) => this.rows.filter(predicate).length;
    const passed = count((row) => row.status === 'passed');
    const skipped = count((row) => row.status === 'skipped');
    const assertionFailures = count((row) => row.failureKind === 'Assertion failure');
    const serviceFailures = count((row) => row.failureKind === 'Service failure');
    const timedOut = count((row) => row.failureKind === 'Timed out');

    const lines = [
      '# Latest Test Run Summary',
      '',
      '_Generated automatically by `npm test` (src/summary-reporter.ts)._',
      '',
      '| Item | Value |',
      '|---|---|',
      `| Run started | ${formatWithTimezone(this.startedAt)} |`,
      `| Duration | ${(result.duration / 1000).toFixed(1)} s |`,
      `| Overall result | **${result.status.toUpperCase()}** |`,
      `| Base URL | \`${apiConfig.baseUrl}\` |`,
      `| Environment | Node ${process.version}, Playwright ${this.playwrightVersion}, ${os.type()} ${os.release()} (${process.arch}) |`,
      '',
      '| Total | Passed | Failed: assertion | Failed: service | Timed out | Skipped |',
      '|---|---|---|---|---|---|',
      `| ${this.rows.length} | ${passed} | ${assertionFailures} | ${serviceFailures} | ${timedOut} | ${skipped} |`,
      '',
      '## Tests',
      '',
      '| # | File | Test | Result | Duration |',
      '|---|---|---|---|---|',
      ...this.rows.map(
        (row, index) =>
          `| ${index + 1} | \`${row.file}\` | ${escapeCell(row.title)} | ${row.failureKind ?? row.status} | ${row.durationMs} ms |`,
      ),
    ];

    const failures = this.rows.filter((row) => row.failureKind);
    if (failures.length > 0) {
      lines.push('', '## Failures', '');
      for (const row of failures) {
        lines.push(`- **${row.title}** (${row.failureKind}): ${row.errorLine ?? 'no error message'}`);
      }
    }

    const outputPath = path.resolve(this.projectDir, this.outputFile);
    fs.mkdirSync(path.dirname(outputPath), { recursive: true });
    fs.writeFileSync(outputPath, `${lines.join('\n')}\n`);
  }

  printsToStdio(): boolean {
    return false;
  }
}

function failureKindOf(status: TestResult['status'], errorText: string): FailureKind | undefined {
  if (status === 'timedOut') return 'Timed out';
  if (status !== 'failed' && status !== 'interrupted') return undefined;
  return errorText.includes(SERVICE_FAILURE_PREFIX) ? 'Service failure' : 'Assertion failure';
}

/** Example: 2026-12-06 22:45:10 UTC+06:00 (Asia/Dhaka) */
function formatWithTimezone(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  const offsetMinutes = -date.getTimezoneOffset();
  const sign = offsetMinutes >= 0 ? '+' : '-';
  const offset = `${pad(Math.floor(Math.abs(offsetMinutes) / 60))}:${pad(Math.abs(offsetMinutes) % 60)}`;
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ` +
    `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())} UTC${sign}${offset} (${timeZone})`
  );
}

function stripAnsi(text: string): string {
  return text.replace(/\u001b\[[0-9;]*m/g, '');
}

function escapeCell(text: string): string {
  return text.replace(/\|/g, '\\|');
}

export default SummaryReporter;
