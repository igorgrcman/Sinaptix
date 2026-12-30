'use strict'
// RC08 queue projection with a per-profile ledger and user-defined routes.
// Local labels describe destinations. They grant no authentication or execution rights.
const fs = require('node:fs')
const path = require('node:path')
const { randomUUID } = require('node:crypto')

function project(rows) {
  const withdrawn = new Set(rows.filter(x => x.kind === 'withdrawal' && ['Local','Codex'].includes(x.author)).flatMap(x => x.parents))
  const byParent = new Map()
  for (const r of rows) {
    if (!['answer', 'receipt', 'note'].includes(r.kind)) continue
    for (const id of r.parents) {
      if (!byParent.has(id)) byParent.set(id, [])
      byParent.get(id).push(r)
    }
  }
  return rows.filter(x => !withdrawn.has(x.id) && x.kind === 'question' && ['Local','Codex'].includes(x.author)).map(x => {
    const replies = (byParent.get(x.id) || []).filter(y => y.author === x.to && y.scope === x.scope)
      .sort((a, b) => a.timestamp.localeCompare(b.timestamp))
    const state = replies.some(y => y.kind === 'answer') ? 'Answered' :
      replies.some(y => y.kind === 'receipt') ? 'Acknowledged' : 'Waiting'
    return { id:x.id, to:x.to, text:x.text, time:x.timestamp, replies, state }
  })
}

function check(st) {
  if (process.getuid && (st.uid !== process.getuid() || (st.mode & 0o077))) throw Error('Choose an owner-only profile')
}
function validate(to, text) {
  if (typeof to !== 'string' || !to.trim() || to !== to.trim() || to.length > 72 || /[\x00-\x1f\x7f]/.test(to) ||
      typeof text !== 'string' || !text.trim() || text.length > 4000 || text.includes('\0') || text.trim().startsWith('-'))
    throw Error('Invalid submission')
}
function mission(dir) {
  const file = path.join(dir, 'mission.json')
  const lock = path.join(dir, '.mission-writing')
  function profile() {
    const st = fs.lstatSync(dir)
    check(st)
    if (!st.isDirectory()) throw Error('Invalid profile')
  }
  function read() {
    profile()
    const st = fs.lstatSync(file, { throwIfNoEntry:false })
    if (!st) return []
    if (!st.isFile()) throw Error('Invalid ledger')
    const fd = fs.openSync(file, fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW | fs.constants.O_NONBLOCK)
    try {
      const stat = fs.fstatSync(fd)
      check(stat)
      if (!stat.isFile() || stat.nlink !== 1) throw Error('Invalid ledger')
      const rows = JSON.parse(fs.readFileSync(fd, 'utf8'))
      if (!Array.isArray(rows)) throw Error('Invalid ledger')
      return rows
    } finally { fs.closeSync(fd) }
  }
  function write(make) {
    profile()
    fs.mkdirSync(lock, {mode:0o700})
    try {
      const rows = read()
      const event = make(project(rows))
      if (event.duplicate) return event
      const id = randomUUID()
      rows.push({ ...event, id, scope:'local', timestamp:new Date().toISOString() })
      const part = path.join(dir, '.mission-' + id + '.part')
      fs.writeFileSync(part, JSON.stringify(rows), {mode:0o600, flag:'wx', flush:true})
      fs.renameSync(part, file)
      return { id }
    } finally { fs.rmdirSync(lock) }
  }
  function tasks() { return project(read()) }
  function inbox(to) {
    return tasks().filter(x => x.to === to && x.state !== 'Answered').slice(0,4).map(x => [x.id, x.state])
  }
  function assign(to, text) {
    validate(to, text)
    return write(all => {
      const old = all.find(x => x.to === to && x.text === text.trim() && x.state !== 'Answered')
      if (old) return {id:old.id, duplicate:true}
      return {kind:'question', author:'Local', to, parents:[], text:text.trim()}
    })
  }
  function reply(to, id, kind, text) {
    validate(to, text)
    if (!['answer', 'receipt', 'note'].includes(kind)) throw Error('Invalid reply')
    return write(all => {
      const target = all.find(x => x.to === to && x.id === id)
      if (!target || target.state === 'Answered') throw Error('Task unavailable')
      const old = target.replies.find(r => r.kind === kind && r.text === text.trim())
      if (old) return {id:old.id, duplicate:true}
      return {kind, author:to, parents:[id], text:text.trim()}
    })
  }
  return { tasks, inbox, assign, reply }
}
module.exports = mission
module.exports.project = project
