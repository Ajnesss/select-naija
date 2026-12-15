#!/usr/bin/env node
'use strict';

// Reads the approved Dailymotion channels (data/channels.json) through Dailymotion's public API and writes
// data/dailymotion.json: one catalogue title per film, with its parts in order. Runs in the nightly GitHub
// Action. A video only counts if it's public, published, long enough to be a film or part of one, and not
// geo-blocked for the UK (Dailymotion's own geoblocking field, so no UK address is needed).
// Only Dailymotion-verified channels whose rights position has been checked are listed in channels.json.

const fs = require('fs');
const path = require('path');
const { normalize, slugify, groupKey } = require('../src/text');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'data', 'dailymotion.json');
const API = 'https://api.dailymotion.com';
const FIELDS = 'id,title,duration,created_time,thumbnail_720_url,description,geoblocking,status,private,language';
const MIN_SECONDS = 20 * 60;
const MIN_EPISODE_SECONDS = 12 * 60;
const EPISODE_MARK = /\b(?:episode|ep\.?\s*\d|s\d{1,2}\s*e\d{1,3}|s\d{1,2}\s*ep|season\s*\d+\s*(?:episode|ep))/i;
const MIN_FILM_MINUTES = 30;
// Uploads confirmed as different films from the one they were grouped with (scripts/classify-alternates.js).
const DIFFERENT_UPLOADS = (() => {
  try {
    const u = JSON.parse(require('fs').readFileSync(require('path').join(__dirname, '..', 'data', 'different-uploads.json'), 'utf8')).uploads;
    return Object.assign(new Set(u.map((x) => x.videoId)), { alone: new Set(u.filter((x) => x.alone).map((x) => x.videoId)) });
  } catch { return Object.assign(new Set(), { alone: new Set() }); }
})();
const PART_MARK = /\b(?:part|pt\.?|season)\s*\d{1,2}\b/i;
const SKIP = /\b(sceneone ?tv live|our view on|masterclass|campaign|birthday (?:party|celebration)|recap|highlights?|trailer|teaser|preview|remix|behind the scenes|bts|interview|music video|official video|skit|vlog|livestream|live stream|is live|live now|podcast|reaction|prank|unboxing|q ?& ?a|meet the cast|compilation|meditation|sermon|worship service|showing (?:tonight|now|soon)|coming soon|conference|fiesta|power night|crusade|convention|camp meeting|vigil|church service|(?:morning|afternoon|evening) session|grand finale|24\/7|(?:honest )?movie review|game show|true talk game|ggdm|drama ministers?'? (?:power )?night|minnister'?s power night)\b/i;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** True when Dailymotion's geoblocking list lets UK viewers watch. */
function ukAllowed(geo) {
  if (!Array.isArray(geo) || !geo.length) return true;
  const [mode, ...countries] = geo.map((c) => String(c).toLowerCase());
  if (mode === 'allow') return countries.length === 0 || countries.includes('gb');
  if (mode === 'deny') return !countries.includes('gb');
  return false;
}

/**
 * Splits an upload title into the film's name, its part number and a year, e.g.
 * "ANGER OF IMMORTALS 4 - 2018 LATEST NIGERIAN NOLLYWOOD MOVIES || TRENDING" → Anger of Immortals, part 4, 2018.
 */
function parseTitle(raw) {
  let s = String(raw)
    .replace(/\p{Extended_Pictographic}|\uFE0F/gu, ' ')
    .replace(/@[\w.]+/g, ' ')
    .replace(/\s+\/\s+/g, ' | ') // "THE MEN'S CLUB / SEASON 2 / EPISODE 10 / A THIN LINE"
    .replace(/\s+/g, ' ')
    // Clickbait and channel labels are never part of the name.
    .replace(/\b(?:please\s+)?don'?t\s+leave\s+you\s?tube\s+without\s+watching(?:\s+this)?\b/gi, ' | ')
    .replace(/\b(?:you\s+can'?t\s+miss\s+it|must\s+watch|showing\s+(?:tonight|now|soon)?\s*on\s+this\s+channel)\b.*$/gi, ' ')
    .replace(/\btaskar\s+kan+[ey]*wood\b(?:\s+(?:episode|ep)\s*\d+)?/gi, ' ')
    .replace(/\s+_+\s+|_+/g, ' | ')
    .replace(/\s-(?=[A-Za-z])/g, ' - ')
    .replace(/\(\s*(?:the|d)\s+movie\s*\)/gi, ' | ')
    // "(BLOOD OF THE HIDDEN THRONE) - MERCY JOHNSON": a name in brackets at the start is the name.
    .replace(/^\s*\(([^()]{3,80})\)/, '$1 | ')
    .replace(/[\s.,]*\b(?:starring|staring|featuring|feat|ft)\b[\s,.:]*/i, ' | starring ')
    .replace(/(\S)-\s+(?=[A-Z])/g, '$1 - ')
    .replace(/\s[–—](?=\S)/g, ' - ')
    .replace(/-(?:watch|starring|ft)\b/gi, ' | ')
    .replace(/\s*,\s*(?:latest|new|trending|nigerian|nollywood)\b.*$/i, ' ')
    // A part, season or episode marker in braces or brackets is kept ("PRINCE DESIRE {SEASON 2}", "EYAN [EPISODE 2]",
    // "GRAVE REVENGE (Full Season 3)"); anything else in braces/brackets is dropped.
    // A season in brackets is a part of a film unless the title also names an episode.
    .replace(/[{[(]\s*(?:full\s+)?(season|part|pt\.?|chapter|episode|ep\.?)\s*(\d{1,3})\s*[}\])]/gi, (m, k, n, off, all) => (/^(season|chapter)/i.test(k) && !/\b(?:episode|ep)\b/i.test(all) ? ` part ${n} ` : ` ${k} ${n} `))
    .replace(/[{[(]\s*final\s+(?:chapter|part|season)\s*[}\])]/gi, ' final part ')
    .replace(/\{[^}]*\}?/g, ' ')
    .replace(/\[[^\]]*\]?/g, ' ')
    // Marketing in brackets ends the name: what follows is usually the cast ("Better Days (New Movie) Angel Unigwe, ...").
    .replace(/\((?:\s*(?:new|latest|trending|full|exclusive|hd|complete|nollywood|nigerian|african)\b)[^)]*\)?/gi, ' | ')
    .replace(/\(\s*(?:season|sn|part|pt)\s*(\d{1,2})\s*\)/gi, ' $1 ')
    .replace(/^\s*(?:new|latest|trending)\s*\*?\s*[-:]?\s*/i, '')
    .replace(/\s+/g, ' ')
    .trim();
  // Hausa: "Waiwaye | Zango Na 2 | Kashi Na 5" = season 2, episode 5; "Badariyya | Kashi Na 6" = part 6.
  // "Zango Na 1B | Kashi Na 3": the second half of season 1, numbered again from 1. It continues season 1
  // (buildTitles places it after the first half's last episode).
  const ha = s.match(/^(.*?)[\s|\-–:]*\bzango\s+na\s+(\d{1,2})([ab])?[\s|\-–:]*\bkashi\s+na\s+(\d{1,3})\b/i);
  if (ha && ha[1].trim().length >= 2) {
    const base = parseTitle(ha[1]);
    return { ...base, part: null, season: Number(ha[2]), episode: Number(ha[4]), ...(ha[3] && ha[3].toLowerCase() === 'b' ? { half: 'b' } : {}) };
  }
  s = s.replace(/[\s|\-–:]*\bkashi\s+na\s+(\d{1,3})\b/i, ' part $1 | ');
  s = s.replace(/\bsaison\b/gi, 'season').replace(/\b[ée]pisode\b/gi, 'episode');
  // Series episodes: "Aiyetoro Town Season 2 Episode 19", "Best Friends in the World - S02E10".
  const ep = s.match(/^(.*?)[\s\-–:|]*\b(?:season|s)\s*(\d{1,2})\s*[-:,|]?\s*(?:episode\s*(?:ep\.?)?|ep\.?|e)\s*-?\s*(\d{1,3})\b/i);
  if (ep && ep[1].trim().length >= 2) {
    const base = parseTitle(ep[1]);
    const yearMatch = String(raw).match(/\b(19[89]\d|20[0-3]\d)\b/);
    return { ...base, name: base.name, part: null, season: Number(ep[2]), episode: Number(ep[3]), year: yearMatch ? Number(yearMatch[1]) : base.year };
  }
  // Episodes without a season ("Obidike Episode 12", "Sibe Episode One", "Jenifa's Diary 16 Episode") are season 1.
  const WORDS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
  const ep1 = s.match(/^(.*?)[\s\-–:|(]*\b(?:final\s+episode\s*\(\s*)?(?:episode|ep\.?)\s*[-(]?\s*(\d{1,3}|one|two|three|four|five|six|seven|eight|nine|ten)\b/i)
    || s.match(/^(.*?)\s+(\d{1,3})\s*(?:st|nd|rd|th)?\s+episode\b/i);
  if (ep1 && ep1[1].replace(/[^a-z]/gi, '').length >= 2 && !/\bfunny\b/i.test(s)) {
    const base = parseTitle(ep1[1]);
    const n = WORDS[String(ep1[2]).toLowerCase()] || Number(ep1[2]);
    const yearMatch = String(raw).match(/\b(19[89]\d|20[0-3]\d)\b/);
    return { ...base, part: null, season: 1, episode: n, year: yearMatch ? Number(yearMatch[1]) : base.year };
  }
  // In Nollywood uploads "Season 3" on its own is the third part of a film, not a TV season.
  s = s.replace(/\b(?:season|sn)\s*(\d{1,2})\b/i, ' $1').replace(/\s+/g, ' ').trim();
  const yearMatch = s.match(/\b(19[89]\d|20[0-3]\d)\b/);
  const year = yearMatch ? Number(yearMatch[1]) : null;
  const starring = s.match(/\bstarring\s+([^|#]+?)\.?\s*(?:[|#].*)?$/i);
  const cast = starring
    ? starring[1].split(/\s*(?:,|&|\band\b)\s*/i).map((x) => x.trim()).filter((x) => x.length > 2 && x.length < 40)
    : [];
  // Trailing cast after the name: "Take My Heart 2 | Luchy Donalds & Onny Micheal" or "Name - Actor, Actor".
  const segments = s.split(/\s*(?:\|\||\||#)\s*/);
  const tail = segments.slice(1).join(' ');
  s = segments[0];
  // A part number in a later "|" segment belongs to the name before it ("Badariyya | Kashi Na 6" → part 6).
  const PART_RE = /\b(?:part|pt\.?)\s*(\d{1,2})\b/i;
  const laterPart = !PART_RE.test(s) && segments.slice(1).map((x) => x.match(/^\s*(?:part|pt\.?)\s*(\d{1,2})\s*$/i)).find(Boolean);
  if (laterPart) s = `${s} part ${laterPart[1]}`;
  const dash = s.split(/\s+[-–—]\s+/);
  // "EZE - NWANYI IN TROUBLE PT 5": when the part number comes after the dash, the dash is inside the name.
  // A cast list after the dash ("AFTER 25 - (Almost 25 Part2) Uche Jombo/ Omeche Oko") is not part of the name.
  if (dash.length > 1 && dash[0].trim().length >= 3) {
    const pm = !PART_RE.test(dash[0]) && dash[1].match(PART_RE);
    // A part marker right after the dash belongs to the name even when the cast follows it:
    // "JANE'S ORDEAL - Part1 UCHECHI TREASURE OKONKWO, IFEOMA NEBE" is part 1 of "Jane's Ordeal".
    const lead = !PART_RE.test(dash[0]) && dash[1].match(/^\s*(?:part|pt\.?)\s*(\d{1,2})\b/i);
    s = pm && !/[/,&(]/.test(dash[1]) ? `${dash[0]} - ${dash[1]}` : lead ? `${dash[0]} part ${lead[1]}` : dash[0];
  }
  s = s.replace(/[\s\-–—:.,]+$/, '');
  const castFromTail = /[,&]/.test(tail) && !starring
    ? tail.replace(/\b(19|20)\d\d\b/g, '').split(/\s*(?:,|&|\band\b)\s*/i).map((x) => x.trim()).filter((x) => /^[A-Z][a-z]+(?: [A-Z][a-z]+){1,2}$/.test(x))
    : [];
  // Drop marketing tails: " - Latest Yoruba Movie 2018 Starring ...", "(Yoruba Movie)", "Nigerian Nollywood Movie".
  s = s.replace(/\s*[-–—:]\s*(?:\d{4}\s+)?(?:latest|new|blockbuster|nigerian|nollywood|yoruba|igbo|hausa|african|full|classic|trending|exclusive)\b.*$/i, '');
  s = s.replace(/\(\s*(?:yoruba|igbo|hausa|nollywood|nigerian)[^)]*\)/gi, '');
  s = s.replace(/\b(?:latest\s+)?(?:nigerian|nollywood|african|yoruba|igbo|hausa)\s+(?:nollywood\s+)?(?:movies?|films?)\b.*$/i, '');
  s = s.replace(/\bfull\s+(?:movie|film)\b.*$/i, '').replace(/\b(?:full\s+)?(?:movie|film)\b\s*$/i, '').trim();
  // Brackets holding only people's names ("Deceitful Union (Fredrick Leonard Shaznay Okawa)") are cast, not title.
  s = s.replace(/\s*\(([^()]*)\)?/g, (m, inner) => (/\b(the|of|a|an|my|in|on|and|to|saga|returns?|part|pt|season|\d)\b/i.test(inner) || inner.trim().split(/\s+/).length < 2 ? m : ' ')).trim();
  let part = null;
  // "Amare Part 2 Extra Words": a part number in the middle ends the name.
  const mid = s.match(/^(.*?)\s*[-–(]?\s*\b(?:part|pt\.?)\s*(\d{1,2})\b(?!\s*$)/i);
  if (mid && mid[1].trim().length >= 2) {
    s = mid[1].trim();
    part = Number(mid[2]);
  }
  const p = part == null && s.match(/^(.*?)(?:\s*[-–(]?\s*(?:part|pt\.?|episode|ep\.?)\s*|\s+)(\d{1,2})(?:\s*[-–]\s*\d{1,2})?\s*\)?\s*$/i);
  if (p && p[1].trim().length >= 2) {
    s = p[1].trim();
    part = Number(p[2]);
  }
  s = s.replace(/[\s\-–:.,]+$/, '').replace(/^[\s\-–—:.,()|]+/, '').trim();
  // What is left is a list of actors, not a name ("Kanayo O. Kanayo, Zubby Michael"): no usable title.
  {
    // "Breakfast Ruth Kadiri, Eddie Watson, Scarlet Gomez": the name, the first actor, then more actors.
    const [head, ...rest] = s.split(',');
    // "Risking for Love 4 Uju Okoli, Anthony Woods": name and part number, then the cast.
    const numbered = rest.length >= 1 && head.match(/^(.*?\s\d{1,2})\s+[A-Z][a-z]+ [A-Z][a-z]+$/i);
    if (numbered) {
      s = numbered[1];
      const n = part == null && s.match(/^(.*?)\s+(\d{1,2})$/);
      if (n && n[1].trim().length >= 2) {
        s = n[1].trim();
        part = Number(n[2]);
      }
    }
    else if (rest.length >= 2 && rest.every((x) => x.trim() && x.trim().split(/\s+/).length <= 4 && !/\d/.test(x))) {
      const glued = head.match(/^(.*\S)\s*-\s*([A-Z][a-z]+ [A-Z][a-z]+)$/i);
      const words = head.trim().split(/\s+/);
      s = glued ? glued[1] : words.length >= 3 ? words.slice(0, -2).join(' ') : '';
    }
  }
  s = s.replace(/\s+final\s+part\b.*$/i, '').trim() || s;
  // An unclosed bracket ends the name: "IVBI-ERHA-EVBA (TWO BROTHERS [PART 1]" is "Ivbi-Erha-Evba".
  s = s.replace(/\s*\([^)]*$/, '').trim() || s;
  const name = s
    .toLowerCase()
    // A word opening a quote is capitalised too: "Superstory 'Money Palava'" (not 'money Palava').
    .replace(/(^['"‘“]?|[\s(\-]['"‘“]?)([a-zà-ÿ])/g, (m, pre, c) => pre + c.toUpperCase())
    .replace(/\b(Of|The|And|In|On|A|An|To|For)\b/g, (w, _x, i, str) => (i === 0 || /['"‘“]/.test(str[i - 1]) ? w : w.toLowerCase()));
  // "WIFE MARKET 2 -(PART 2)", "GIRLS THREE - (season 3)": the number already in the name is the sequel number, not a part.
  const WORDN = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
  const tailN = name.match(/\s(\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten)$/i);
  // (Not "Complete Sisi Season 2 Part 2": there the 2 in the name came from "Season 2".)
  if (part != null && tailN && (WORDN[tailN[1].toLowerCase()] || Number(tailN[1])) === part
    && (WORDN[tailN[1].toLowerCase()] || !new RegExp(`\\b(?:season|sn)\\s*${part}\\b`, 'i').test(String(raw)))) part = null;
  return { name, part, year, cast: tidyCast(cast.length ? cast : castFromTail) };
}


const MARKETING = /\b(latest|new|movie|movies|film|films|nollywood|nigerian|african|yoruba|igbo|hausa|trending|full|romance|drama|comedy|exclusive|official|channel|tv|blockbuster)\b/i;
/** Actor names as people write them: "BIMBO ADEMOYE" → "Bimbo Ademoye"; marketing words and years are dropped. */
function tidyCast(list) {
  return [...new Set((list || [])
    .map((x) => String(x).replace(/[.#]+$/g, '').trim())
    .filter((x) => x.length > 2 && x.length < 40 && !/\d/.test(x) && !MARKETING.test(x))
    .map((x) => x.toLowerCase().replace(/(^|[\s'-])([a-zà-ÿ])/g, (m, pre, c) => pre + c.toUpperCase())))];
}

const BOILERPLATE = /welcome to|your home for|home of|subscribe|click|link|https?:|www\.|#|©|copyright|all rights|cast\s*:|crew|production house|executive producer|producer\s*:|directed by|director\s*:|written by|screenplay|starring|follow us|instagram|facebook|tiktok|twitter|whatsapp|telegram|join this channel|perks|notification|bell icon|don'?t forget|like,? share|comment below|business|enquir|email|contact|watch more|playlist|channel|^\s*[-–=*_]+\s*$/i;
/** The story part of an upload description: credits, links and calls to subscribe removed. */
function cleanDescription(text) {
  const lines = String(text || '').split(/\n|(?<=[.!?])\s+(?=[A-Z])/).map((l) => l.trim()).filter(Boolean);
  const story = lines.filter((l) => !BOILERPLATE.test(l) && /[a-z]{3}/.test(l) && l.split(' ').length >= 4);
  const out = story.join(' ').replace(/^\s*in this (?:african |nigerian |nollywood )*(?:movie|film)\s*[.…:,-]*\s*/i, '').replace(/\s+/g, ' ').trim();
  return out.length >= 40 ? out.slice(0, 500) : undefined;
}

const GENRE_WORDS = [
  ['Romance', /\b(love|lover|romance|romantic|heart|marriage|marry|married|wedding|bride|groom|husband|wife|crush|valentine)\b/i],
  ['Comedy', /\b(comedy|funny|laugh|hilarious|wahala|gbas gbos)\b/i],
  ['Thriller', /\b(kidnap|kidnapped|murder|killer|crime|criminal|police|detective|thriller|revenge|vengeance|cult|assassin|heist|ritual)\b/i],
  ['Epic', /\b(kingdom|king|queen|prince|princess|throne|palace|village|epic|warrior|chief|igwe|oba|emir)\b/i],
  ['Supernatural', /\b(fantasy|magic|magical|powers|juju|witch|witchcraft|spirit|spirits|ghost|oracle|gods|goddess|deity|native doctor|herbalist|curse|cursed|mermaid|marine|charm)\b/i],
  ['Family', /\b(family|mother|father|mum|mom|dad|son|daughter|sister|brother|siblings|twins|in-law|stepmother|orphan)\b/i],
  ['Christmas', /\b(christmas|xmas)\b/i],
];
/** Rough genres from the name and story; every film gets at least Drama. */
function genresFor(text) {
  const g = GENRE_WORDS.filter(([, re]) => re.test(text)).map(([name]) => name);
  return g.length ? g.slice(0, 3) : ['Drama'];
}

/** Same video length (another copy of the same upload): within 5% or 4 minutes. */
function sameLength(a, b) {
  return Math.abs(a - b) <= Math.max(240, 0.05 * Math.max(a, b));
}

// Language from the upload titles: "Yoruba Movie", "Latest Hausa Film", "Igbo Nollywood"… A bare word is weaker evidence
// (in Yoruba "igbo" means forest: "Asiri Igbo" is a Yoruba film), so it counts only when no phrase says otherwise.
const LANG_CODE = { yoruba: 'yo', igbo: 'ig', hausa: 'ha', benin: 'bin', edo: 'bin' };
/** Does the upload title itself name the language ("Yoruba Movie", "latest Hausa")? */
// Languages an upload title states ("Yoruba Movie", "in Hausa"). "Igbo movie" is a marketing label for
// English-language films from the South-East (their uploads declare English audio): Igbo counts only when stated
// explicitly — "Igbo language", "in Igbo", "Igbo version", or an Igbo film "subtitled in English".
function statedLanguages(title) {
  const t = normalize(title);
  const igboSaid = /\bigbo language\b|\bin igbo\b|\bigbo version\b/.test(t) || (/\bigbo\b/.test(t) && /\bsubtitl/.test(t));
  return Object.keys(LANG_CODE).filter((l) => (l === 'igbo' ? igboSaid
    : new RegExp(`\\b${l} (?:movie|movies|film|films|nollywood|drama|series|comedy|epic|language|version)|\\bin ${l}\\b|\\blatest ${l}\\b|\\bnew ${l}\\b`).test(t)));
}

// A film whose language is documented outside its upload (Wikipedia, press, awards) but not in its title or
// description: channels.json "titleLanguages": [[title pattern, language code, source]]. Only for named films with a
// cited source; never a channel-wide default.
function sourcedLanguage(vids, channel) {
  for (const [pat, code] of channel.titleLanguages || []) if (vids.some((v) => new RegExp(pat, 'i').test(v.title || ''))) return code;
  return null;
}

function languageStated(title) {
  return statedLanguages(title).length > 0;
}

function languagesFor(title, channel) {
  const t = normalize(title);
  const phrase = statedLanguages(title);
  if (phrase.length) return phrase.map((l) => LANG_CODE[l]);
  // Bare words only for Yoruba and Hausa; "Benin"/"Edo" alone are usually places ("Benin City"), and a bare "Igbo" is
  // a subject, not a language ("Idi Igbo", "Ozo N'Igbo", "a boy speaking Igbo").
  const bare = ['yoruba', 'hausa'].filter((l) => new RegExp(`\\b${l}\\b`).test(t) && !new RegExp(`(?:\\bn ?'? ?|\\bspeak(?:s|ing)? )${l}\\b`).test(t));
  const channelLang = (channel.languages || []).some((l) => ['yo', 'ig', 'ha', 'bin'].includes(l));
  return bare.length === 1 && !channelLang ? [LANG_CODE[bare[0]]] : channel.languages;
}

// Dailymotion lists at most 1,000 videos per query, so walk back in time: newest first, then repeat the
// listing for everything uploaded before the oldest video seen so far.
async function channelVideos(channel, fetchImpl) {
  const out = new Map();
  let before = null;
  for (let round = 0; round < 50; round++) {
    let oldest = null;
    let added = 0;
    for (let page = 1; page <= 10; page++) {
      const window = before ? `&created_before=${before}` : '';
      const res = await fetchImpl(
        `${API}/user/${encodeURIComponent(channel.user)}/videos?fields=${FIELDS}&limit=100&page=${page}&sort=recent${window}`,
        { signal: AbortSignal.timeout(30000) },
      );
      if (!res.ok) throw new Error(`Dailymotion ${res.status} for ${channel.user} page ${page}`);
      const body = await res.json();
      for (const v of body.list || []) {
        if (!out.has(v.id)) added++;
        out.set(v.id, v);
        if (oldest == null || v.created_time < oldest) oldest = v.created_time;
      }
      if (!body.has_more) break;
      await sleep(300);
    }
    if (!added || oldest == null || oldest === before) break;
    before = oldest;
  }
  return [...out.values()];
}

/** Groups a channel's videos into films. Pure, so it can be tested without the network. */
/** "Mela 3&4 Original" → "Mela part 2 | Original" (Kannywood DVD-volume numbering). */
function kannywoodVolumes(title) {
  return String(title || '').replace(/(?<=\D|^)(\d{1,2})\s*&\s*(\d{1,2})\b/, (m, a, b) => (Number(b) === Number(a) + 1 && Number(a) % 2 === 1 ? ` part ${Math.ceil(Number(b) / 2)} | ` : m));
}

// Channels that reuse a short name for different films and tell them apart by the rest of the title
// (channels.json "subtitleIdentity", e.g. Nigerian Movies Plus: "NNEOMA| The Poor ORPHAN Came With…",
// "NNEOMA| I Killed My Boyfriend To Marry…" are two films; "NNEOMA 2| …" is part 2 of one of them).
const SUB_ABBR = [[/\bwit\b/g, 'with'], [/\bd\b/g, 'the'], [/\bfrm\b/g, 'from'], [/\bu\b/g, 'you'], [/\b2(?=[a-z])/g, 'to '], [/(?<=\s)2(?=\s)/g, 'to'], [/(?<=\s)4(?=\s)/g, 'for']];
function subtitleTitle(raw) {
  const text = String(raw).replace(/\p{Extended_Pictographic}|\uFE0F/gu, ' ').replace(/\s+/g, ' ').trim();
  const bar = text.indexOf('|');
  let short = bar >= 0 ? text.slice(0, bar).trim() : '';
  let sub = (bar >= 0 ? text.slice(bar + 1) : text).replace(/\s*[-–]+\s*(?:afri\w*|african\s+mo\w*)(?:\s+mo\w*)?\s*$/i, '').replace(/\s*[-–]\s*$/, '').trim();
  let part = null;
  // "NNEOMA 2| …" or "NKECHI | 2| …": part 2 of a film by that name.
  const m = short.match(/^(.*?\S)\s+(\d{1,2})$/);
  if (m && Number(m[2]) <= 9) { short = m[1]; part = Number(m[2]); }
  const lead = sub.match(/^(\d{1,2})\s*\|\s*(.*)$/);
  if (lead && Number(lead[1]) <= 9) { part = Number(lead[1]); sub = lead[2]; }
  if (!short) { const pm = sub.match(/^(.*?)\s+(?:part|pt)\s*(\d{1,2})\s*$/i); if (pm) { sub = pm[1]; part = Number(pm[2]); } }
  const norm = (x) => SUB_ABBR.reduce((acc, [re, rep]) => acc.replace(re, rep), normalize(x)).replace(/\s+/g, ' ').trim();
  const cap = (x) => x.toLowerCase().replace(/(^|[\s(\-])([a-zà-ÿ])/g, (q, pre, c) => pre + c.toUpperCase()).replace(/\b(Of|The|And|In|On|A|An|To|For|With|From|By|At|But)\b/g, (w, _x, i) => (i === 0 ? w : w.toLowerCase())).replace(/\s+([!?.,])/g, '$1');
  const nice = cap(sub.replace(/\bWit\b/gi, 'With').replace(/\bD\b/g, 'The').replace(/\bFrm\b/gi, 'From').replace(/(?<=\s)2(?=\s+[a-z])/gi, 'to').replace(/(?<=\s)4(?=\s+[a-z])/gi, 'for').replace(/\b2(?=[a-z]{3,})/gi, 'to '));
  // "A Plea For Help| - African Movies": no subtitle, the short name is the whole title.
  if (!nice && short) return { short: cap(short), subtitle: '', part, key: `${norm(short)}|`, name: cap(short) };
  return { short: short ? cap(short) : '', subtitle: nice, part, key: `${norm(short)}|${norm(sub)}`, name: short ? `${cap(short)}: ${nice}` : nice };
}

/**
 * Subtitle-identity channels: "NNEOMA 2| Everyone Rejected Me…" (a new subtitle) is part 2 of the "NNEOMA| …" film
 * uploaded closest in time (within 14 days, the same day as a rule). Without one it stays alone (incomplete).
 * Uploads with the same name but a different running time are not dropped: each becomes its own entry until frame
 * evidence says otherwise (data/same-film.json).
 */
function linkSubtitleParts(groups) {
  const DAY = 86400;
  const firsts = [...groups.entries()].filter(([, g]) => g.videos.some((v) => v.part == null || v.part === 1));
  for (const [key, g] of [...groups.entries()]) {
    const later = g.videos.filter((v) => v.part >= 2);
    if (!later.length || g.videos.some((v) => v.part == null || v.part === 1)) continue;
    for (const v of later) {
      const cands = firsts.filter(([k, h]) => k !== key && h.parsed.short && h.parsed.short === v.short && !h.videos.some((x) => x.part === v.part))
        .map(([k, h]) => ({ k, h, gap: Math.min(...h.videos.filter((x) => x.part == null || x.part === 1).map((x) => Math.abs((x.created_time || 0) - (v.created_time || 0)))) }))
        .filter((c) => c.gap <= 14 * DAY).sort((a, b) => a.gap - b.gap);
      if (!cands.length) { v.sequel = v.part; continue; }
      cands[0].h.videos.push(v);
      g.videos = g.videos.filter((x) => x !== v);
    }
    if (!g.videos.length) { groups.delete(key); continue; }
    // No part 1 anywhere near: the number is a sequel number ("VIPERS 2| …" with no "VIPERS| …"): a complete film.
    if (g.videos.every((x) => x.sequel)) {
      const n = g.videos[0].sequel;
      for (const x of g.videos) x.part = null;
      if (g.parsed.short && !/\s\d+:/.test(g.parsed.name)) g.parsed = { ...g.parsed, name: g.parsed.name.replace(`${g.parsed.short}:`, `${g.parsed.short} ${n}:`) };
    }
  }
  for (const [key, g] of [...groups.entries()]) {
    if (!key.startsWith('nmp|')) continue;
    for (const v of g.videos) if (v.part == null && g.videos.some((x) => x.part >= 2)) v.part = 1;
    // Uploads of the same part with clearly different running times: separate entries (stable ID suffix).
    const byPart = new Map();
    for (const v of g.videos) { const p = v.part ?? 1; if (!byPart.has(p)) byPart.set(p, []); byPart.get(p).push(v); }
    if ([...byPart.keys()].length > 1) continue; // a multi-part film: parts stay together
    const list = byPart.get(1) || [];
    const clusters = [];
    for (const v of list.sort((a, b) => b.duration - a.duration)) { const c = clusters.find((cl) => sameLength(cl[0].duration, v.duration)); if (c) c.push(v); else clusters.push([v]); }
    if (clusters.length < 2) continue;
    g.videos = clusters[0];
    clusters.slice(1).forEach((videos, i) => groups.set(`${key}#${i + 1}`, { parsed: { ...g.parsed }, series: false, videos, idSuffix: String(videos[0].id).replace(/[^A-Za-z0-9]/g, '').slice(0, 6).toLowerCase() }));
  }
}

/** The channel "shows" rule (if any) an upload belongs to. Uploads numbered as episodes keep the normal series parsing. */
function showFor(channel, title) {
  if (!channel.shows) return null;
  let raw = title;
  for (const [pat, rep] of channel.replace || []) raw = raw.replace(new RegExp(pat, 'gi'), rep);
  if (EPISODE_MARK.test(raw)) return null;
  const rule = channel.shows.find((r) => new RegExp(r.match, 'i').test(raw));
  return rule ? { rule, raw } : null;
}

const smallWords = (w, i) => (i === 0 ? w : w.toLowerCase());
/** Story name and part of a show upload: "Akpan and Oduma Season 12 'Rent Saga' | Latest…" → { name: "Rent Saga", part: null }. */
function showStory(raw, rule) {
  let s = raw.replace(new RegExp(rule.match, 'i'), '');
  s = s.split('|')[0].replace(/\s*[-–]\s*remastered\b.*$/i, '');
  s = s.replace(/^\s*(?:season\s*\d+|s\d+)\b/i, '').replace(/^[\s:–-]+/, '');
  let part = null;
  s = s.replace(/[\s'"’”.]+$/, '');
  const pm = s.match(/\s*(?:\(\s*)?(?:pt\.?|part)\s*(\d+)\s*\)?\s*['"’]*\s*$/i) || s.match(/['"’]+\s*(\d{1,2})\s*$/) || s.match(/\s*\((\d{1,2})\)\s*$/)
    || (/[a-z]{3}/i.test(s.replace(/\s\d{1,2}\s*$/, '')) ? s.match(/\s(\d{1,2})\s*$/) : null);
  if (pm) { part = Number(pm[1]); s = s.slice(0, pm.index) + (pm[0].match(/['"’]/) && !/^\s*(?:pt|part|\()/i.test(pm[0]) ? "'" : ''); }
  s = s.replace(/\s*(?:pt\.?|part)\s*\d+\s*['"’]*\s*$/i, '');
  s = s.replace(/^[\s'"‘’“”]+|[\s'"‘’“”.]+$/g, '').replace(/\s{2,}/g, ' ').trim();
  if (s.length < 2) return null;
  const name = s.toLowerCase().replace(/(^|[\s(\-/])([a-zà-ÿ0-9])/g, (m, pre, c) => pre + c.toUpperCase())
    .split(' ').map((w, i) => (/^(Of|The|And|In|On|A|An|To|For|With|From|By|At|Vs)$/.test(w) ? smallWords(w, i) : w)).join(' ');
  return { name, part };
}

/** Number the episodes of each "shows" group: by season (upload year, or 1), stories in upload order, parts in order.
 *  Two uploads of the same story part share an episode number (the longer one plays; one of the same length is a backup).
 *  Stories that already form their own numbered series on the channel ("… 'Mischief Maker' Episode 2") are left out. */
function numberShowEpisodes(groups) {
  for (const g of groups.values()) {
    if (!g.show) continue;
    const prefix = groupKey(g.show.name).replace(/ /g, '');
    const own = g.videos.filter((v) => v.show);
    const others = g.videos.filter((v) => !v.show);
    const kept = own.filter((v) => !groups.has(`S|${prefix}${v.storyKey}`));
    // An upload of a story that has its own numbered series is left out of the show, but it fills that series' gap
    // when it obviously belongs there: "… 'Radio Africa'" (no number) is episode 1 when the series has no episode 1;
    // "… Classic: Miss Pepeye Y2K 7." is episode 7 when the series has no episode 7. Never over an existing episode.
    for (const v of own.filter((x) => !kept.includes(x)).sort((a, b) => b.duration - a.duration)) {
      const series = groups.get(`S|${prefix}${v.storyKey}`);
      const n = v.storyPart || 1;
      if (series.videos.some((x) => (x.season || 1) === 1 && x.episode === n)) continue;
      series.videos.push({ ...v, show: false, season: 1, episode: n, part: null });
    }
    const year = (v) => new Date((v.created_time || 0) * 1000).getUTCFullYear();
    const seasonOf = (v) => (g.show.seasons === 'year' ? year(v) : 1);
    // A story belongs to the season of its first upload (a later "Remastered" re-upload stays with it).
    const allStories = new Map();
    for (const v of kept) { if (!allStories.has(v.storyKey)) allStories.set(v.storyKey, []); allStories.get(v.storyKey).push(v); }
    const first = (list) => list.reduce((a, b) => ((a.created_time || 0) <= (b.created_time || 0) ? a : b));
    const bySeason = new Map();
    for (const list of allStories.values()) { const s = seasonOf(first(list)); if (!bySeason.has(s)) bySeason.set(s, []); bySeason.get(s).push(list); }
    for (const [season, storyLists] of bySeason) {
      const order = storyLists.sort((a, b) => Math.min(...a.map((v) => v.created_time || 0)) - Math.min(...b.map((v) => v.created_time || 0)));
      let n = Math.max(0, ...others.filter((v) => v.season === season).map((v) => v.episode || 0));
      for (const story of order) {
        const parts = [...new Set(story.map((v) => v.storyPart || 0))].sort((a, b) => a - b);
        for (const p of parts) {
          n += 1;
          const many = parts.length > 1 || p > 0;
          for (const v of story.filter((x) => (x.storyPart || 0) === p)) Object.assign(v, { season, episode: n, epTitle: many && p ? `${v.story} (Part ${p})` : v.story });
        }
      }
    }
    g.videos = [...others, ...kept];
  }
}

/** "Superstory Classics 'Omajuwa' Season Finale" (no number) is the last episode of that show's numbered series:
 *  an unnumbered finale upload is placed after the series' highest episode, when the series exists. */
function placeUnnumberedFinales(groups) {
  for (const [key, g] of [...groups.entries()]) {
    if (g.series || key.startsWith('S|')) continue;
    const show = groups.get(`S|${key}`);
    if (!show) continue;
    const finales = g.videos.filter((v) => v.part == null && /\b(?:season\s+finale|episode\s+finale|final\s+episode|finale)\b/i.test(v.title || ''));
    if (!finales.length) continue;
    const season = Math.max(...show.videos.map((v) => v.season || 1));
    const top = Math.max(0, ...show.videos.filter((v) => (v.season || 1) === season).map((v) => v.episode || 0));
    for (const v of finales) show.videos.push({ ...v, season, episode: top + 1, part: null });
    g.videos = g.videos.filter((v) => !finales.includes(v));
    if (!g.videos.length) groups.delete(key);
  }
}

/** A story of a "shows" sitcom uploaded with episode numbers but too few to count as a series of its own
 *  ("Papa Ajasco and Company Classics 'Fuel Matter' Episode 1/2"): its episodes join the show as story parts, together
 *  with any unnumbered upload of the same story (part 1), instead of being dropped. */
function absorbSmallStorySeries(groups, channel) {
  if (!channel.shows || !channel.minEpisodes) return;
  for (const g of groups.values()) {
    if (!g.show) continue;
    const prefix = groupKey(g.show.name).replace(/ /g, '');
    for (const [key, sg] of [...groups.entries()]) {
      if (!key.startsWith(`S|${prefix}`) || sg === g || sg.show) continue;
      const eps = new Set(sg.videos.map((v) => `${v.season}:${v.episode}`));
      if (eps.size >= channel.minEpisodes) continue;
      const story = sg.parsed.name.replace(new RegExp(`^${g.show.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*`, 'i'), '').replace(/^['"‘“\s]+|['"’”\s]+$/g, '');
      if (story.length < 2) continue;
      const storyKey = groupKey(story).replace(/ /g, '');
      for (const v of sg.videos) g.videos.push({ ...v, show: true, story, storyKey, storyPart: v.episode, season: undefined, episode: undefined });
      for (const v of g.videos) if (v.show && v.storyKey === storyKey && v.storyPart == null) v.storyPart = 1;
      groups.delete(key);
    }
  }
}

function buildTitles(channel, videos, { idPrefix = 'snaija-dm', different = DIFFERENT_UPLOADS, keepPrimary = null } = {}) {
  const groups = new Map();
  for (const v of videos) {
    if (v.private || (v.status && v.status !== 'published')) continue;
    // Sitcom/drama episodes run 12–20 minutes (Papa Ajasco, House Helps); films and anything unmarked need 20.
    // (also after the channel's spelling rules, which can spell out an episode: "Dadin Kowa EPSD 10 Prt 1" → "… Episode 10 Part 1").
    let respelled = v.title || '';
    for (const [pat, rep] of channel.replace || []) respelled = respelled.replace(new RegExp(pat, 'gi'), rep);
    const looksEpisode = EPISODE_MARK.test(v.title || '') || EPISODE_MARK.test(respelled);
    // Sitcoms whose weekly episodes are named by story, not numbered (channels.json "shows"): "Akpan and Oduma 'Fake NGO'",
    // "Papa Ajasco and Company Classics 'Two Bad Apples' 2". These are episodes of one show, so the global film rules
    // (20-minute floor, the word "skit") do not apply; the channel's own skip list still does.
    const show = showFor(channel, v.title || '');
    if (show) {
      if ((v.duration || 0) < MIN_EPISODE_SECONDS || (channel.skip && new RegExp(channel.skip, 'i').test(v.title || '')) || !ukAllowed(v.geoblocking)) continue;
      const story = showStory(show.raw, show.rule);
      if (!story) continue;
      const k = `S|${groupKey(show.rule.name).replace(/ /g, '')}`;
      if (!groups.has(k)) groups.set(k, { parsed: { name: show.rule.name, part: null, year: null, cast: [] }, series: true, videos: [] });
      const g = groups.get(k);
      g.show = show.rule;
      g.videos.push({ ...v, show: true, story: story.name, storyKey: groupKey(story.name).replace(/ /g, ''), storyPart: story.part });
      continue;
    }
    // A numbered part of a multi-part film can run 12–20 minutes ("The Engagement Season 2", 19 min). It is kept only
    // when the same film has at least one full-length upload (checked after grouping), so lone short clips stay out.
    const shortPart = !looksEpisode && !channel.episodic && !channel.seriesOnly && !(channel.languages || []).includes('ha') && (v.duration || 0) >= MIN_EPISODE_SECONDS && (v.duration || 0) < MIN_SECONDS && PART_MARK.test(v.title || '');
    // The global skip list is checked on the title after the channel's own spelling rules ("replace"), so a channel
    // rule can turn "Superstory 'Donaldo' Ep 34 - The Grand Finale" into a plain episode.
    let fixed = v.title || '';
    for (const [pat, rep] of channel.replace || []) fixed = fixed.replace(new RegExp(pat, 'gi'), rep);
    // A numbered piece of an episode ("Episode 17 Part 3") may be shorter: the last piece of a 30-minute episode.
    const episodePiece = /\b(?:episode|epsd?|eps|ep)\.?\s*\d+\s*(?:[-–|,:]\s*)?(?:pt|prt|part)\.?\s*\d/i.test(respelled);
    // Channel rule minEpisodeMinutes: a web series with short episodes (Sisi, 6-12 minutes) keeps its numbered episodes.
    const episodeFloor = channel.minEpisodeMinutes ? channel.minEpisodeMinutes * 60 : MIN_EPISODE_SECONDS;
    if (((v.duration || 0) < (looksEpisode ? (episodePiece ? Math.min(8 * 60, episodeFloor) : episodeFloor) : MIN_SECONDS) && !shortPart) || SKIP.test(fixed)) continue;
    // Per-channel rules for channels that mix films with event livestreams (channels.json: skip, maxMinutes).
    if (channel.skip && new RegExp(channel.skip, 'i').test(v.title || '')) continue;
    if (channel.maxMinutes && (v.duration || 0) > channel.maxMinutes * 60) continue;
    if (!ukAllowed(v.geoblocking)) continue;
    // Kannywood channels number the halves of a film as DVD volumes: "Mela 1&2", "Mela 3&4" = part 1, part 2.
    // (Elsewhere "Deep Lust 11&12" style uploads are kept as they were.)
    let raw = v.title || '';
    // Channel spelling fixes (channels.json "replace": [[pattern, replacement]]), e.g. "Jenifa's Dairy" → "Jenifa's Diary".
    for (const [pat, rep] of channel.replace || []) raw = raw.replace(new RegExp(pat, 'gi'), rep);
    if (channel.volumes || (channel.languages || []).includes('ha')) raw = kannywoodVolumes(raw);
    // Channel rules: "Sa Adai 1"/"Sa Adai 2" are the halves of one film (numberedParts); "Ukinebo" + "Ukinebo Final"
    // are part 1 and part 2 (finalIsPart).
    if (channel.numberedParts && !EPISODE_MARK.test(raw) && !/\bpart\s*\d/i.test(raw)) raw = raw.replace(/^([^|\-–(]+?)\s+([1-9])\b(?!\s*(?:&|st\b|nd\b|rd\b|th\b|\d))/i, '$1 part $2 | ');
    if (channel.finalIsPart) raw = raw.replace(/^([^|(]+?)\s+final\b(?!\s*(?:episode|ep\b))/i, '$1 part 2 | ');
    if (channel.subtitleIdentity) {
      const st = subtitleTitle(raw);
      if (st.name.length < 3) continue;
      const k = `nmp|${st.key}`;
      if (!groups.has(k)) groups.set(k, { parsed: { name: st.name, short: st.short, part: null, year: null, cast: [] }, series: false, videos: [] });
      groups.get(k).videos.push({ ...v, part: st.part, short: st.short, subKey: st.key });
      continue;
    }
    const parsed = parseTitle(raw);
    if (!parsed.name || parsed.name.length < 2) continue;
    // A behind-the-scenes upload ("ONLY SON (BEHIND THE SCENE 2)") is never a part of the film: kept apart, as before.
    if (/\bbehind\s+the\s+scenes?\b/i.test(raw)) Object.assign(parsed, { name: `${parsed.name.replace(/\s*\(?behind the scenes?.*$/i, '')} (Behind the Scenes)`, part: null, season: undefined, episode: undefined });
    // TV drama channels (AREWA24) number episodes as parts.
    if (channel.episodic && parsed.part != null && parsed.episode == null) Object.assign(parsed, { season: 1, episode: parsed.part, part: null });
    // Web-series channels (channels.json "episodeTitles"): "Visa on Arrival S4: Feminist (EP4)" is episode 4 of season 4
    // of "Visa on Arrival", titled "Feminist" (not a show called "Visa on Arrival S4: Feminist").
    if (channel.episodeTitles && !/:/.test(parsed.name) && parsed.episode != null && /\s+s\d{1,2}$/i.test(parsed.name)) {
      parsed.season = Number(parsed.name.match(/\s+s(\d{1,2})$/i)[1]);
      parsed.name = parsed.name.replace(/\s+s\d{1,2}$/i, '');
      const after = raw.match(/\)\s*:\s*([^|]+)/);
      if (after) parsed.epTitle = after[1].trim().replace(/\b\w/g, (c) => c.toUpperCase()).replace(/\B\w+/g, (w) => w.toLowerCase());
    }
    if (channel.episodeTitles && /:/.test(parsed.name) && (parsed.episode != null || /\b(?:episode|ep)\s*\d/i.test(raw))) {
      const [head, ...rest] = parsed.name.split(':');
      const sm = head.match(/\s+(?:s|season\s*)(\d{1,2})\s*$/i);
      let epTitle = rest.join(':').trim();
      const pp = raw.match(/,\s*part\s*(\d{1,2})\s*\(\s*(?:episode|ep)/i);
      if (pp && epTitle && !/part\s*\d/i.test(epTitle)) epTitle = `${epTitle} (Part ${pp[1]})`;
      const n = parsed.episode != null ? parsed.episode : parsed.part;
      if (head.trim().length >= 3 && n != null) {
        Object.assign(parsed, { name: head.replace(/\s+(?:s|season\s*)\d{1,2}\s*$/i, '').trim(), season: sm ? Number(sm[1]) : parsed.season || 1, episode: n, part: null, epTitle: epTitle ? epTitle.charAt(0).toUpperCase() + epTitle.slice(1) : undefined });
      }
    }
    // "Anger of Immortal 3" and "Anger of Immortals 4" are the same film: ignore a plural s when grouping.
    const series = parsed.episode != null;
    // Spaces ignored, so "Tafaru Takare" and "Tafaru Ta Kare 2" are one film.
    // "Final Coincidence" is the sequel to "Coincidence" (grouping ignores the word "final" for shows' finales).
    const sequel = !series && /^final\s+\S/i.test(parsed.name) ? 'final|' : '';
    const key = `${series ? 'S|' : ''}${sequel}${groupKey(parsed.name).replace(/ /g, '')}`;
    if (!groups.has(key)) groups.set(key, { parsed, series, videos: [] });
    // An episode uploaded in pieces ("Dadin Kowa EP 17 Part 1/2/3"): the part number after the episode number.
    const epPartM = series && raw.match(/\b(?:episode|epsd?|eps|ep)\.?\s*\d+\s*(?:[-–|,:]\s*)?(?:pt|prt|part)\.?\s*(\d{1,2})\b/i);
    groups.get(key).videos.push({ ...v, ...(parsed.epTitle ? { epTitle: parsed.epTitle } : {}), ...(epPartM ? { epPart: Number(epPartM[1]) } : {}), half: parsed.half, shortPart, finale: !series && parsed.part == null && /\b(?:season\s+)?finale\b|\bfinal\s+(?:part|chapter)\b/i.test(raw), part: parsed.part, season: parsed.season, episode: parsed.episode, year: parsed.year });
  }
  if (channel.subtitleIdentity) linkSubtitleParts(groups);
  // A show uploaded partly as "Aiyetoro Town 3" (no word Episode) and partly as "Season 2 Episode 19":
  // when a series exists under the same name and has no season 1, the numbered parts become season 1.
  for (const [key, g] of groups) {
    if (g.series) continue;
    const show = groups.get(`S|${key}`);
    if (!show || show.videos.some((v) => v.season === 1)) continue;
    const numbered = g.videos.filter((v) => v.part != null);
    if (numbered.length < 2) continue;
    for (const v of numbered) show.videos.push({ ...v, season: 1, episode: v.part, part: null });
    g.videos = g.videos.filter((v) => v.part == null);
    if (!g.videos.length) { groups.delete(key); continue; }
    // No part 1 anywhere near: the number is a sequel number ("VIPERS 2| …" with no "VIPERS| …"): a complete film.
    if (g.videos.every((x) => x.sequel)) {
      const n = g.videos[0].sequel;
      for (const x of g.videos) x.part = null;
      if (g.parsed.short && !/\s\d+:/.test(g.parsed.name)) g.parsed = { ...g.parsed, name: g.parsed.name.replace(`${g.parsed.short}:`, `${g.parsed.short} ${n}:`) };
    }
  }
  // "Aiyetoro" (a few episodes) and "Aiyetoro Town" (most of them) on one channel are the same show.
  const seriesKeys = [...groups.keys()].filter((k) => k.startsWith('S|'));
  for (const a of seriesKeys) {
    const ga = groups.get(a);
    if (!ga) continue;
    const target = seriesKeys.find((b) => b !== a && groups.get(b) && b.startsWith(`${a} `) && groups.get(b).videos.length >= 3 * ga.videos.length);
    if (!target) continue;
    groups.get(target).videos.push(...ga.videos);
    groups.delete(a);
  }
  // Same-channel uploads confirmed as different films (data/different-uploads.json: credited casts do not overlap)
  // are not "another upload" of one film. The flagged film is separated into its productions: by upload date when
  // the productions were uploaded far apart ("Secret of Wealth" 2021 and 2024, each in parts), otherwise the
  // conflicting uploads alone become their own entry. Split entries get a stable ID suffix from their first video.
  for (const [key, g] of [...groups.entries()]) {
    // Subtitle-identity channels: the flags were made under the old short-name grouping and do not apply.
    if (g.series || channel.subtitleIdentity || !g.videos.some((v) => different.has(v.id))) continue;
    const sorted = [...g.videos].sort((a, b) => (a.created_time || 0) - (b.created_time || 0));
    const clusters = [[sorted[0]]];
    for (const v of sorted.slice(1)) { const last = clusters[clusters.length - 1]; if ((v.created_time || 0) - (last[last.length - 1].created_time || 0) > 180 * 86400) clusters.push([v]); else last.push(v); }
    let pieces;
    // Uploads flagged "alone" (0.22.3: each a copy of a different catalogue film, several AFOREVO STAGE films sharing
    // one title) are one entry each, and nothing else in the group moves. Earlier flags keep the original rule.
    const aloneSet = different.alone || new Set();
    const alone = g.videos.filter((v) => aloneSet.has(v.id));
    if (alone.length) pieces = [g.videos.filter((v) => !aloneSet.has(v.id)), ...alone.map((v) => [v])].filter((x) => x.length);
    else if (clusters.length >= 2) pieces = clusters;
    else pieces = [g.videos.filter((v) => !different.has(v.id)), g.videos.filter((v) => different.has(v.id))].filter((x) => x.length);
    if (pieces.length < 2) continue;
    // The piece holding the most uploads keeps the original entry; the others become new entries.
    pieces.sort((a, b) => b.length - a.length);
    g.videos = pieces[0];
    pieces.slice(1).forEach((videos, i) => {
      const first = [...videos].sort((a, b) => (a.created_time || 0) - (b.created_time || 0))[0];
      groups.set(`${key}#${i + 1}`, { parsed: { ...g.parsed }, series: false, videos, idSuffix: String(first.id).replace(/[^A-Za-z0-9]/g, '').slice(0, 6).toLowerCase() });
    });
  }
  placeUnnumberedFinales(groups);
  absorbSmallStorySeries(groups, channel);
  numberShowEpisodes(groups);
  const titles = [];
  for (const { parsed, series, videos: vids, idSuffix } of groups.values()) {
    const uploadedAt = new Date(Math.max(...vids.map((v) => v.created_time || 0)) * 1000).toISOString();
    if (series) {
      // Second-half episodes ("Zango Na 1B") follow the first half's last episode of the same season.
      for (const season of new Set(vids.filter((v) => v.half === 'b').map((v) => v.season))) {
        const top = Math.max(0, ...vids.filter((v) => v.season === season && v.half !== 'b').map((v) => v.episode || 0));
        for (const v of vids) if (v.season === season && v.half === 'b' && !v.shifted) Object.assign(v, { episode: v.episode + top, shifted: true });
      }
      const byEp = new Map();
      for (const v of vids) {
        const k = `${v.season}:${v.episode}`;
        if (!byEp.has(k) || v.duration > byEp.get(k).duration) byEp.set(k, v);
      }
      // Episodes uploaded in numbered pieces become one episode with parts (part 1 first), instead of one piece
      // standing in for the episode and the other pieces passing as "another upload".
      const piecesOf = (v) => {
        const same = vids.filter((o) => o.season === v.season && o.episode === v.episode && o.epPart != null);
        const nums = [...new Set(same.map((o) => o.epPart))].sort((a, b) => a - b);
        if (nums.length < 2) return null;
        return nums.map((n) => same.filter((o) => o.epPart === n).sort((a, b) => b.duration - a.duration)[0]);
      };
      const episodes = [...byEp.values()]
        .sort((a, b) => a.season - b.season || a.episode - b.episode)
        .map((longest) => {
          const pieces = piecesOf(longest);
          const v = pieces ? pieces[0] : longest;
          const inPieces = new Set((pieces || []).map((o) => o.id));
          return {
            season: v.season, episode: v.episode, ...(v.epTitle ? { title: v.epTitle } : {}), videoId: v.id, minutes: Math.round((pieces || [v]).reduce((n, o) => n + o.duration, 0) / 60), quality: v.definition || undefined,
            released: new Date(v.created_time * 1000).toISOString(),
            ...(pieces ? { parts: pieces.map((o) => ({ part: o.epPart, videoId: o.id, minutes: Math.round(o.duration / 60), quality: o.definition || undefined })) } : {}),
            // Other uploads of the same episode (same length, same piece) are backup streams.
            alternates: vids.filter((o) => o.id !== v.id && !inPieces.has(o.id) && o.season === v.season && o.episode === v.episode && sameLength(o.duration, v.duration) && (!pieces || o.epPart === v.epPart))
              .map((o) => ({ videoId: o.id, minutes: Math.round(o.duration / 60), quality: o.definition || undefined })),
          };
        });
      const first = vids.find((v) => v.id === episodes[0].videoId);
      const year = Math.min(...vids.map((v) => v.year || new Date(v.created_time * 1000).getUTCFullYear()));
      titles.push({
        id: `${idPrefix}-${slugify(parsed.name)}-${year}`,
        type: 'series',
        name: parsed.name,
        aliases: [],
        year,
        languages: languagesFor(vids.map((v) => v.title).join(' '), channel),
      languageFrom: languageStated(vids.map((v) => v.title).join(' ')) ? 'title' : 'channel',
        category: 'series',
        genres: genresFor(`${parsed.name} ${first.description || ''}`),
        description: cleanDescription(first.description),
        uploadedAt,
        poster: first.thumbnail_720_url || null,
        posterShape: 'landscape',
        sources: { all: `${channel.platform === 'youtube' ? 'YouTube' : 'Dailymotion'} channel ${channel.name} (${channel.user})` },
        channel: channel.user,
        videos: episodes.map((e) => ({ season: e.season, episode: e.episode, ...(e.title ? { title: e.title } : {}), released: e.released })),
        episodes,
      });
      continue;
    }
    // Short numbered parts only fill gaps in a film that also has full-length parts.
    if (vids.every((v) => v.shortPart) || vids.filter((v) => !v.shortPart).every((v) => v.part == null)) {
      const kept = vids.filter((v) => !v.shortPart);
      if (!kept.length) continue;
      vids.splice(0, vids.length, ...kept);
    }
    // "Royal Birth Right Season Finale" is the last part of the film, after the numbered ones (not another upload of part 1).
    if (vids.some((v) => v.finale)) {
      const others = vids.filter((v) => !v.finale);
      const top = Math.max(0, ...others.map((v) => v.part || 0));
      for (const v of vids) if (v.finale) v.part = top ? top + 1 : others.length ? 2 : null;
      for (const v of others) if (v.part == null && top) v.part = 1;
      if (!top && others.length) for (const v of others) if (v.part == null) v.part = 1;
    }
    // One upload per part; when a part was uploaded twice keep the longest.
    // A complete upload whose length matches the numbered parts added together is the same film in one piece:
    // it becomes an alternative stream, not "part 1".
    const numbered = new Map();
    for (const v of vids) if (v.part != null && (!numbered.has(v.part) || v.duration > numbered.get(v.part).duration)) numbered.set(v.part, v);
    const partsTotal = [...numbered.values()].reduce((n, v) => n + v.duration, 0);
    let complete = numbered.size >= 2 ? vids.filter((v) => v.part == null && sameLength(v.duration, partsTotal)) : [];
    // One unnumbered upload as long as the numbered parts together (allowing for parts never uploaded: "ORINGO BUS"
    // 308 min vs seasons 1–10 without 7) is the complete film; it is the film, the numbered set its alternative.
    const longest = Math.max(0, ...[...numbered.values()].map((v) => v.duration));
    const whole = numbered.size >= 2 && !complete.length && vids.filter((v) => v.part == null && v.duration >= 0.75 * partsTotal && v.duration >= 2 * longest);
    // Also when the "complete film" upload exists and the numbered set has gaps: the complete upload is the film.
    const gaps = numbered.size >= 2 && Math.max(...numbered.keys()) > numbered.size;
    const wholeFilm = whole && whole.length ? whole[0] : gaps && complete.length ? complete[0] : null;
    if (wholeFilm) complete = [wholeFilm];
    const pool = vids.filter((v) => !complete.includes(v));
    // Several uploads of one part: the one that represented it in the previous build stays (keepPrimary), so a new,
    // longer upload with the same title cannot take over the entry. AFOREVO STAGE gives different films one
    // plot-summary title: a 190-minute film replaced the 130-minute one under "Drop Everything..." (In Her Shoes,
    // 0.22.2). Without a previous choice, the longest.
    const prefer = (a, b) => { const ka = keepPrimary && keepPrimary.has(a.id), kb = keepPrimary && keepPrimary.has(b.id); return ka !== kb ? ka : a.duration > b.duration; };
    const byPart = new Map();
    for (const v of pool) {
      const k = v.part ?? 1;
      if (!byPart.has(k) || prefer(v, byPart.get(k))) byPart.set(k, v);
    }
    const asPart = (part, v) => ({ part, videoId: v.id, minutes: Math.round(v.duration / 60), quality: v.definition || undefined });
    const parts = [...byPart.entries()].sort((a, b) => a[0] - b[0]).map(([part, v]) => asPart(part, v));
    // Backup streams: other uploads of a part with the same length, and the complete film in one piece.
    const alternates = [];
    for (const [part, v] of byPart) {
      for (const o of pool) if (o !== v && (o.part ?? 1) === part && sameLength(o.duration, v.duration)) alternates.push({ label: 'another upload', parts: [asPart(part, o)] });
    }
    for (const v of complete) alternates.push({ label: 'complete film', parts: [asPart(1, v)] });
    if (wholeFilm) {
      // The complete upload is the film; the numbered uploads (some never uploaded) are offered as an alternative.
      alternates.splice(alternates.findIndex((a) => a.label === 'complete film'), 1);
      alternates.unshift({ label: 'in parts', parts: parts.map((p) => ({ ...p })) });
      parts.splice(0, parts.length, asPart(1, wholeFilm));
      byPart.clear(); byPart.set(1, wholeFilm);
    }
    // A single upload under half an hour is a clip, talk or recap, not a film.
    if (parts.length === 1 && parts[0].minutes < MIN_FILM_MINUTES && !vids.some((v) => v.part != null)) continue;
    const first = byPart.get(parts[0].part);
    const year = vids.map((v) => v.year).find(Boolean) || new Date(first.created_time * 1000).getUTCFullYear();
    titles.push({
      id: `${idPrefix}-${slugify(parsed.name)}-${year}${idSuffix ? `-${idSuffix}` : ''}`,
      type: 'movie',
      name: parsed.name,
      // Names the uploader also used for this film (channels.json aliases: {"Saint Ossai": ["Oso Ossia", ...]}): searchable.
      aliases: [...((channel.aliases || {})[parsed.name] || [])],
      year,
      yearIsUpload: !vids.some((v) => v.year),
      ...(sourcedLanguage(vids, channel)
        ? { languages: [sourcedLanguage(vids, channel)], languageFrom: 'source' }
        : { languages: languagesFor(vids.map((v) => v.title).join(' '), channel), languageFrom: languageStated(vids.map((v) => v.title).join(' ')) ? 'title' : 'channel' }),
      category: 'film',
      genres: genresFor(`${parsed.name} ${first.description || ''}`),
      cast: [...new Set(vids.flatMap((v) => parseTitle(v.title).cast))].slice(0, 8),
      runtime: `${parts.reduce((n, p) => n + p.minutes, 0)} min`,
      // Parts that were never uploaded (e.g. only "Season 2" of a two-part film): the film is incomplete.
      ...(() => { const have = new Set(parts.map((p) => p.part)); const max = Math.max(...have); const missing = []; for (let i = 1; i < max; i += 1) if (!have.has(i)) missing.push(i); return missing.length ? { partsMissing: missing } : {}; })(),
      // A film whose uploaded parts may not be the whole film (channels.json "incomplete": {"Name": "reason"}, round 64).
      ...((channel.incomplete || {})[parsed.name] ? { incomplete: channel.incomplete[parsed.name] } : {}),
      description: cleanDescription(first.description),
      uploadedAt,
      poster: first.thumbnail_720_url || null,
      posterShape: 'landscape',
      sources: { all: `${channel.platform === 'youtube' ? 'YouTube' : 'Dailymotion'} channel ${channel.name} (${channel.user})` },
      channel: channel.user,
      parts,
      alternates: alternates.length ? alternates : undefined,
    });
  }
  // A lone high "part" number is part of the name, not a part number: "Cloud 9", "House 45", "After 25".
  for (const t of titles) {
    if (t.type !== 'movie' || t.parts.length !== 1 || !t.partsMissing) continue;
    // Only where the number reads as part of the name: 20 or more, or after words like "at", "cloud", "top", "code"
    // ("Circle of Immorality 7" stays part 7 of a saga whose earlier parts are missing).
    if (!(t.parts[0].part >= 20 || (t.parts[0].part >= 7 && /\b(at|cloud|top|page|code|number|no|house|room|flat|plot|block|mile|day|days|hour|hours)$/i.test(t.name)))) continue;
    t.name = `${t.name} ${t.parts[0].part}`;
    t.id = `${idPrefix}-${slugify(t.name)}-${t.year}`;
    t.parts[0].part = 1;
    delete t.partsMissing;
  }
  // Leftover uploads of a show ("Abejoye 3", "Abattoir 5" without the word Episode) next to the show itself on the
  // same channel: not a film with missing parts, so they are not offered as one.
  const showKeys = new Set(titles.filter((t) => t.type === 'series').map((t) => groupKey(t.name)));
  for (let i = titles.length - 1; i >= 0; i -= 1) if (titles[i].type === 'movie' && titles[i].partsMissing && showKeys.has(groupKey(titles[i].name))) titles.splice(i, 1);
  // Two different films with the same name and year on one channel: keep the IDs unique.
  const seen = new Map();
  for (const t of titles) {
    const n = seen.get(t.id) || 0;
    seen.set(t.id, n + 1);
    if (n) t.id = `${t.id}-${n + 1}`;
  }
  return titles;
}

async function main() {
  const channels = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'channels.json'), 'utf8')).channels.filter(
    (c) => c.platform === 'dailymotion' && c.approved,
  );
  const result = { generatedAt: new Date().toISOString(), channels: {}, titles: [] };
  let previous = null;
  try {
    previous = JSON.parse(fs.readFileSync(OUT, 'utf8'));
  } catch {
    /* first run */
  }
  const available = new Set();
  for (const channel of channels) {
    try {
      const videos = await channelVideos(channel, fetch);
      for (const v of videos) available.add(v.id);
      const titles = buildTitles(channel, videos);
      result.channels[channel.user] = { videos: videos.length, titles: titles.length };
      result.titles.push(...titles);
      console.log(`${channel.name}: ${videos.length} videos → ${titles.length} films`);
    } catch (err) {
      // Keep yesterday's titles for this channel rather than dropping them on an API hiccup.
      const kept = (previous?.titles || []).filter((t) => t.channel === channel.user);
      result.titles.push(...kept);
      result.channels[channel.user] = { error: err.message, keptFromPreviousRun: kept.length };
      console.error(`${channel.name}: ${err.message}; kept ${kept.length} titles from the previous run`);
    }
  }
  // ID continuity (scripts/id-continuity.js), as for YouTube: entries keep their IDs by shared uploads; an ID no entry
  // keeps is redirected only to the one entry holding its uploads; nothing disappears unaccounted (throws first).
  const builtChannels = new Set(Object.keys(result.channels));
  const continuity = require('./id-continuity').continuityStep(previous?.titles || [], result.titles, { prefix: 'snaija-dm-', available, builtChannels });
  fs.writeFileSync(OUT, `${JSON.stringify(result, null, 1)}\n`);
  const added = continuity.commit();
  if (added) console.log(`ID continuity: ${added} old IDs now redirect to the entry holding their uploads`);
}

if (require.main === module) main();

module.exports = { sourcedLanguage, subtitleTitle, parseTitle, kannywoodVolumes, languagesFor, buildTitles, ukAllowed, groupKey, cleanDescription, genresFor, tidyCast };
