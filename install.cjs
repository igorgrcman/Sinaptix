'use strict';
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
let created = false;
const home = os.homedir();
const dest = path.join(home, 'Sinaptix-Alpha02');
const src = path.resolve(__dirname, 'app');
try {
  if (Number(process.versions.node.split('.')[0]) < 22) throw Error('Node.js 22+ required');
  if (!path.isAbsolute(home) || home === path.parse(home).root) throw Error('Expected a user home directory');
  if (process.getuid && process.getuid() === 0) throw Error('Please run without sudo');
  if (!fs.lstatSync(src).isDirectory()) throw Error('Expected a regular app directory');
  require('node:sqlite')
  if(!fs.lstatSync(path.join(src,'core')).isDirectory())throw Error('Expected regular core directory')
  const files = ['hook.cjs','server.cjs', 'index.html', 'sinaptix.cjs', ...['graph.cjs','review.cjs','dispatch.cjs','worker.cjs','profile.cjs','continuity.cjs','runtime.cjs','mission.cjs','memory.cjs','search.cjs','forest.html'].map(f=>'core/'+f)];
  const contents = files.map(name => {
    const f = path.join(src, name);
    const info = fs.lstatSync(f);
    if (!info.isFile() || !info.size || info.size > 2**23) throw Error('Invalid source: ' + name);
    return fs.readFileSync(f, { flag: fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW });
  });
  fs.mkdirSync(dest, {mode:0o700});
  created = true;
  fs.mkdirSync(path.join(dest,'core'),{mode:0o700});
  files.forEach((name, i) => {
    const out = path.join(dest, name);
    fs.writeFileSync(out, contents[i], {flag:'wx', mode:0o600});
    if (!contents[i].equals(fs.readFileSync(out))) throw Error('Copy mismatch: ' + name);
  });
  require(path.join(dest,'core','profile.cjs'))();
  console.log('Verified application and core in ' + dest);
  console.log('Start with: node "$HOME/Sinaptix-Alpha02/server.cjs"');
} catch (e) {
  console.error(e.code === 'EEXIST' ? 'Already exists. No overwrite: ' + dest : e.message);
  if (created) console.error('Incomplete install. Inspect before retrying: ' + dest);
  process.exitCode = 1;
}
