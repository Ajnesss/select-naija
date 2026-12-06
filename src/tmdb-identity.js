'use strict';
// 0.22.7: is a TMDB record the same film as a channel upload? The name only nominates the record (scripts/
// match-tmdb.js searches TMDB by name, Nigerian productions only); it never establishes identity. The verdict
// compares TMDB's own record (year, countries, cast, directors, producers, companies, synopsis, running time) with the
// uploader's own data (upload title and description, credited cast, channel, upload date, running time of its parts).
//   same       — positive evidence (a credited person in common; the same synopsis; the producing company is the
//                channel) and nothing that rules it out
//   different  — credited casts with no one in common; a TMDB release after the upload; a stated year more than a
//                year away from TMDB's
//   uncertain  — anything else (no evidence either way, or only a running-time conflict): TMDB details not imported
const { normalize } = require('./text');

const STOP = new Set('the and for with his her their was are from that this who when after into but she he they its them him has have had will one two life love story man woman young new home family film movie must what how all out about more than then there where while being been can not only own our your you yet nollywood nigerian latest full watch subscribe channel starring drama'.split(' '));
const COMMON = new Set('But As When After The A An In On Their His Her She He They This That With From Will Can What Who One Two Nigerian Lagos Nigeria Africa African God Love Life Family While Despite Meanwhile Nollywood Watch Subscribe Are Our Its Story Part Season Episode Movie Film Series New Old Day Night Man Woman Wife Husband King Queen Chief Mother Father Son Daughter Sister Brother'.split(' '));
const words = (s) => new Set(normalize(s || '').split(' ').filter((w) => w.length >= 3 && !STOP.has(w)));
const names = (s) => [...new Set((String(s || '').match(/\b[A-Z][a-z]{2,}\b/g) || []).filter((w) => !COMMON.has(w)))];
const surname = (n) => n.split(' ').slice(-1)[0];
const NOT_NAME = /\b(latest|movie|movies|nigerian|nollywood|yoruba|igbo|hausa|full|hd|new|part|season|episode|trending|drama|comedy|film|films|official|trailer|tv|channel|exclusive|premiere|african|ghana|ghanaian|naija|classic|original|story|the|of|and|a|in|love|my|for|is|on|to|watch|now|only|today|this|week|20\d\d|19\d\d)\b/i;

/** Credited people named by the uploader: name lists in the upload titles, and "Starring:"/"Cast:" lines. */
function uploadCredits(titles, descriptions, filmName = '') {
  const out = new Set();
  const add = (chunk) => {
    for (let n of chunk.split(/[,|/&;+]|\s-\s|\band\b|\bft\.?|\bfeat\.?/i)) {
      n = n.replace(/[^\p{L}\s.'-]/gu, ' ').replace(/\s+/g, ' ').trim();
      // Keep the words before the first non-name word ("Sonia Uche Latest 2022 Nigerian Movie" → "Sonia Uche").
      const w = [];
      for (const x of n.split(' ')) { if (!x || NOT_NAME.test(x)) break; w.push(x); }
      if (w.length < 2 || w.length > 4) continue;
      out.add(w.join(' '));
    }
  };
  const film = normalize(filmName);
  for (const t0 of titles || []) {
    let t = String(t0).replace(/#\S+/g, ' ').replace(/\([^)]*\)/g, (m) => (m.includes(',') ? m.replace(/[()]/g, ' , ') : ' '));
    // Drop the film's own name from the front, then read name lists from what follows.
    if (film) {
      const words = t.split(/\s+/);
      for (let i = Math.min(words.length, 12); i > 0; i--) {
        if (normalize(words.slice(0, i).join(' ')) === film) { t = ` - ${words.slice(i).join(' ')}`; break; }
      }
    }
    add(t);
  }
  for (const d of descriptions || []) {
    for (const m of String(d).matchAll(/(?:starring|cast|featuring)\s*[:\-]\s*([^\n#]{3,200})/gi)) add(m[1]);
  }
  return [...out];
}

/** Director named by the uploader ("Directed by X", "Director: X"), or null. */
function uploadDirector(descriptions) {
  for (const d of descriptions || []) {
    const m = String(d).match(/(?:directed by|director\s*[:\-])\s*([\p{L}.' -]{4,40})/iu);
    if (m) return m[1].replace(/\s+(and|for|by|produced|written|executive|starring|cast)\b.*$/i, '').replace(/[.\s]+$/, '').trim();
  }
  return null;
}

/** Production house named by the uploader ("PRODUCTION HOUSE: X", "PRODUCTION COMPANY: X"), or null. */
function uploadProducer(descriptions) {
  for (const d of descriptions || []) {
    const m = String(d).match(/production (?:house|company)\s*[:\-]\s*([^\n.|#]{3,60})/i);
    if (m) return m[1].trim();
  }
  return null;
}

/**
 * @param tmdb   { year, date, countries, cast, directors, producers, companies, overview, runtime } (TMDB's own record)
 * @param upload { name, year, yearIsUpload, uploadYear, uploadDate, channel, cast, minutes, text, producer, director } — uploader's data;
 *               text is the upload titles and descriptions, cast the people the uploader credits, producer the
 *               production house the uploader names
 */
function identifyTmdb(tmdb, upload) {
  const evidence = [];
  const conflicts = [];
  const text = normalize([...(upload.cast || []), upload.text || ''].join(' '));
  const has = (n) => { const k = normalize(n); return k.split(' ').length >= 2 && ` ${text} `.includes(` ${k} `); };
  const people = [...new Set([...(tmdb.cast || []), ...(tmdb.directors || []), ...(tmdb.producers || [])])];
  const shared = people.filter(has);
  if (shared.length) evidence.push(`credited on both: ${shared.slice(0, 5).join(', ')}`);

  const A = words(tmdb.overview);
  const B = words(upload.text);
  if (A.size >= 4 && B.size >= 4) {
    let n = 0;
    for (const w of A) if (B.has(w)) n += 1;
    if (n >= 4 && n / Math.min(A.size, B.size) >= 0.35) evidence.push(`synopses share ${n} words`);
  }
  const own = new Set(normalize(upload.name || '').split(' '));
  const pn = names(tmdb.overview).filter((n) => !own.has(normalize(n)) && ` ${text} `.includes(` ${normalize(n)} `));
  if (pn.length >= 2) evidence.push(`synopsis names on both: ${pn.join(', ')}`);
  const ch = normalize(upload.channel || '').replace(/\b(tv|tv\+|channel|studios?|films?|movies?|entertainment|official)\b/g, '').trim();
  const co = (tmdb.companies || []).find((c) => { const k = normalize(c).replace(/\b(tv|studios?|films?|movies?|entertainment|productions?|ltd|limited|media)\b/g, '').trim(); return k.length >= 4 && ch.length >= 4 && (k.includes(ch) || ch.includes(k)); });
  if (co) evidence.push(`TMDB production company ${co} is the channel`);

  const tc = (upload.cast || []).map(normalize).filter((n) => n.split(' ').length >= 2);
  const ta = (tmdb.cast || []).map(normalize);
  if (tc.length >= 2 && ta.length >= 2 && !shared.length && !tc.some((c) => ta.some((a) => a === c || (surname(a) === surname(c) && a[0] === c[0])))) {
    conflicts.push({ hard: true, why: `credited casts share no one (upload: ${(upload.cast || []).slice(0, 3).join(', ')}; TMDB: ${(tmdb.cast || []).slice(0, 3).join(', ')})` });
  }
  if (upload.channel && (tmdb.countries || []).length && !tmdb.countries.some((c) => /^(NG|GH)$/.test(c))) {
    conflicts.push({ hard: shared.length < 2, why: `TMDB lists ${tmdb.countries.join(', ')} as the production country; the upload is from a Nollywood channel` });
  }
  const sameName = (a, b) => { const x = normalize(a).split(' '); const y = normalize(b).split(' '); return x.every((w) => y.includes(w)) || y.every((w) => x.includes(w)); };
  if (upload.director && (tmdb.directors || []).length && !(tmdb.directors || []).some((d) => sameName(d, upload.director))) {
    conflicts.push({ hard: true, why: `the uploader credits director ${upload.director}; TMDB lists ${(tmdb.directors || []).join(', ')}` });
  }
  if (upload.producer && (tmdb.companies || []).length && !co) {
    const p = normalize(upload.producer).replace(/\b(films?|studios?|productions?|ltd|limited|media|entertainment|nig|nigeria)\b/g, '').trim();
    const named = (tmdb.companies || []).some((c) => { const k = normalize(c); return p.length >= 4 && k.includes(p); });
    if (!named) conflicts.push({ hard: true, why: `the uploader names the production house ${upload.producer}; TMDB lists ${(tmdb.companies || []).join(', ')}` });
  }
  // A film cannot be uploaded before it exists: a TMDB release more than 30 days after the first upload rules it out.
  const rel = tmdb.date ? Date.parse(tmdb.date) : null;
  const up = upload.uploadDate ? Date.parse(upload.uploadDate) : null;
  if (rel && up && rel - up > 30 * 86400000) conflicts.push({ hard: true, why: `TMDB release ${tmdb.date} is after the upload (${upload.uploadDate})` });
  else if (!rel && tmdb.year && upload.uploadYear && tmdb.year > upload.uploadYear + 1) conflicts.push({ hard: true, why: `TMDB release ${tmdb.year} is after the upload (${upload.uploadYear})` });
  // A year in an upload title is often marketing ("Latest 2018" on a 2008 classic): a disagreement only counts as soft.
  if (tmdb.year && upload.year && upload.yearIsUpload === false && Math.abs(tmdb.year - upload.year) > 1) conflicts.push({ hard: false, why: `the upload title says ${upload.year}, TMDB ${tmdb.year}` });
  if (tmdb.runtime && upload.minutes && Math.abs(tmdb.runtime - upload.minutes) > 0.25 * Math.max(tmdb.runtime, upload.minutes)) {
    conflicts.push({ hard: false, why: `running time ${tmdb.runtime} min on TMDB, ${upload.minutes} min uploaded` });
  }
  let verdict;
  if (conflicts.some((c) => c.hard) && shared.length < 2) verdict = 'different';
  else if (evidence.length && !conflicts.length) verdict = 'same';
  else if (shared.length >= 2 || evidence.length >= 2) verdict = 'same';
  else verdict = 'uncertain';
  const confidence = verdict === 'same' ? (shared.length >= 2 || evidence.length >= 2 ? 'high' : 'medium') : verdict === 'different' ? 'high' : 'none';
  return { verdict, confidence, evidence, conflicts: conflicts.map((c) => c.why) };
}

module.exports = { identifyTmdb, uploadCredits, uploadProducer, uploadDirector };
