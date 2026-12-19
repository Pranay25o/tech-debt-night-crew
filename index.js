#!/usr/bin/env node
// index.js: Entry point for scan-fix-report workflow with optional loop mode
import path from 'path';
import { spawnSync } from 'child_process';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const args = process.argv.slice(2);
const MODES = ['scan', 'fix', 'report', 'all'];
let loop = false;
let intervalMinutes = 30;
let mode = null;
let targetRepo = 'sample-messy-repo';

for (let i = 0; i < args.length; i++) {
  const arg = args[i];
  if (MODES.includes(arg)) mode = arg;
  if (arg === '--loop') loop = true;
  if (arg === '--interval-minutes' && args[i + 1]) intervalMinutes = parseInt(args[i + 1], 10);
  if (arg === '--target' && args[i + 1]) targetRepo = args[i + 1];
}

if (!mode) mode = 'scan'; // default to scan if nothing specified

function runStep(step, env = {}) {
  const script = path.join(__dirname, `${step}.js`);
  const res = spawnSync('node', [script], {
    stdio: 'inherit',
    env: { ...process.env, TARGET_REPO_PATH: targetRepo, ...env }
  });
  return res.status;
}

async function runWorkflow() {
  if (mode === 'scan') {
    runStep('scout');
  } else if (mode === 'fix') {
    runStep('fixer');
  } else if (mode === 'report') {
    runStep('report');
  } else if (mode === 'all') {
    runStep('scout');
    runStep('fixer');
    runStep('report');
  }
}

async function main() {
  if (!loop) {
    await runWorkflow();
    process.exit(0);
  } else {
    // Loop mode
    console.log(`[Night Crew] Starting loop every ${intervalMinutes} min (mode=${mode}) targeting ${targetRepo}`);
    async function loopOnce() {
      await runWorkflow();
      setTimeout(loopOnce, intervalMinutes * 60 * 1000);
    }
    await loopOnce();
  }
}

main();