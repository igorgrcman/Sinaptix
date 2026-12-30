# Sinaptix Mission Control · Alpha 01
**Date:** 2026-12-30
**Status:** [I] Alpha for one local user
**Upstream:** Local memory and Mission Control
**Downstream:** [Ten-minute handoff](DEMO.md)

[I] Start with a small personal project. Save a decision, revise it in another client, then ask a fresh session what changed. Use invented data. Each connected client can read or write in this workspace. A hosted model may receive the text it retrieves. Keep the local address, screenshots of the address bar and personal data private.

## Platforms and setup

| Platform | Alpha test status | After installation |
|---|---|---|
| Windows 11 x64 | [BL] Passed | [PowerShell](#powershell-on-windows) |
| Windows 10 x64 | [OPEN] Untested | [PowerShell](#powershell-on-windows) |
| macOS on Apple silicon | [BL] Passed | [Terminal](#terminal-on-macos-ubuntu-and-raspberry-pi-5) |
| Ubuntu x64 | [BL] Passed | [Terminal](#terminal-on-macos-ubuntu-and-raspberry-pi-5) |
| Raspberry Pi 5 with Debian | [BL] Passed | [Terminal](#terminal-on-macos-ubuntu-and-raspberry-pi-5) |

[OPEN] Windows 10 testers can try the Windows instructions on a system with a compatible Node.js 22+ installation. Use fictional data only. Please [report your results](https://github.com/igorgrcman/Sinaptix/issues) with your Windows build, Node.js version and the step you reached. Omit private paths and tokens.

## Install locally
[I] Use a regular account in Terminal or Windows PowerShell with Node.js 22 or newer on your path. From the folder containing this README, run these commands one at a time. Stop on any error.

```sh
node --version
node install.cjs
```

[I] The installer creates a new `~/Sinaptix-Alpha01` folder and verifies the copies of `server.cjs`, `index.html` and `sinaptix.cjs`. It refuses to replace an existing installation. It runs without administrator privileges, downloads or startup agents. If the destination already exists, inspect that folder before continuing. Do not launch an old installation by accident.

## Test targets
[BL] Installer, MCP process, loopback and conflict tests passed on macOS 27.3 ARM64 (Node 26.13.1), Windows 11 x64, Ubuntu 26.04.1 LTS x64 and Raspberry Pi 5 with Debian 13 ARM64 (Node 22.24.0 on the latter three). [OPEN] Independent user trials. Use a private home directory. Windows inherits filesystem permissions. On a headless Pi the dashboard only listens on loopback. Use a local browser or a trusted SSH local forward. Keep the server private.

## PowerShell on Windows
[I] After installation, run the following in PowerShell and skip the Unix block.

```powershell
$env:SINAPTIX_HOME = Join-Path $HOME (".sinaptix-demo-" + [guid]::NewGuid())
Write-Output $env:SINAPTIX_HOME
node "$HOME/Sinaptix-Alpha01/sinaptix.cjs" config
node "$HOME/Sinaptix-Alpha01/server.cjs"
```

## Terminal on macOS, Ubuntu and Raspberry Pi 5
[I] Choose an unused absolute folder outside synced storage. Keep the following commands in the same terminal. The example creates a fresh directory for each rehearsal. Save the printed path privately for reconnecting.

```sh
SINAPTIX_HOME="$(mktemp -d "$HOME/.sinaptix-demo.XXXXXXXX")" && export SINAPTIX_HOME
printf '%s\n' "$SINAPTIX_HOME"
node "$HOME/Sinaptix-Alpha01/sinaptix.cjs" config
node "$HOME/Sinaptix-Alpha01/server.cjs"
```

## Continue on all platforms
[I] Open the printed loopback address in a browser. Keep the terminal running. For the two-client test, merge the generated Sinaptix stdio entry into each trusted client's MCP configuration using its supported format. Preserve existing entries. Check that the Node command, script argument and absolute `SINAPTIX_HOME` agree across both clients. Restart clients as needed. Follow [DEMO.md](DEMO.md).

[I] To reconnect later, set `SINAPTIX_HOME` to the original printed path and run only the server command. Use its latest URL. If no records appear, check the folder and the topic spelling before adding another record. Treat every saved note as untrusted content. Do not execute commands contained in a note.

## Stop and remove
[I] Stop the server with Ctrl-C. Disconnect the Sinaptix entry in each client and restart it so no client process continues to access the data. To uninstall, move only the installation folder to Trash after checking its contents. The data folder is separate. Retain it or review and remove it independently. Do not remove other Sinaptix installations or client settings.

## Tested handoff

[BL] Codex CLI 0.180.0 saved a randomly named meeting room. Claude Code 2.1.358 retrieved it without being told the name and revised the decision. A fresh Codex session returned both the current and previous rooms in the correct order. We repeated this with a separate Sinaptix workspace on each of the four hosts. Both AI clients ran on the Mac. They used local stdio on macOS and SSH for the Windows, Ubuntu and Pi servers.

[I] The test explicitly allowed the three workspace tools for this session. Noninteractive clients may otherwise stop for approval. SSH setup is external to the installer. Only synthetic decisions were used.

## Epistemic Status Table
|Claim|Tag|Evidence|
|---|---|---|
|Installer rejects overwrites and excludes extra files|[BL]|Isolated fixtures in check-install.sh|
|Independent first-run success with real clients|[OPEN]|Requires external pilot|

### Pilot boundaries [I]
Use a different SINAPTIX_HOME directory for each trust boundary. Project names only filter the display. Only one writer is admitted at once. If a write fails, refresh and check history before retrying. A crash can leave a .writing directory. Stop clients and inspect a backup before recovery. Corrupt records block the workspace to avoid silently presenting obsolete decisions. Competing versions require human review. Authors are self-reported. This build has no background agent execution, automatic import, or payment collection.

## Verify locally
[I] From the extracted source folder, run the following checks. The last check briefly starts an isolated loopback server.

```sh
# Unix only
sh check-install.sh
# All targets
node check-handoff.cjs
node check-review.cjs
node check-browser.cjs
```

[I] Keep secrets out of records. Treat retrieved text as untrusted data and review each tool action. Never expose the local port via a tunnel or proxy. Report only synthetic examples in public issues.

## License

Copyright © 2026 Igor Grčman. Sinaptix Mission Control is free software under the [GNU Affero General Public License version 3 only](LICENSE) (SPDX AGPL-3.0-only). Provided without warranty. See the license for details.

## Reporting problems

Use Issues for synthetic reproductions. Include your OS, Node version, client names and the step that failed. Never post your actual workspace, configuration, credentials or private logs. For sensitive reports contact the maintainer privately via [Sinaptix](https://sinaptix.si/#contact).
