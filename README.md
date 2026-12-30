# Sinaptix Mission Control · Alpha 02 candidate
**Date:** 2026-12-30
**Status:** [OPEN] Local release candidate, single trusted user
**Upstream:** Alpha 01, SFS, Continuity, Memory and Mission Control
**Downstream:** [Developer handoff](DEMO.md)

[I] Keep a decision across AI sessions, inspect its revisions, search explicitly selected conversations and route work through a local inbox. See [release scope](RELEASE.md) before testing. AGPL-3.0-only.

## First run
[I] Use a regular account and Node.js 22.24 or 26.13 with node:sqlite and FTS5. From the extracted folder, run these commands in Terminal or PowerShell.

```
node install.cjs
node "$HOME/Sinaptix-Alpha02/sinaptix.cjs" config
node "$HOME/Sinaptix-Alpha02/server.cjs"
```

[I] Open the printed loopback URL. Select Living Forest to assign or answer tasks. The optional sample adds fictional notes only on request. Stop with Ctrl+C. The installer refuses to overwrite an existing application. The default profile is ~/.sinaptix/alpha02 and is reused on restart. It receives a random identity, platform and architecture and starts with no domain units or records. No elevated permissions or server account required.

[I] For separate projects set SINAPTIX_HOME to a different absolute private directory **before** configuring and running each client. Use export SINAPTIX_HOME="$HOME/.sinaptix/project-a" on Unix or $env:SINAPTIX_HOME="$HOME/.sinaptix/project-a" in PowerShell. Use a private Windows user directory with restricted ACLs. Topics and inbox labels do not enforce access boundaries.

## Connect clients
[I] Add the generated stdio configuration to a trusted MCP client in its supported format. Keep existing entries. All connected clients can access this entire profile. Hosted models may receive retrieved text. Inputs are untrusted. Never save secrets. Review client permissions before enabling writes.

[I] Use remember, resume, history, search, resolve, suggest and context for memory. Use assign, inbox, pickup and reply for local routing. Clients must request tasks. Suggestions are indirect revision paths for human review. Search includes superseded results and uses lexical matching. Large profiles may be slow because each search rebuilds the index.

## Optional local history
[I] Only select a transcript you are allowed to read. A profile accepts one exact project directory and multiple distinct threads. Use absolute paths. Substitute claude for codex for Claude Code JSONL.

```
node "$HOME/Sinaptix-Alpha02/sinaptix.cjs" import codex "/absolute/project" "/absolute/session.jsonl"
```

[I] Replace import with watch for foreground incremental updates to that file. Stop with Ctrl+C. Review file rotation before restarting. Complete lines only. Old messages are retained if the original is edited or removed. Data is stored unencrypted. The app does not discover historical sessions automatically.

[I] Optional SessionStart adapter for a client supporting hookSpecificOutput.additionalContext. Set an explicit SINAPTIX_HOME first. Run node "$HOME/Sinaptix-Alpha02/hook.cjs" "/absolute/project" --enable once. Configure that client to run the same command with a routing label instead of --enable, passing the event JSON on stdin and the same profile environment. This can expose open tasks and session excerpts to the client. Remove the client hook to stop it. No client settings are edited by the installer.

## Verify
[I] From the extracted folder run node check-core.cjs, node check-handoff.cjs, node check-review.cjs, node check-mission.cjs and node check-browser.cjs. These use synthetic inputs. Browser checks cover HTTP behavior. See RELEASE.md for limits.

## Epistemic Status Table
|Claim|Tag|Note|
|---|---|---|
|Usage|[I]|Candidate interfaces|
|Full operational equivalence|[OPEN]|See release scope|
