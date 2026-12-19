// fixer.js
// Fixer Agent: Picks one issue at a time, fixes via local Ollama API, verifies, logs
import { loadQueue, saveQueue, logStep } from './diskState.js';
import { execSync } from 'child_process';
import axios from 'axios';
import fs from 'fs';

const OLLAMA_URL = process.env.OLLAMA_URL || 'http://localhost:11434/api/generate';
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'qwen2.5-coder-32k:latest';

function stripCodeFences(text) {
  return text
    .replace(/^```(?:javascript|js)?\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();
}

async function runOllamaFix(issue) {
  const file = issue.file;
  if (!file || !fs.existsSync(file)) return { status: 99, stderr: 'File missing' };

  const originalCode = fs.readFileSync(file, 'utf-8');
  const backupPath = file + '.bak';
  fs.copyFileSync(file, backupPath);

  const prompt = [
    `Fix the following issue in this JavaScript file.`,
    `Issue: ${issue.rule} - ${issue.message}${issue.line ? ` (line ${issue.line})` : ''}`,
    `Return ONLY the complete fixed JavaScript file contents. Do not include explanations or markdown fences.`,
    ``,
    originalCode
  ].join('\n');

  try {
    const resp = await axios.post(OLLAMA_URL, {
      model: OLLAMA_MODEL,
      prompt,
      stream: false
    });

    const fixedCode = stripCodeFences(resp.data.response || '');
    if (!fixedCode) {
      fs.unlinkSync(backupPath);
      return { status: 1, stderr: 'Ollama returned empty response' };
    }

    fs.writeFileSync(file, fixedCode + '\n', 'utf-8');

    if (!runChecks(file)) {
      fs.copyFileSync(backupPath, file);
      fs.unlinkSync(backupPath);
      return { status: 88, stderr: 'Edit failed syntax check; reverted' };
    }

    fs.unlinkSync(backupPath);
    const changed = fixedCode.trim() !== originalCode.trim();
    return { status: 0, changed };
  } catch (err) {
    fs.copyFileSync(backupPath, file);
    fs.unlinkSync(backupPath);
    return { status: 1, stderr: err.message };
  }
}

function runChecks(file) {
  try {
    execSync(`node --check "${file}"`, { stdio: 'inherit' });
    return true;
  } catch (e) {
    return false;
  }
}

function updateAndLog(state, issue, result, note) {
  if (result === 'fixed') {
    state.resolved.push(issue);
  } else if (result === 'skipped') {
    state.skipped.push(issue);
  } else {
    state.failed.push(issue);
  }
  saveQueue(state);
  logStep(`[Fixer] Issue: ${JSON.stringify(issue)} - Result: ${result} (${note})`);
}

async function main() {
  const state = loadQueue();
  if (!state.queue.length) {
    logStep('[Fixer] No outstanding issues in queue.');
    return;
  }

  while (state.queue.length > 0) {
    const issue = state.queue.shift();
    console.log(`[Fixer] Working on: ${issue.rule} in ${issue.file}...`);
    const fixResult = await runOllamaFix(issue);
    if (fixResult.status === 0 && fixResult.changed) {
      updateAndLog(state, issue, 'fixed', 'File updated and syntax check passed');
    } else if (fixResult.status === 0 && !fixResult.changed) {
      updateAndLog(state, issue, 'skipped', 'No changes made to file');
    } else {
      updateAndLog(state, issue, 'failed', fixResult.stderr || 'Ollama fix failed');
    }
  }

  console.log('[Fixer] Queue complete!');
}

main();