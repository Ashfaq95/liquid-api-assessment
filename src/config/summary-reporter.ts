import type { FullConfig, FullResult, Reporter, TestCase, TestResult } from '@playwright/test/reporter';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { apiConfig } from './config';
import { SERVICE_FAILURE_PREFIX } from '../core/http-client';

type FailureType = 'Assertion failure' | 'Service failure' | 'Timed out';

interface TestRow {
  file: string;
  title: string;
  status: TestResult['status'];
  durationMs: number;
  failureType?: FailureType;
  error?: string;
}

class SummaryReporter implements Reporter {
  private readonly outputFile: string;
  private readonly rows: TestRow[] = [];
  private startedAt = new Date();
  private projectDir = process.cwd();
  private playwrightVersion = '';

  constructor(options: { outputFile?: string } = {}) {
    this.outputFile = options.outputFile ?? 'reports/test-report-summary.md';
  }

  onBegin(config: FullConfig): void {
    this.startedAt = new Date();
    this.playwrightVersion = config.version;
    if (config.configFile) {
      this.projectDir = path.dirname(config.configFile);
    }
  }

  onTestEnd(test: TestCase, result: TestResult): void {
    const errorText = result.errors.map((error) => stripColors(error.message ?? '')).join('\n');
    this.rows.push({
      file: path.relative(this.projectDir, test.location.file),
      title: test.title,
      status: result.status,
      durationMs: result.duration,
      failureType: getFailureType(result.status, errorText),
      error: errorText.split('\n').find((line) => line.trim() !== '')?.trim(),
    });
  }

  onEnd(result: FullResult): void {
    if (this.rows.length === 0) return;

    const count = (check: (row: TestRow) => boolean) => this.rows.filter(check).length;
    const failures = this.rows.filter((row) => row.failureType);

    const lines = [
      '# Latest Test Run Summary',
      '',
      '_Generated automatically by `npm test` (src/config/summary-reporter.ts)._',
      '',
      '| Item | Value |',
      '|---|---|',
      `| Run started | ${formatDate(this.startedAt)} |`,
      `| Duration | ${(result.duration / 1000).toFixed(1)} s |`,
      `| Overall result | **${result.status.toUpperCase()}** |`,
      `| Base URL | \`${apiConfig.baseUrl}\` |`,
      `| Environment | Node ${process.version}, Playwright ${this.playwrightVersion}, ${os.type()} ${os.release()} (${process.arch}) |`,
      '',
      '| Total | Passed | Failed: assertion | Failed: service | Timed out | Skipped |',
      '|---|---|---|---|---|---|',
      `| ${this.rows.length} | ${count((row) => row.status === 'passed')} | ${count((row) => row.failureType === 'Assertion failure')} | ${count((row) => row.failureType === 'Service failure')} | ${count((row) => row.failureType === 'Timed out')} | ${count((row) => row.status === 'skipped')} |`,
      '',
      '## Tests',
      '',
      '| # | File | Test | Result | Duration |',
      '|---|---|---|---|---|',
      ...this.rows.map(
        (row, index) =>
          `| ${index + 1} | \`${row.file}\` | ${row.title.replace(/\|/g, '\\|')} | ${row.failureType ?? row.status} | ${row.durationMs} ms |`,
      ),
    ];

    if (failures.length > 0) {
      lines.push('', '## Failures', '');
      for (const row of failures) {
        lines.push(`- **${row.title}** (${row.failureType}): ${row.error ?? 'no error message'}`);
      }
    }

    const outputPath = path.resolve(this.projectDir, this.outputFile);
    fs.mkdirSync(path.dirname(outputPath), { recursive: true });
    fs.writeFileSync(outputPath, `${lines.join('\n')}\n`);
  }
}

function getFailureType(status: TestResult['status'], errorText: string): FailureType | undefined {
  if (status === 'timedOut') return 'Timed out';
  if (status !== 'failed' && status !== 'interrupted') return undefined;
  return errorText.includes(SERVICE_FAILURE_PREFIX) ? 'Service failure' : 'Assertion failure';
}

function formatDate(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  const offsetMinutes = -date.getTimezoneOffset();
  const sign = offsetMinutes >= 0 ? '+' : '-';
  const offset = `${pad(Math.floor(Math.abs(offsetMinutes) / 60))}:${pad(Math.abs(offsetMinutes) % 60)}`;
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  const time = `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
  return `${day} ${time} UTC${sign}${offset} (${timeZone})`;
}

function stripColors(text: string): string {
  return text.replace(/\u001b\[[0-9;]*m/g, '');
}

export default SummaryReporter;
