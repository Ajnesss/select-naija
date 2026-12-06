// Catalogue ID continuity (research/r46-id-continuity.md). Nuvio saves a film by its catalogue ID and asks for exactly
// that ID again, so an ID must keep opening the same film for as long as the film is listed.
//
// A film is known by its recognised uploads (its own parts, backup uploads and episodes), never by its title, year,
// running time or a single frame. On every rebuild:
//  1. Keep: an entry that holds a previous entry's uploads (same channel, same type) keeps that entry's ID, provided
//     all the previous entry's surviving uploads are in that one entry. If they are spread over several entries, no
//     entry keeps the ID (recorded for review, never handed to a piece). Where several previous entries meet in one
//     entry, the one whose main upload it holds wins, then the one with most shared uploads.
//  2. Redirect: a previous ID that no entry keeps, whose recognised uploads now sit in exactly one entry, is recorded
//     in data/id-moves.json (never removed). Recognised uploads are the ID's own uploads over its life
//     (data/id-registry.json) and the pinned uploads of frame-confirmed copies (data/same-film.json, evidence=frames).
//     No shared upload: no redirect. Several holders: no redirect, recorded for review.
//  3. No reuse: every ID issued is registered with its uploads (data/id-registry.json). A new ID that is registered to
//     uploads this entry does not hold gets the next free suffix.
//  4. Accounting: every ID that was live before is afterwards live, redirected, or recorded with a reason (removed by
//     the channel, not listed under the current rules, channel not built, ambiguous). Anything else throws, and the
//     build writes nothing.
// Uploads declared different films (data/different-uploads.json) never link two entries.
const fs = require('fs');
const path = require('path');

const DATA = path.join(__dirname, '..', 'data');
const REGISTRY_FILE = path.join(DATA, 'id-registry.json');
const MOVES_FILE = path.join(DATA, 'id-moves.json');

function uploadsOf(t) {
  return [...new Set([
    ...(t.parts || []).map((p) => p.videoId),
    ...(t.alternates || []).flatMap((a) => (a.parts || []).map((p) => p.videoId)),
    ...(t.episodes || []).flatMap((e) => [e.videoId, ...(e.alternates || []).map((o) => o.videoId)]),
  ].filter(Boolean))];
}

function primaryOf(t) {
  if (t.parts && t.parts.length) return t.parts[0].videoId;
  const eps = [...(t.episodes || [])].sort((a, b) => (a.season || 0) - (b.season || 0) || (a.episode || 0) - (b.episode || 0));
  return eps.length ? eps[0].videoId : null;
}

// "titleId|videoId": an upload declared a different film from the entry it was grouped with.
function differentPairs(file = path.join(DATA, 'different-uploads.json')) {
  try { return new Set((JSON.parse(fs.readFileSync(file, 'utf8')).uploads || []).map((u) => `${u.title}|${u.videoId}`)); } catch { return new Set(); }
}

// ID → uploads of its frame-confirmed copies (same-film groups with evidence "frames" and pinned uploads).
function confirmedCopies(file = path.join(DATA, 'same-film.json')) {
  const out = new Map();
  let groups = [];
  try { groups = JSON.parse(fs.readFileSync(file, 'utf8')).groups || []; } catch { /* none */ }
  for (const g of groups) {
    if (g.evidence !== 'frames' || !g.pinned) continue;
    const all = Object.values(g.pinned).flat();
    for (const id of g.titles) {
      if (!out.has(id)) out.set(id, new Set());
      for (const v of all) out.get(id).add(v);
    }
  }
  return out;
}

// A missing or unreadable registry stops the build: starting from an empty one would forget every ID issued.
function readRegistry(file = REGISTRY_FILE) {
  if (!fs.existsSync(file)) throw new Error(`ID continuity: ${file} is missing (create it with scripts/id-registry-seed.js)`);
  const reg = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!reg || typeof reg.ids !== 'object') throw new Error(`ID continuity: ${file} has no "ids"`);
  return reg;
}

// Writes to a temporary file in the same folder, then renames it over the old one: a build killed mid-write leaves
// the previous file intact, never a truncated one.
function writeAtomic(file, text) {
  const tmp = `${file}.tmp-${process.pid}`;
  fs.writeFileSync(tmp, text);
  fs.renameSync(tmp, file);
}

// One ID per line, sorted: small, reviewable diffs.
function writeRegistry(reg, file = REGISTRY_FILE) {
  const keys = Object.keys(reg.ids).sort();
  const head = { ...reg }; delete head.ids;
  const lines = keys.map((k) => `  ${JSON.stringify(k)}: ${JSON.stringify(reg.ids[k])}`);
  const top = Object.keys(head).length ? `${JSON.stringify(head, null, 1).replace(/\n}$/, '')},\n` : '{\n';
  writeAtomic(file, `${top} "ids": {\n${lines.join(',\n')}\n }\n}\n`);
}

function readMoves(file = MOVES_FILE) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return {}; }
}

// Adds new redirects; an existing redirect is never removed or changed.
function writeMoves(newMoves, file = MOVES_FILE) {
  const moves = readMoves(file);
  let added = 0;
  for (const [from, to] of Object.entries(newMoves)) if (!moves[from]) { moves[from] = to; added += 1; }
  if (added) writeAtomic(file, `${JSON.stringify(moves, null, 1)}\n`);
  return added;
}

/**
 * previous, next: the titles of one catalogue file (youtube.json or dailymotion.json) before and after a rebuild.
 * Returns { titles, moves, accounted }; registry (when given) is updated in place.
 *   prefix: only IDs with this prefix are this file's (both files share the registry).
 *   available: every upload ID still on the built channels (to tell "removed by the channel" from "not listed").
 *   builtChannels: channel IDs whose uploads were read this run.
 */
function carryIds(previous, next, { registry = { ids: {} }, prefix = 'snaija-', different = new Set(), copies = new Map(), available = null, builtChannels = null, now = new Date().toISOString() } = {}) {
  const reg = registry.ids || (registry.ids = {});
  const scope = (t) => `${t.channel}|${t.type}`;
  const own = (t, id = t.id) => uploadsOf(t).filter((v) => !different.has(`${id}|${v}`));

  // 1. Keep IDs.
  const prev = previous.filter((p) => String(p.id).startsWith(prefix));
  const byVideo = new Map();
  prev.forEach((p, i) => { for (const v of own(p)) { if (!byVideo.has(v)) byVideo.set(v, []); byVideo.get(v).push(i); } });
  const pairs = [];
  next.forEach((n, j) => {
    const mine = own(n); const shared = new Map();
    for (const v of mine) for (const i of byVideo.get(v) || []) if (scope(prev[i]) === scope(n)) shared.set(i, (shared.get(i) || 0) + 1);
    const nPrimary = primaryOf(n);
    for (const [i, count] of shared) {
      const p = prev[i]; const pPrimary = primaryOf(p);
      pairs.push({ i, j, score: [mine.includes(pPrimary) ? 1 : 0, own(p).includes(nPrimary) ? 1 : 0, count] });
    }
  });
  // Strict: an old entry is kept only when all its surviving uploads are in ONE entry. When they are spread over
  // several entries, no entry keeps its ID (holding the old main upload is not enough: the piece may lack the rest
  // of the film), it is not redirected, and the ID is recorded for review and reserved so no piece takes it.
  const spread = new Map(); for (const { i } of pairs) spread.set(i, (spread.get(i) || 0) + 1);
  const splitOld = new Set([...spread].filter(([, k]) => k > 1).map(([i]) => i));
  for (let k = pairs.length - 1; k >= 0; k -= 1) if (splitOld.has(pairs[k].i)) pairs.splice(k, 1);
  pairs.sort((a, b) => b.score[0] - a.score[0] || b.score[1] - a.score[1] || b.score[2] - a.score[2] || a.i - b.i || a.j - b.j);
  const keptBy = new Map(); const keeps = new Map(); // prev index -> next index, next index -> prev id
  for (const { i, j } of pairs) if (!keptBy.has(i) && !keeps.has(j)) { keptBy.set(i, j); keeps.set(j, prev[i].id); }

  // 2. Final IDs: kept ones first; then computed ones, made free of every kept ID and of IDs registered to other uploads.
  const fresh = next.map((n) => n.id);
  const taken = new Set([...keeps.values(), ...[...splitOld].map((i) => prev[i].id)]);
  const registeredElsewhere = (id, n) => {
    const r = reg[id]; if (!r) return false;
    const mine = new Set(own(n, id));
    return !(r.u || []).some((v) => mine.has(v));
  };
  next.forEach((n, j) => {
    if (keeps.has(j)) { n.id = keeps.get(j); return; }
    let id = fresh[j]; let k = 2;
    const base = fresh[j];
    while (taken.has(id) || registeredElsewhere(id, n)) { id = `${base}-${k}`; k += 1; }
    n.id = id; taken.add(id);
  });

  // 3. Redirects and accounting for every ID that was live (previous build, plus registry entries marked live).
  const live = new Set(next.map((n) => n.id));
  const holder = new Map(); for (const n of next) for (const v of own(n)) holder.set(v, n.id);
  const before = new Map(prev.map((p) => [p.id, p]));
  for (const [id, r] of Object.entries(reg)) if (r.s === 'live' && id.startsWith(prefix) && !before.has(id)) before.set(id, null);
  const moves = {}; const accounted = {};
  for (const [id, p] of before) {
    if (live.has(id)) continue;
    const r = reg[id] || {};
    const recognised = new Set([...(p ? own(p) : []), ...(r.u || []).filter((v) => !different.has(`${id}|${v}`)), ...(copies.get(id) || [])]);
    const owners = new Set([...recognised].map((v) => holder.get(v)).filter(Boolean));
    const channel = p ? p.channel : r.c;
    if (owners.size === 1) { moves[id] = [...owners][0]; continue; }
    const ownUploads = p ? own(p) : r.u || [];
    accounted[id] = owners.size > 1 ? 'review: uploads now in several entries'
      : builtChannels && !builtChannels.has(channel) ? 'channel not built this run'
        : available && !ownUploads.some((v) => available.has(v)) ? 'removed by the channel'
          : 'not listed under the current rules';
  }

  // 4. Registry: every live ID with all its uploads so far; every other ID's state.
  // An entry is only rewritten when something about it changed (state, channel, type or a new upload), so a routine
  // rebuild leaves the file as it was.
  for (const n of next) {
    const r = reg[n.id] || { first: now };
    const u = [...new Set([...(r.u || []), ...own(n)])];
    if (r.s === 'live' && r.c === n.channel && r.t === n.type && u.length === (r.u || []).length) continue;
    reg[n.id] = { ...r, s: 'live', c: n.channel, t: n.type, u, last: now };
    delete reg[n.id].to; delete reg[n.id].why;
  }
  for (const [from, to] of Object.entries(moves)) {
    const p = before.get(from); const r = reg[from] || { first: now, c: p?.channel, t: p?.type };
    reg[from] = { ...r, s: 'moved', to, u: [...new Set([...(r.u || []), ...(p ? own(p) : [])])] };
    delete reg[from].why;
  }
  for (const [id, why] of Object.entries(accounted)) {
    const p = before.get(id); const r = reg[id] || { first: now, c: p?.channel, t: p?.type };
    reg[id] = { ...r, s: 'gone', why, u: [...new Set([...(r.u || []), ...(p ? own(p) : [])])] };
    delete reg[id].to;
  }

  // 5. Nothing may disappear unaccounted, and no two entries may share an ID.
  assertContinuity([...before.keys()], next.map((n) => n.id), moves, accounted);
  return { titles: next, moves, accounted };
}

// Every ID live before is live, redirected or accounted for; no ID is used twice. Throws otherwise.
function assertContinuity(beforeIds, nextIds, moves, accounted) {
  const live = new Set(nextIds);
  if (live.size !== nextIds.length) throw new Error('ID continuity: two entries would share an ID');
  const lost = beforeIds.filter((id) => !live.has(id) && !moves[id] && !accounted[id]);
  if (lost.length) throw new Error(`ID continuity: ${lost.length} IDs would disappear unaccounted (${lost.slice(0, 5).join(', ')})`);
  for (const to of Object.values(moves)) if (!live.has(to)) throw new Error(`ID continuity: redirect to ${to}, which is not live`);
}

// One catalogue rebuild (discover-youtube.js, discover-dailymotion.js): settles the IDs of nextTitles in place and
// returns commit(), which writes the registry and the new redirects. Throws, before anything is written, when an ID
// would disappear unaccounted or two entries would share an ID.
function continuityStep(previousTitles, nextTitles, { prefix, available = null, builtChannels = null, dataDir = DATA, now } = {}) {
  const files = { registry: path.join(dataDir, 'id-registry.json'), moves: path.join(dataDir, 'id-moves.json') };
  const registry = readRegistry(files.registry);
  const result = carryIds(previousTitles, nextTitles, {
    registry, prefix, available, builtChannels, now,
    different: differentPairs(path.join(dataDir, 'different-uploads.json')),
    copies: confirmedCopies(path.join(dataDir, 'same-film.json')),
  });
  const issued = Object.keys(registry.ids).length;
  return {
    ...result,
    commit() {
      // IDs are never removed from the registry.
      const before = readRegistry(files.registry);
      const lost = Object.keys(before.ids).filter((id) => !registry.ids[id]);
      if (lost.length || Object.keys(registry.ids).length < issued) throw new Error(`ID continuity: registry would lose ${lost.length} IDs`);
      writeRegistry(registry, files.registry);
      return writeMoves(result.moves, files.moves);
    },
  };
}

module.exports = { uploadsOf, primaryOf, differentPairs, confirmedCopies, readRegistry, writeRegistry, readMoves, writeMoves, carryIds, assertContinuity, continuityStep };
