# Sinaptix Mission Control v0.1.0-alpha
**Date:** 2026-12-30
**Status:** [I] Prerelease for testing
**Upstream:** Alpha 01
**Downstream:** [Ten-minute exercise](https://github.com/igorgrcman/Sinaptix/blob/v0.1.0-alpha/DEMO.md)

[I] Save a project decision on your computer, revise it and use a fresh MCP session to retrieve the current version and its history.

License: AGPL-3.0-only. Download the Sinaptix-v0.1.0-alpha.zip and SHA256SUMS into the same folder. Run `shasum -a 256 -c SHA256SUMS` before extracting. On Windows, compare the output of PowerShell Get-FileHash with SHA256SUMS. Follow README.md with Node.js 22 or newer. Use invented data.

[BL] Tests on macOS, Windows 11, Ubuntu and Raspberry Pi 5 (Debian 13) cover installation, handoff across fresh tool processes, stale edits, pre-existing branches and the local HTTP API.
[OPEN] Please test two trusted clients. Report client versions, expected behavior and a synthetic reproduction in Issues. Avoid posting private paths or records.

[I] Anyone with access to the workspace can read all projects. Records are plaintext. The dashboard has no account login. Use a trusted single-user computer. Assignment labels do not start agents.

## Tested handoff

[BL] Codex CLI 0.180.0 saved a randomly named meeting room. Claude Code 2.1.358 retrieved it without being told the name and revised the decision. A fresh Codex session returned both the current and previous rooms in the correct order. We repeated this with a separate Sinaptix workspace on each of the four hosts. Both AI clients ran on the Mac. They used local stdio on macOS and SSH for the Windows, Ubuntu and Pi servers.

[I] The test explicitly allowed the three workspace tools for this session. Noninteractive clients may otherwise stop for approval. SSH setup is external to the installer. Only synthetic decisions were used.

## Epistemic Status Table
|Claim|Tag|Limit|
|---|---|---|
|Local checks|[BL]|Synthetic examples|
|Independent user trials|[OPEN]|Feedback requested|
