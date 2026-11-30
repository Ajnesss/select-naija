// Evidence features for same-channel alternates (offline): frames, posters, synopsis, credited cast, runtime.
const fs = require('fs');
const path = require('path');
const { verdict, hamming } = require('./frames');
const root = path.join(__dirname, '..');
const F = require('../research/identity/legacy-frames.json').youtube;
const E = require('../research/identity/alternate-evidence.json');
const H = require('../data/youtube-health.json').videos;
const K = ['hq1', 'hq2', 'hq3'];
const frames = (v) => (F[v] ? K.map((k) => F[v][k]) : null);
// Channel boilerplate: description lines repeated across the channel's uploads in this set.
const chanOf = new Map(); const lineCount = new Map();
const lines = (d) => String(d || '').split(/\n+/).map((l) => l.trim().toLowerCase()).filter((l) => l.length > 15);
function prepare(pairs, channelOf) {
  for (const p of pairs) for (const v of [p.primary, p.alternate]) { chanOf.set(v, channelOf(p)); }
  const seen = new Set();
  for (const [v, ch] of chanOf) { if (seen.has(v)) continue; seen.add(v); for (const l of new Set(lines(E.meta[v]?.description))) { const k = `${ch}|${l}`; lineCount.set(k, (lineCount.get(k) || 0) + 1); } }
}
const STOP = new Set('this that with from they their them have will what when where which while your yours about into only also just more most very much such than then there these those were been being would could should movie movies nollywood nigerian latest full watch subscribe channel please like share comment enjoy trending african film films story stars starring cast new 2015 2016 2017 2018 2019 2020 2021 2022 2023 2024 2025 2026 part season episode final'.split(' '));
const synopsis = (v) => { const ch = chanOf.get(v); return lines(E.meta[v]?.description).filter((l) => (lineCount.get(`${ch}|${l}`) || 0) <= 2 && !/^(starring|cast|featuring|#|http)/.test(l)).join(' '); };
const words = (s) => [...new Set((s.match(/[a-z]{4,}/g) || []).filter((w) => !STOP.has(w)))];
const castOf = (v) => {
  const m = E.meta[v] || {}; const txt = `${m.title || ''}\n${m.description || ''}`;
  const out = new Set();
  for (const mm of txt.matchAll(/(?:starring|staring|cast|featuring|ft\.?)\s*[:;-]?\s*([^\n#]{4,200})/gi)) for (const n of mm[1].split(/\s*(?:,|&|\/|\band\b|\|)\s*/)) { const x = n.trim().toLowerCase(); if (/^[a-z]+(?:[ -][a-z]+){1,2}$/.test(x)) out.add(x); }
  return out;
};
/** Credited casts in conflict: no shared name or name word ("Mide FM Abiodun" = "Mide Martins"), or two full
 *  casts of 5+ names sharing at most one actor. Unknown or short casts are never a conflict. */
function castsConflict(a, b) {
  const A = [...a], B = [...b];
  if (A.length < 2 || B.length < 2) return false;
  const tok = (xs) => new Set(xs.flatMap((n) => n.split(/[ -]/)).filter((w) => w.length >= 4));
  const ta = tok(A), tb = tok(B);
  const shared = A.filter((x) => B.includes(x)).length;
  if (shared === 0 && ![...ta].some((w) => tb.has(w))) return true;
  return A.length >= 5 && B.length >= 5 && shared <= 1;
}
function features(p) {
  const v = verdict(frames(p.primary), frames(p.alternate), H[p.primary]?.seconds, H[p.alternate]?.seconds);
  const dd = H[p.primary]?.seconds && H[p.alternate]?.seconds ? Math.abs(H[p.primary].seconds - H[p.alternate].seconds) : null;
  const pa = E.posters[p.primary], pb = E.posters[p.alternate];
  const poster = pa && pb ? hamming(pa[0], pb[0]) : null;
  const sa = words(synopsis(p.primary)), sb = new Set(words(synopsis(p.alternate)));
  const syn = sa.length >= 12 && sb.size >= 12 ? sa.filter((w) => sb.has(w)).length / Math.min(sa.length, sb.size) : null;
  const ca = castOf(p.primary), cb = castOf(p.alternate);
  // Overlap counts shared name words too: "Mide FM Abiodun" and "Mide Martins" are one actress under two names, so
  // casts are "disjoint" only when no name word is shared at all.
  const tok = (set) => new Set([...set].flatMap((n) => n.split(/[ -]/)).filter((w) => w.length >= 4));
  const ta = tok(ca), tb = tok(cb);
  const cast = ca.size >= 2 && cb.size >= 2 ? [...ca].filter((x) => cb.has(x)).length + [...ta].filter((w) => tb.has(w)).length : null;
  return { ...p, frames: v.result, distances: v.distances, dd, poster, synopsisOverlap: syn == null ? null : +syn.toFixed(2), sharedCast: cast, castA: [...ca], castB: [...cb] };
}
module.exports = { prepare, features, frames, castsConflict };
