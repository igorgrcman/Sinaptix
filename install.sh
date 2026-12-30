#!/bin/sh
# Alpha 01. Run as the person who will use the app.
set -eu
umask 077
command -v node >/dev/null || { echo 'Install Node.js 22+ and try again.' >&2; exit 1; }
exec node - "$0" <<'NODE'
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
let created = false;
const home = os.homedir();
const dest = path.join(home, 'Sinaptix-Alpha01');
const src = path.resolve(path.dirname(process.argv[2]), 'app');
try {
  if (Number(process.versions.node.split('.')[0]) < 22) throw Error('Node.js 22+ required');
  if (!path.isAbsolute(home) || home === '/') throw Error('Expected a user home directory');
  if (process.getuid() === 0) throw Error('Please run without sudo');
  if (!fs.lstatSync(src).isDirectory()) throw Error('Expected a regular app directory');
  const files = ['server.cjs', 'index.html', 'sinaptix.cjs'];
  const contents = files.map(name => {
    const f = path.join(src, name);
    const info = fs.lstatSync(f);
    if (!info.isFile() || !info.size || info.size > 2**23) throw Error('Invalid source: ' + name);
    return fs.readFileSync(f, { flag: fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW });
  });
  fs.mkdirSync(dest, {mode:0o700});
  created = true;
  files.forEach((name, i) => {
    const out = path.join(dest, name);
    fs.writeFileSync(out, contents[i], {flag:'wx', mode:0o600});
    if (!contents[i].equals(fs.readFileSync(out))) throw Error('Copy mismatch: ' + name);
  });
  console.log('Verified three files in ' + dest);
  console.log('Start with: node "$HOME/Sinaptix-Alpha01/server.cjs"');
} catch (e) {
  console.error(e.code === 'EEXIST' ? 'Already exists. No overwrite: ' + dest : e.message);
  if (created) console.error('Incomplete install. Inspect before retrying: ' + dest);
  process.exitCode = 1;
}
NODE
