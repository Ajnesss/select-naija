'use strict';
// 0.22.6: is a Tubi title the same film as a catalogue title? A shared name only nominates a candidate; it never
// establishes identity, and neither does name plus running time. The verdict uses Tubi's own page data (IMDb ID,
// country, year, actors, directors, synopsis, running time) against the catalogue title (IMDb ID, year, country or
// channel, credited cast, synopsis, running time, and the text of its own uploads where given).
//   same       — positive evidence (same IMDb ID; or a credited person in common; or the synopses agree) and nothing
//                that rules it out
//   different  — evidence of another film: a different IMDb ID; a production country that is not Nigerian/Ghanaian
//                for a Nollywood channel film (unless two or more credited people are shared); credited casts with
//                no one in common
//   uncertain  — anything else (no evidence either way, or only year/running-time conflicts): not attached
const { normalize } = require('./text');

const STOP = new Set('the and for with his her their was are from that this who when after into but she he they its them him has have had will one two life love story man woman young new home family film movie must what how all out about more than then there where while being been can her him not only own our your you yet'.split(' '));
const COMMON = new Set('But As When After The A An In On Their His Her She He They This That With From Will Can What Who One Two Nigerian Lagos Nigeria Africa African God Love Life Family When While Despite Meanwhile'.split(' '));
const NOLLY = /nigeria|ghana/i;

const words = (s) => new Set(normalize(s || '').split(' ').filter((w) => w.length >= 3 && !STOP.has(w)));
const names = (s) => [...new Set((String(s || '').match(/\b[A-Z][a-z]{2,}\b/g) || []).filter((w) => !COMMON.has(w)))];
const minutes = (r) => { const m = String(r ?? '').match(/(\d+)/); return m ? Number(m[1]) : null; };
const surname = (n) => n.split(' ').slice(-1)[0];

function synopsisMatch(a, b) {
  const A = words(a);
  const B = words(b);
  if (A.size < 4 || B.size < 4) return null;
  let n = 0;
  for (const w of A) if (B.has(w)) n += 1;
  return { shared: n, ratio: n / Math.min(A.size, B.size) };
}

/**
 * @param tubi  { name, year, country, imdbId, cast, director, description, runtime }  (Tubi's own page data)
 * @param title { id, year, yearIsUpload, country, channelName, cast, director, description, runtime }
 * @param extraText text of the catalogue title's own uploads (titles and descriptions), optional
 */
function identify(tubi, title, extraText = '') {
  const evidence = [];
  const conflicts = [];
  const nolly = Boolean(title.channelName) || /^snaija-(yt|dm)-/.test(title.id || '');
  const catText = normalize([...(title.cast || []), ...(title.director || []), title.description || '', extraText].join(' '));
  const has = (n) => { const k = normalize(n); return k.split(' ').length >= 2 && ` ${catText} `.includes(` ${k} `); };
  const people = [...new Set([...(tubi.cast || []), ...(tubi.director || [])])];
  const shared = people.filter(has);

  const imdbSame = /^tt\d+$/.test(title.id || '') && tubi.imdbId ? tubi.imdbId === title.id : null;
  if (imdbSame) evidence.push(`same IMDb ID ${tubi.imdbId}`);
  if (imdbSame === false) conflicts.push({ hard: true, why: `Tubi's IMDb ID ${tubi.imdbId} is not ${title.id}` });
  if (shared.length) evidence.push(`credited on both: ${shared.join(', ')}`);
  const syn = synopsisMatch(tubi.description, `${title.description || ''} ${extraText}`);
  if (syn && syn.shared >= 4 && syn.ratio >= 0.35) evidence.push(`synopses share ${syn.shared} words (${Math.round(syn.ratio * 100)}%)`);
  const pn = names(tubi.description).filter((n) => ` ${catText} `.includes(` ${normalize(n)} `));
  if (pn.length >= 2) evidence.push(`synopsis names on both: ${pn.join(', ')}`);

  if (tubi.country) {
    const tubiNolly = NOLLY.test(tubi.country);
    const catNolly = nolly || (title.country ? /\b(NG|GH)\b|nigeria|ghana/i.test(title.country) : null);
    if (!tubiNolly && catNolly) conflicts.push({ hard: shared.length < 2, why: `Tubi lists the production country as ${tubi.country}; the catalogue film is ${nolly ? `a Nollywood channel film (${String(title.channelName || '').trim()})` : `from ${title.country}`}` });
  }
  const tc = (title.cast || []).map(normalize).filter((n) => n.split(' ').length >= 2);
  const ta = (tubi.cast || []).map(normalize);
  if (tc.length >= 2 && ta.length >= 2 && !shared.length && !tc.some((c) => ta.some((a) => a === c || (surname(a) === surname(c) && a[0] === c[0])))) {
    conflicts.push({ hard: true, why: `credited casts share no one (${(title.cast || []).slice(0, 3).join(', ')} / ${(tubi.cast || []).slice(0, 3).join(', ')})` });
  }
  if (tubi.year && title.year) {
    const diff = tubi.year - title.year;
    // A YouTube year can be the upload year: an older film uploaded later is normal, a Tubi release years after is not.
    const bad = nolly && title.yearIsUpload !== false ? diff > 1 : Math.abs(diff) > 2;
    if (bad) conflicts.push({ hard: false, why: `year ${tubi.year} on Tubi, ${title.year} in the catalogue` });
  }
  const tm = minutes(tubi.runtime);
  const cm = minutes(title.runtime);
  if (tm && cm && Math.abs(tm - cm) > 0.2 * Math.max(tm, cm)) conflicts.push({ hard: false, why: `running time ${tm} min on Tubi, ${cm} min in the catalogue` });

  let verdict;
  if (imdbSame) verdict = 'same';
  else if (conflicts.some((c) => c.hard)) verdict = 'different';
  else if (evidence.length && !conflicts.length) verdict = 'same';
  else if (shared.length >= 2) verdict = 'same';
  else verdict = 'uncertain';
  const confidence = verdict === 'same' ? (imdbSame || shared.length >= 2 || evidence.length >= 2 ? 'high' : 'medium') : verdict === 'different' ? 'high' : 'none';
  return { verdict, confidence, evidence, conflicts: conflicts.map((c) => c.why) };
}

module.exports = { identify, synopsisMatch };
