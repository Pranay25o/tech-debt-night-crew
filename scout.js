// scout.js
// Scout Agent: Scans repo or SonarQube for code-quality issues and builds priority queue
import { loadQueue, saveQueue, logStep } from './diskState.js';
import fs from 'fs';
import path from 'path';
import axios from 'axios';
import * as glob from 'glob';
import 'dotenv/config';

async function getIssuesFromSonarQube() {
  const key = process.env.SONARQUBE_API_KEY || process.env.SONAR_TOKEN;
  const proj = process.env.SONARQUBE_PROJECT_KEY || process.env.SONAR_PROJECT_KEY;
  if (!key || !proj) return [];
  const url = `https://sonarcloud.io/api/issues/search?componentKeys=${proj}&resolved=false`;
  try {
    const resp = await axios.get(url, {
      headers: { Authorization: `Basic ${Buffer.from(key + ':').toString('base64')}` }
    });
    return (resp.data.issues || []).map(x => ({
      file: x.component.split(':').pop(),
      line: x.line,
      rule: x.rule,
      message: x.message,
      key: x.key,
      priority: x.severity === 'BLOCKER' ? 1 : x.severity === 'CRITICAL' ? 2 : x.severity === 'MAJOR' ? 3 : 4,
      source: 'sonarqube',
    }));
  } catch (e) {
    console.error('SonarQube fetch error', e.message);
    return [];
  }
}

function scanLocalRepoForIssues(repoPath) {
  const issues = [];
  const jsFiles = glob.sync(repoPath + '/**/*.js');
  jsFiles.forEach(file => {
    const src = fs.readFileSync(file, 'utf-8');
    const varPattern = /var\s+(\w+)\s*=|let\s+(\w+)\s*=|const\s+(\w+)\s*=/g;
    let match;
    while ((match = varPattern.exec(src))) {
      const name = match[1] || match[2] || match[3];
      if (name && !new RegExp(`\\b${name}\\b`, 'g').test(src.replace(match[0], ''))) {
        issues.push({
          file,
          rule: 'unused-var',
          message: `Unused variable: ${name}`,
          priority: 3,
          source: 'static',
          line: null
        });
      }
    }
    src.split('\n').forEach((line, i) => {
      if (/console\.log\s*\(/.test(line)) {
        issues.push({ file, rule: 'console-log', message: 'console.log found', priority: 4, source: 'static', line: i + 1 });
      }
      if (/\bvar\b/.test(line)) {
        issues.push({ file, rule: 'var-declaration', message: 'var declaration found', priority: 2, source: 'static', line: i + 1 });
      }
    });
  });
  return issues;
}

async function main() {
  const state = loadQueue();
  let issues = [];
  if (process.env.SONARQUBE_API_KEY) {
    issues = await getIssuesFromSonarQube();
  } else {
    issues = scanLocalRepoForIssues(process.env.TARGET_REPO_PATH || './target-repo');
  }
  state.queue = issues.sort((a, b) => a.priority - b.priority);
  saveQueue(state);
  logStep(`[Scout] Scanned and saved queue with ${state.queue.length} issues`);
}

main();