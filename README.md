# Tech Debt Night Crew

A crash-safe Omega agent team to prioritize and resolve code-quality issues across repositories or SonarQube Cloud, with step-level persistence and logs.

## Setup
1. Clone this repo. Place the target repo (or configure SonarQube) as needed.
2. Install dependencies: `npm install`
3. Copy and edit `.env.example` to `.env`.
4. Run agents:
   - Scout: `node scout.js` (builds prioritized queue)
   - Fixer: `node fixer.js` (fixes from queue, logs/reporting)

## Agents
- **Scout Agent:** Scans repos or SonarQube for code-quality issues.
- **Fixer Agent:** Fixes issues using Tirion and saves/logs progress.

## Durability
On restart, resumes from saved progress with no repeats.

## Files
- `runs/`: Logs of each agent step (timestamped).
- `morning-report.md`: Summary of fixes and skips/failures.

## References
- [Omega (github.com/future-agi/omega)](https://github.com/future-agi/omega)

## Example Cookbook References
- cookbook/39-crash-safe-workflow
- cookbook/41-nightly-scheduled-agent
- recipe/52-coding-agent-worker

## Requirements
- Node.js
- Edit `.env` as needed


One cause and one fix for each sandbox, safest first for this host. A fix that re-runs `omega init` needs `--force`, which rewrites the generated files, so commit or copy your edits first. Run it in this folder.

- **none**: the agent gets no shell commands at all. Fix: re-run `omega init --sandbox none --force`.
- **remote** (E2B or Daytona): runs the agent's shell commands in a remote sandbox from that provider, with full network; the agent's commands and the files they touch go to that provider. It needs an API key. Fix: in the shell you run `omega` from, read the key with the input hidden (paste it at the prompt and press Enter), then check it is set without showing it. In bash, type `read -rsp 'E2B_API_KEY: ' E2B_API_KEY && export E2B_API_KEY`, then `[ -n "$E2B_API_KEY" ] && echo 'E2B_API_KEY is set' || echo 'E2B_API_KEY is not set'`. In zsh, type `read -rs E2B_API_KEY'?E2B_API_KEY: ' && export E2B_API_KEY`, then `[ -n "$E2B_API_KEY" ] && echo 'E2B_API_KEY is set' || echo 'E2B_API_KEY is not set'`. In fish, type `read -s -x -P 'E2B_API_KEY: ' E2B_API_KEY`, then `test -n "$E2B_API_KEY"; and echo 'E2B_API_KEY is set'; or echo 'E2B_API_KEY is not set'`. In PowerShell 7.1 or later, type `$env:E2B_API_KEY = Read-Host -MaskInput -Prompt 'E2B_API_KEY'`, then `if ($env:E2B_API_KEY) { 'E2B_API_KEY is set' } else { 'E2B_API_KEY is not set' }`. In other shells, set and export the variable using your shell's hidden-input prompt. Keep the key off the command line. Then re-run `omega init --sandbox remote --sandbox-provider e2b --force`.
- **docker**: Docker did not answer `docker version`. Fix: make `docker version` work, then re-run `omega init --force`.
- **local, full network**: no isolation on this host: the agent's shell commands run as you, can read and change your files and reach any host. The sandbox asks no approval before a command runs; it checks only the `commandAllowlist` in `omega.agent.json`, and an interpreter on that list, such as `node`, can run any code you can. Fix: set `"network": "full"` in `omega.agent.json`. No re-run.
- **local** (what `omega init` wrote): no network confinement mechanism on Windows. Fix: none on this host; pick another sandbox above.

<details><summary>The full line omega init wrote</summary>

Sandbox: local, network none cannot be enforced on this host (no network confinement mechanism on Windows), so its shell commands will be refused. Fix: start Docker (docker version did not answer) and re-run omega init (without --sandbox local), which then writes a docker sandbox, or opt in to full network by setting "network": "full" in omega.agent.json

</details>

## Lifecycle Workplan

- Create: ready. Spec and workflow validate without blocking first-run issues
- Connect: needs_review. Credentials, sandbox, and capability authority are reviewable
- Prove: ready. Proof receipts exist or carry reviewed disposition
- Operate: ready. Workflow/run trace receipt exists
- Learn: ready. Learning signals remain supervised or explicitly disabled
- Ship: needs_review. Development release record exists and production promotion remains gated
