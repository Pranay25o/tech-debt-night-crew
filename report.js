// report.js
// Generates a short, honest morning-report.md
import { loadQueue, LOGS_DIR } from './diskState.js';
import fs from 'fs';
import path from 'path';

function summarizeLogs() {
  if (!fs.existsSync(LOGS_DIR)) return '_No logs yet._';
  const files = fs.readdirSync(LOGS_DIR).filter(f => f.endsWith('.log')).sort();
  const entries = files.map(f => fs.readFileSync(path.join(LOGS_DIR, f), 'utf-8'));
  return entries.map(e => `- ${e}`).join('\n');
}

function generateReport() {
  const state = loadQueue();
  const summary = [];
  summary.push(`# Morning Report\n`);
  summary.push(`Resolved: ${state.resolved.length}`);
  summary.push(`Skipped: ${state.skipped.length}`);
  summary.push(`Failed: ${state.failed.length}`);
  summary.push(`Outstanding: ${state.queue.length}`);
  summary.push(`\n---\nLogs:\n${summarizeLogs()}`);
  fs.writeFileSync('morning-report.md', summary.join('\n'));
}

generateReport();