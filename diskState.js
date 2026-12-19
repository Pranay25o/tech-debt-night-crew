// diskState.js
// Persistent queue and status manager for crash-safe operations
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const QUEUE_PATH = path.join(__dirname, 'queue-state.json');
const LOGS_DIR = path.join(__dirname, 'runs');

function loadQueue() {
  if (fs.existsSync(QUEUE_PATH)) {
    return JSON.parse(fs.readFileSync(QUEUE_PATH, 'utf-8'));
  }
  return { queue: [], resolved: [], failed: [], skipped: [], lastStep: null };
}

function saveQueue(state) {
  fs.writeFileSync(QUEUE_PATH, JSON.stringify(state, null, 2));
}

function logStep(step) {
  if (!fs.existsSync(LOGS_DIR)) fs.mkdirSync(LOGS_DIR);
  const ts = new Date().toISOString().replace(/[:.]/g, '-');
  fs.writeFileSync(path.join(LOGS_DIR, `${ts}.log`), step);
}

export { loadQueue, saveQueue, logStep, QUEUE_PATH, LOGS_DIR };