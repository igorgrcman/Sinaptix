// SFS-AI-02C search. Whole words, exact phrases, optional prefixes, Unicode-aware folding,
// transparent BM25 ranking, chronological ordering and cursor pagination over a fixed revision.
const hash = x => require('node:crypto').createHash('sha256').update(x).digest('hex')
const WORD = /[\p{L}\p{M}\p{N}_]+/gu
const fold = s => s.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/đ/g, 'd').replace(/ß/g, 'ss').replace(/ł/g, 'l').replace(/ø/g, 'o')
const exact = s => s.normalize('NFC').toLowerCase()
const K1 = 1.2, B = 0.75
class Search {
  constructor(store) {
    this.s = store; this.post = new Map(); this.len = []; this.cum = [0]; this.done = 0
  }
  index() {   // incremental: only records added since the last call
    const L = this.s.list
    for (; this.done < L.length; this.done++) {
      const r = L[this.done], tok = [], pos = []
      for (const m of r.text.matchAll(WORD)) { tok.push(fold(m[0])); pos.push(m.index) }
      r._tok = tok; r._pos = pos; this.len.push(tok.length); this.cum.push(this.cum.at(-1) + tok.length)
      const tf = new Map(); for (const t of tok) tf.set(t, (tf.get(t) || 0) + 1)
      for (const [t, n] of tf) { let p = this.post.get(t); if (!p) this.post.set(t, p = { seq: [], tf: [] }); p.seq.push(r.seq); p.tf.push(n) }
    }
  }
  parse(q) {
    const terms = []
    for (const m of q.matchAll(/"([^"]+)"|(\S+)/g)) {
      const words = [], pre = []     // a trailing * on any word, also inside a phrase, makes that word a prefix
      for (const chunk of (m[1] ?? m[2]).split(/\s+/)) { const w = [...chunk.matchAll(WORD)].map(x => x[0]); w.forEach((x, i) => { words.push(x); pre.push(i === w.length - 1 && chunk.endsWith('*')) }) }
      if (!words.length) continue
      const text = words.map((w, i) => w + (pre[i] ? '*' : '')).join(' ')
      terms.push({ kind: words.length > 1 ? 'phrase' : pre[0] ? 'prefix' : 'word', show: words.length > 1 ? '"' + text + '"' : text, words, pre })
    }
    return terms
  }
  // occurrences of one term in one record: array of token indexes
  occ(r, term, strict) {
    const f = term.words.map(fold), tok = r._tok, out = []
    const ok = i => !strict || term.words.every((w, j) => { const a = r._pos[i + j], b = i + j + 1 < r._pos.length ? r._pos[i + j + 1] : r.text.length, raw = r.text.slice(a, b).match(WORD)?.[0] || ''; return term.pre[j] ? exact(raw).startsWith(exact(w)) : exact(raw) === exact(w) })
    for (let i = 0; i + f.length <= tok.length; i++) {
      let j = 0; while (j < f.length && (term.pre[j] ? tok[i + j].startsWith(f[j]) : tok[i + j] === f[j])) j++
      if (j === f.length && ok(i)) out.push(i)
    }
    return out
  }
  candidates(term, asOf) {
    const f = term.words.map(fold)
    const sets = f.map((w, j) => { if (!term.pre[j]) return new Set(this.post.get(w)?.seq || []); const u = new Set(); for (const [t, p] of this.post) if (t.startsWith(w)) for (const s of p.seq) u.add(s); return u })
    sets.sort((a, b) => a.size - b.size)
    return [...sets[0]].filter(s => s <= asOf && sets.every(x => x.has(s)))
  }
  run(a) {
    const S = this.s; this.index()
    const mode = a.match || 'word', order = a.order || 'rank', limit = Math.min(Math.max(a.limit | 0 || 20, 1), 100), strict = a.fold === false
    if (!['word', 'substring'].includes(mode)) throw Error('match must be word or substring')
    if (!['rank', 'oldest', 'newest'].includes(order)) throw Error('order must be rank, oldest or newest')
    const key = hash(JSON.stringify([a.query, mode, order, strict, a.class || null, a.role || null, a.lane || null, a.from || null, a.to || null])).slice(0, 16)
    let asOf = S.list.length - 1, offset = 0
    if (a.cursor) {
      let c; try { c = JSON.parse(Buffer.from(a.cursor, 'base64url').toString()) } catch { throw Error('Unreadable cursor') }
      if (c.k !== key) throw Error('Cursor belongs to a different query or options')
      if (c.s > asOf) throw Error('Cursor is from a later memory revision than this reader holds')
      asOf = c.s; offset = c.o
    }
    const from = a.from ? Date.parse(a.from) : -Infinity, to = a.to ? Date.parse(a.to) : Infinity
    if (Number.isNaN(from) || Number.isNaN(to)) throw Error('from and to must be dates')
    const keep = r => (!a.class || r.cls === a.class) && (!a.lane || r.id.startsWith(a.lane + '-')) && (!a.role || r.role.toLowerCase().includes(a.role.toLowerCase())) &&
      (from === -Infinity && to === Infinity || (r.time !== null && r.time >= from && r.time <= to))
    const N = asOf + 1, avg = this.cum[N] / N, hits = []
    let parsed
    if (mode === 'substring') {   // the 02A rule, kept for comparison, here over every record and paged
      const terms = String(a.query).toLowerCase().trim().split(/\s+/).filter(Boolean); if (!terms.length) throw Error('Empty query')
      parsed = terms.map(t => ({ kind: 'substring', term: t }))
      for (let i = 0; i < N; i++) {
        const r = S.list[i]; if (!keep(r)) continue
        const t = r.text.toLowerCase(); if (!terms.every(x => t.includes(x))) continue
        const why = {}; let n = 0; for (const x of terms) { let c = 0, p = -1; while ((p = t.indexOf(x, p + 1)) >= 0) c++; why[x] = { count: c }; n += c }
        hits.push({ r, score: n, why, at: t.indexOf(terms[0]) })
      }
    } else {
      const terms = this.parse(String(a.query)); if (!terms.length) throw Error('Empty query')
      const cand = terms.map(t => this.candidates(t, asOf)), per = terms.map(() => new Map())
      terms.forEach((t, i) => { for (const s of cand[i]) { const r = S.list[s], o = this.occ(r, t, strict); if (o.length) per[i].set(s, o) } })
      const idf = per.map(m => Math.log(1 + (N - m.size + 0.5) / (m.size + 0.5)))
      parsed = terms.map((t, i) => ({ kind: t.kind, term: t.show, records: per[i].size, idf: +idf[i].toFixed(4) }))
      const small = per.reduce((x, y) => y.size < x.size ? y : x)
      for (const s of small.keys()) {
        if (!per.every(m => m.has(s))) continue
        const r = S.list[s]; if (!keep(r)) continue
        const why = {}; let score = 0
        terms.forEach((t, i) => { const tf = per[i].get(s).length, part = idf[i] * tf * (K1 + 1) / (tf + K1 * (1 - B + B * this.len[s] / avg)); why[t.show] = { tf, idf: +idf[i].toFixed(4), part: +part.toFixed(4) }; score += part })
        hits.push({ r, score: +score.toFixed(4), why, at: r._pos[per[0].get(s)[0]] })
      }
    }
    const t = r => r.time ?? Infinity, chrono = (x, y) => t(x.r) - t(y.r) || x.r.seq - y.r.seq
    const dated = hits.filter(h => h.r.time !== null).sort(chrono), brief = h => h && { id: h.r.id, time: new Date(h.r.time).toISOString(), class: h.r.cls, role: h.r.role }
    if (order === 'rank') hits.sort((x, y) => y.score - x.score || chrono(x, y))
    else if (order === 'oldest') hits.sort(chrono)
    else hits.sort((x, y) => (y.r.time ?? -Infinity) - (x.r.time ?? -Infinity) || y.r.seq - x.r.seq)
    const page = hits.slice(offset, offset + limit), more = offset + limit < hits.length, byClass = {}
    for (const h of hits) byClass[h.r.cls] = (byClass[h.r.cls] || 0) + 1
    return {
      query: a.query, match: mode, fold: !strict, order, parsed, total: hits.length, offset, returned: page.length,
      next_cursor: more ? Buffer.from(JSON.stringify({ k: key, s: asOf, o: offset + limit })).toString('base64url') : null,
      as_of_records: N, newer_records_exist: S.list.length > N || undefined,
      by_class: byClass, undated_matches: hits.length - dated.length,
      earliest: brief(dated[0]) || null, earliest_original: brief(dated.find(h => h.r.cls === 'conversation' || h.r.cls === 'agent-record')) || null,
      earliest_user_message: brief(dated.find(h => h.r.cls === 'conversation' && /^user/i.test(h.r.role.trim()))) || null,
      ranking: mode === 'word' ? 'BM25, k1=1.2, b=0.75, summed over query terms; ties by time then load order' : 'number of substring occurrences; ties by time then load order',
      hits: page.map(h => {
        const m = S.meta(h.r), q = S.question(h.r)
        return { ...m, source: undefined, label: undefined, question: q?.ids, hub_missing: h.r.cls === 'conversation' && !m.exchange || undefined, score: h.score, why: h.why,
          excerpt: h.r.text.slice(Math.max(h.at - 60, 0), h.at + 160).replace(/\s+/g, ' ') }
      })
    }
  }
}
module.exports = { Search, fold }
