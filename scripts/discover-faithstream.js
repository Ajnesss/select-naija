#!/usr/bin/env node
'use strict';

// Lists FaithStream's Nigerian films and series for Select Naija's catalogue (data/faithstream.json).
// Signed in with Select Naija's own account (FAITHSTREAM_EMAIL / _PASSWORD). A title is kept only when it is
// identified as Nigerian: a known Nigerian production, the publisher label "Mount Zion", or a description naming
// Nigeria, a Nigerian place, language or typical Nigerian names. Streams are not stored: they are requested at play
// time (playback URLs expire after an hour).
//
// Films: one catalogue title per film; several uploads of the same film become alternative streams.
// Numbered uploads without an episode marker ("The Peace Maker 1", "… 2") are the parts of one film.
// Series: built from episode uploads ("ABATTOIR S2 EP6", "Corpers Lodge Ep 4", "ABATTOIR 3 EP 1" = season 3).

const fs = require('fs');
const path = require('path');
const { createClient } = require('../src/engine/http');
const { normalize } = require('../src/text');
const faithstream = require('../src/providers/faithstream');

const KNOWN_NIGERIAN = new Set([
  'stranded', 'land of fury', 'undersiege', 'under siege', 'perilous time', 'perilous times', 'the train', 'broken pitcher',
  'prodigal ones', 'rapture nightmare', 'tribulation night', 'apoti eri', 'eternal verdict', 'enoch', 'ipenija',
  'burning coles', 'the manager', 'jailer', 'legion', 'family riot', 'youthful lust', 'fiwajomi', 'stalker', 'haunt', 'haunted',
  'abejoye', 'corpers lodge', 'god calling', 'my defender', 'journey in the circle', 'abattoir', 'gbemi', 'the peacemaker',
  'the kingmaker', 'dying with the king', 'ina abe aso', 'the accountant', 'recitation', 'love and porridge',
  'breaking point', // credited cast Okoligwe Macdonald, Peace Iboi, Elizabeth Okerinu (Nigerian names; FaithStream lists no country)
  // Deep Thots Films (Lagos; Opeyemi Akintunde): FaithStream lists these as "A DT/Deep Thought Movie Production"
  // with no country. SIMS premiered in Lagos (nollytrailers.com, "SIMS Movie Premiere", 2018).
  'stepping into maggies shoes', 'winny the boss',
]);
// FaithStream names some films by an abbreviation: "SIMS 1" is Stepping Into Maggie's Shoes (Deep Thots Films).
// Checked with the server account on 8 Dec 2026: SIMS 1 plays 120 min (the film: IMDb tt11953834, 2020, 2 h 10 min);
// SIMS 2 plays 77 min on its own, so it is not part 2 of the same cut but a separate upload (a sequel or another
// film) whose identity is unconfirmed: it is not mapped, and stays out. year and minutes: the film's own record,
// used to check the upload's running time (within 15% either way).
const RENAMED = new Map([['sims', { name: "Stepping Into Maggie's Shoes", year: 2020, minutes: 130, imdbId: 'tt11953834' }]]);
// Mount Zion's own YouTube channels (data/channels.json: approved, owner Mount Zion Faith Ministries) carry the
// producer's complete uploads. A FaithStream film well shorter than the producer's own upload of the same name is a
// partial upload (e.g. Broken Pitcher 94 min vs 121 min on Damilola Mike-Bamiloye's channel), not the film.
const PRODUCER_CHANNELS = new Set(['Damilola Mike-Bamiloye', 'MOUNTZIONFILMS', 'Kingdom Mount Zion Movies']);
function producerLengths(titles) {
  const out = new Map();
  out.parts = new Map(); // name → minutes of each part, for the producer's films uploaded in parts
  for (const t of titles || []) {
    if (t.type !== 'movie' || !PRODUCER_CHANNELS.has(t.channelName)) continue;
    const m = Number(String(t.runtime || '').match(/\d+/)?.[0]);
    if (m) out.set(key(t.name), Math.max(out.get(key(t.name)) || 0, m));
    const parts = (t.parts || []).map((p) => p.minutes).filter(Boolean);
    if (parts.length > 1) out.parts.set(key(t.name), parts);
  }
  return out;
}
/**
 * "partial: …" when this FaithStream film is only a piece of the producer's own film: it runs ≥ 1/0.85 times longer
 * under the same name (Stranded: 49 of 451 min), or the producer's film is in parts and "<name> N" matches part N's
 * length (Stranded 2: 82 min = part 2 of Mount Zion's 5-part Stranded, 83 min). Else null.
 */
function partialAgainstProducer(name, minutes, lengths) {
  const full = lengths.get(key(name));
  if (full && minutes && minutes < 0.85 * full) return `partial: ${minutes} of ${full} min (producer's own upload)`;
  const n = parseNumbered(tidy(name));
  const parts = n && lengths.parts?.get(key(n.base));
  const part = parts?.[n.n - 1];
  if (part && minutes && Math.abs(minutes - part) <= Math.max(4, 0.1 * part)) return `partial: part ${n.n} of ${parts.length} of the producer's ${n.base} (${minutes} ≈ ${part} min)`;
  return null;
}

// FaithStream's own language field. Mapped only when it names a language; when it is missing or unrecognised the
// title gets no language (shown as "language not stated"), never English by default.
const LANG = [[/^(english|eng|en)$/i, 'en'], [/^(yoruba|yor|yo)$/i, 'yo'], [/^(igbo|ibo|ig)$/i, 'ig'], [/^(hausa|hau|ha)$/i, 'ha'], [/^(nigerian )?pidgin$|^pcm$/i, 'pcm']];
function languagesOf(x) {
  const values = (Array.isArray(x?.language) ? x.language : String(x?.language ?? '').split(/[,/;&]|\band\b/)).map((v) => String(v).trim()).filter(Boolean);
  return [...new Set(values.map((v) => LANG.find(([re]) => re.test(v))?.[1]).filter(Boolean))];
}

/** Episodes shorter than half the median episode length of their series (needs 3+ measured episodes). */
function fragmentEpisodes(videos = []) {
  const mins = videos.map((v) => v.minutes).filter(Boolean).sort((a, b) => a - b);
  if (mins.length < 3) return [];
  const median = mins.length % 2 ? mins[(mins.length - 1) / 2] : (mins[mins.length / 2 - 1] + mins[mins.length / 2]) / 2;
  return videos.filter((v) => v.minutes && v.minutes < 0.5 * median);
}

/** The upload that is a renamed film ("SIMS" or "SIMS 1") → { name, part: null }; numbers above 1 → null. */
function renamedPart(title) {
  const n = parseNumbered(tidy(title));
  const base = n ? key(n.base) : key(title);
  const film = RENAMED.get(base);
  if (!film || (n && n.n !== 1)) return null;
  return { name: film.name, part: null };
}
const NIGERIAN_TEXT = /\b(nigeria|nigerian|lagos|abuja|ibadan|enugu|kano|port harcourt|yoruba|igbo|hausa|naija|mount zion|mzfm|adeboye|kolade|temilola|adesewa|abayomi|funke|olakunle|iremoje|kunle|tunde|yemi|tolu|seun|bisi|emeka|ngozi|nkechi|chinedu|obinna|sade|dapo|ifedayo|buka)\b/i;
const NOT_FILMS = /^(day \d+|renewed mind|daily prayers|open mic|loosed to love|positioning yourself|healing, not burdens|forgive yourself|stop the hustle|become mercy|never messy|new fix testing|gc trailer|burnng bush|moses and the burning bush|parable of the talents)/i;

const tidy = (s) => String(s || '').replace(/\s+/g, ' ').trim();
const pretty = (s) => (s === s.toUpperCase() ? s.toLowerCase().replace(/(^|[\s(-])([a-z])/g, (m, a, b) => a + b.toUpperCase()).replace(/\b(Of|The|And|In|A|With)\b(?!$)/g, (w, _x, i) => (i === 0 ? w : w.toLowerCase())) : s);
const key = (s) => normalize(String(s).replace(/&/g, ' and ')).replace(/\bthe\b/g, '').replace(/\s+/g, '');

// "ABATTOIR S2 EP6" → { base: 'ABATTOIR', season: 2, episode: 6 }; "ABATTOIR 3 EP 1" → season 3; "Corpers Lodge Ep 4" → season 1
function parseEpisode(title) {
  const t = tidy(title);
  const m = t.match(/^(.*?)\s*(?:S(?:eason)?\s*(\d+))?\s*(?:EP(?:ISODE)?\.?\s*(\d+))\s*$/i);
  if (!m) return null;
  let base = tidy(m[1]);
  let season = m[2] ? Number(m[2]) : null;
  const trailing = base.match(/^(.*\D)\s+(\d{1,2})$/);
  if (!season && trailing) { base = tidy(trailing[1]); season = Number(trailing[2]); }
  base = base.replace(/\bS\d+$/i, '').trim();
  return { base, season: season || 1, episode: Number(m[3]) };
}
// "THE PEACE MAKER 1" → { base: 'THE PEACE MAKER', n: 1 }
function parseNumbered(title) {
  const m = tidy(title).match(/^(.*\D)\s+(\d{1,2})$/);
  return m ? { base: tidy(m[1]), n: Number(m[2]) } : null;
}

// Groups names that are the same apart from spacing or a typo ("COPRERS LODGE" / "CORPERS LODGE").
function sameName(a, b) {
  const x = key(a); const y = key(b);
  if (x === y) return true;
  if ((x.match(/\d+$/) || [''])[0] !== (y.match(/\d+$/) || [''])[0]) return false; // "Stranded" ≠ "Stranded 2"
  if (Math.abs(x.length - y.length) > 2 || x.length < 6) return false;
  const d = Array.from({ length: x.length + 1 }, (_, i) => [i, ...Array(y.length).fill(0)]);
  for (let j = 1; j <= y.length; j += 1) d[0][j] = j;
  for (let i = 1; i <= x.length; i += 1) for (let j = 1; j <= y.length; j += 1) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1));
  return d[x.length][y.length] <= 2;
}
const known = (name) => [...KNOWN_NIGERIAN].some((k) => sameName(k, name));
// Yoruba and Igbo given-name/surname stems that are distinctively Nigerian (used on credited cast only).
const NIGERIAN_CAST = /\b(ade[a-z]+|olu[a-z]+|oluwa[a-z]*|ayo[a-z]+|bola[a-z]*|femi|tunde|kunle|yemi|toyin|funmi[a-z]*|bukola|damilola|temitope|chukwu[a-z]*|chi[a-z]{3,}|nnamdi|ngozi|nkechi|okafor|okonkwo|eze[a-z]*|nwa[a-z]+|uche[a-z]*|ifeanyi|emeka|obinna|bamiloye|ogunleye|odunlade|ajayi|adeyemi|okoro|ibe[a-z]+)\b/i;
const isNigerian = (x, name) => known(name) || /mount zion/i.test(x.publisher || '') || NIGERIAN_TEXT.test(`${x.description} ${x.title} ${(x.keywords || []).join(' ')}`)
  || (x.cast || []).filter((c) => NIGERIAN_CAST.test(c)).length >= 2;

async function main() {
  const client = createClient({ timeoutMs: 15000, rateLimit: 4 });
  const ctx = { client, env: process.env, log: (m) => console.log(`  › ${m}`), match: () => {} };
  const items = await faithstream.loadCatalogue(ctx);
  // Full catalogue listing (titles and metadata only, no stream addresses), so missed Nigerian titles can be reviewed.
  fs.mkdirSync(path.join(__dirname, '..', 'reports'), { recursive: true });
  fs.writeFileSync(path.join(__dirname, '..', 'reports', 'faithstream-catalogue.json'), `${JSON.stringify(items.map((x) => ({
    title: x.title, type: x.typeName || x.type, minutes: x.minutes, year: x.year, regions: x.regions, publisher: x.publisher,
    series: x.seriesTitle, cast: (x.cast || []).slice(0, 6), keywords: (x.keywords || []).slice(0, 6), nigerian: isNigerian(x, x.title), description: String(x.description || '').slice(0, 240),
  })), null, 1)}\n`);
  const episodic = (x) => /series|episode/i.test(`${x.type} ${x.typeName}`);
  const filmLike = (x) => /movie|film/i.test(`${x.type} ${x.typeName}`);

  const films = []; // { name, fsIds, parts, x }
  const addFilm = (name, x, part) => {
    let f = films.find((y) => sameName(y.name, name));
    if (!f) { f = { name, x, uploads: [], parts: new Map(), partMinutes: [] }; films.push(f); }
    if (part) { f.parts.set(part, x.id); f.partMinutes.push(x.minutes || 0); } else f.uploads.push(x.id);
  };
  const series = []; // { name, episodes: Map("s:e" -> {season, episode, fsId, title}), x }

  for (const x of items) {
    const title = tidy(x.title);
    if (!title || NOT_FILMS.test(title)) continue;
    const ep = episodic(x) ? parseEpisode(title) : null;
    if (ep && ep.base) {
      if (!isNigerian(x, ep.base)) continue;
      let s = series.find((y) => sameName(y.name, ep.base));
      if (!s) { s = { name: ep.base, x, episodes: new Map() }; series.push(s); }
      const k = `${ep.season}:${ep.episode}`;
      if (!s.episodes.has(k)) s.episodes.set(k, { season: ep.season, episode: ep.episode, fsId: x.id, title: `Episode ${ep.episode}` });
      continue;
    }
    const renamed = renamedPart(title);
    if (renamed) { addFilm(renamed.name, x, renamed.part); continue; }
    const numbered = episodic(x) ? parseNumbered(title) : null;
    if (numbered) { if (isNigerian(x, numbered.base)) addFilm(numbered.base, x, numbered.n); continue; }
    if (!filmLike(x) && !episodic(x)) continue;
    if (!isNigerian(x, title)) continue;
    addFilm(title, x, null);
  }

  const out = { generatedAt: new Date().toISOString(), source: 'FaithStream (thefaithstream.com)', titles: [] };
  for (const f of films) {
    const name = pretty(f.name);
    const partIds = [...f.parts.entries()].sort((a, b) => a[0] - b[0]).map(([, id]) => id);
    const isParts = partIds.length > 1 && !f.uploads.length;
    // A film in parts runs for all its parts together; if any part's length is unknown it is read from the playlists.
    const minutes = isParts ? (f.partMinutes.every((m) => m) ? f.partMinutes.reduce((a, b) => a + b, 0) : 0) : f.x.minutes;
    out.titles.push({
      id: `snaija-fs-${normalize(name).replace(/ /g, '-')}`, type: 'movie', name, year: f.x.year || [...RENAMED.values()].find((r) => r.name === f.name)?.year || null, imdbId: [...RENAMED.values()].find((r) => r.name === f.name)?.imdbId || undefined,
      runtime: minutes ? `${minutes} min` : undefined,
      description: f.x.description && !/uploaded without metadata|description here/i.test(f.x.description) ? f.x.description : undefined,
      poster: f.x.poster || undefined, languages: languagesOf(f.x), languageFrom: languagesOf(f.x).length ? 'faithstream' : 'not stated', genres: ['Faith', 'Drama'], live: ['faithstream'],
      fsIds: isParts ? partIds : [...f.uploads, ...partIds], ...(isParts ? { fsParts: true } : {}),
    });
  }
  for (const s of series) {
    const videos = [...s.episodes.values()].sort((a, b) => a.season - b.season || a.episode - b.episode);
    const name = pretty(s.name).replace(/^Coprers|^Corpers/i, "Corper's");
    out.titles.push({ id: `snaija-fs-${normalize(name).replace(/ /g, '-')}`, type: 'series', name, poster: s.x.poster || undefined, languages: languagesOf(s.x), languageFrom: languagesOf(s.x).length ? 'faithstream' : 'not stated', genres: ['Faith', 'Drama'], live: ['faithstream'], videos });
  }
  // Keep only videos FaithStream will actually play (some uploads are listed but not playable yet).
  let dropped = 0;
  for (const t of out.titles) {
    if (t.fsIds) {
      const ok = [];
      for (const id of t.fsIds) if (await faithstream.playable(ctx, id)) ok.push(id); else dropped += 1;
      if (t.fsParts && ok.length !== t.fsIds.length) { t.fsIds = []; continue; } // a film missing a part is not offered
      t.fsIds = ok;
    }
    if (t.videos) {
      const ok = [];
      for (const v of t.videos) if (await faithstream.playable(ctx, v.fsId)) ok.push(v); else dropped += 1;
      t.videos = ok;
    }
  }
  out.titles = out.titles.filter((t) => (t.fsIds ? t.fsIds.length : t.videos?.length));
  // Running times, read from the playlists when the catalogue has none, so these titles can be matched to the same
  // film or series from another provider (e.g. the producer's own YouTube channel) by running time.
  let measured = 0;
  for (const t of out.titles) {
    if (t.type === 'movie' && !t.runtime && t.fsIds?.length) {
      const ids = t.fsParts ? t.fsIds : [t.fsIds[0]];
      const m = [];
      for (const id of ids) m.push(await faithstream.minutes(ctx, id));
      if (m.every((x) => x)) { t.runtime = `${m.reduce((a, b) => a + b, 0)} min`; measured += 1; }
    }
    for (const v of t.videos || []) if (!v.minutes) { v.minutes = (await faithstream.minutes(ctx, v.fsId)) || undefined; if (v.minutes) measured += 1; }
  }
  console.log(`  › running time read from the playlist for ${measured} film(s)/episode(s)`);
  // An episode under half its series' typical (median) length is a fragment, not the episode (Abattoir S2E4: 18 min
  // where the others run 42–64). Left out, like short "films".
  for (const t of out.titles.filter((x) => x.videos)) {
    const frags = fragmentEpisodes(t.videos);
    if (frags.length) console.log(`  › ${t.name}: left out as fragments ${frags.map((v) => `S${v.season}E${v.episode} (${v.minutes} min)`).join(', ')}`);
    t.videos = t.videos.filter((v) => !frags.includes(v));
  }
  // A "film" under 40 minutes on FaithStream is a fragment, not the film: e.g. Haunted 10 min, Dying with the King
  // 23 min, Stalker 26 min, where the producer's full uploads run 50, 123 and 59 minutes. Offering it as the film
  // would mislead, so it is left out (series episodes are not affected).
  const short = out.titles.filter((t) => t.type === 'movie' && Number(String(t.runtime || '').match(/\d+/)?.[0]) < 40);
  if (short.length) console.log(`  › left out as incomplete (under 40 min): ${short.map((t) => `${t.name} ${t.runtime}`).join(', ')}`);
  out.titles = out.titles.filter((t) => !short.includes(t));
  // A renamed film whose parts run well short of the film's recorded length is missing something: left out.
  const cut = out.titles.filter((t) => { const r = [...RENAMED.values()].find((x) => x.name === t.name); const m = Number(String(t.runtime || '').match(/\d+/)?.[0]); return r?.minutes && (!m || m < 0.85 * r.minutes || m > 1.15 * r.minutes); });
  if (cut.length) console.log(`  › left out (running time does not match the film's recorded length): ${cut.map((t) => `${t.name} ${t.runtime || '?'}`).join(', ')}`);
  out.titles = out.titles.filter((t) => !cut.includes(t));
  let lengths = new Map();
  try { lengths = producerLengths(JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'youtube.json'), 'utf8')).titles); } catch { /* no reference: keep all */ }
  const partial = out.titles.filter((t) => t.type === 'movie' && !t.fsParts && partialAgainstProducer(t.name, Number(String(t.runtime || '').match(/\d+/)?.[0]), lengths));
  if (partial.length) console.log(`  › left out as partial uploads: ${partial.map((t) => `${t.name} (${partialAgainstProducer(t.name, Number(String(t.runtime).match(/\d+/)[0]), lengths)})`).join(', ')}`);
  out.titles = out.titles.filter((t) => !partial.includes(t));
  console.log(`  › ${dropped} listed video(s) not playable on FaithStream right now; left out`);
  fs.writeFileSync(path.join(__dirname, '..', 'data', 'faithstream.json'), `${JSON.stringify(out, null, 1)}\n`);
  const nFilms = out.titles.filter((t) => t.type === 'movie').length;
  const nSeries = out.titles.filter((t) => t.type === 'series');
  console.log(`FaithStream: ${items.length} videos → ${nFilms} Nigerian films, ${nSeries.length} Nigerian series (${nSeries.reduce((n, t) => n + t.videos.length, 0)} episodes)`);
  for (const t of out.titles) console.log(`  ${t.type === 'series' ? 'series' : 'film  '} ${t.name}${t.videos ? ` — ${t.videos.map((v) => `S${v.season}E${v.episode}`).join(' ')}` : `${t.fsParts ? ` (${t.fsIds.length} parts)` : t.fsIds.length > 1 ? ` (${t.fsIds.length} uploads)` : ''}${t.runtime ? ` ${t.runtime}` : ''}`}`);
}

if (require.main === module) main().catch((err) => { console.error(err); process.exit(1); });
module.exports = { parseEpisode, parseNumbered, sameName, pretty, isNigerian, renamedPart, fragmentEpisodes, languagesOf, producerLengths, partialAgainstProducer, main };
