// The frame-matching rule, in one place (used by the identity audits and tested in test/merge.test.js).
// Frames: 64-bit difference hashes of YouTube's automatic frames at 25/50/75% of a video, as [hash, stddev].
// Same video/film: at least 2 of the 3 frames within 10 bits AND running times within 2%. One matching frame is
// never enough (random different uploads match one frame ~0.03% of the time; two frames: 0 in 312,088 pairs).
// Flat frames (stddev < 12: black, title cards) are not evidence either way.
const CLOSE = 10;
const FAR = 20;
const FLAT = 12;
function hamming(a, b) { let x = BigInt(`0x${a}`) ^ BigInt(`0x${b}`); let n = 0; while (x) { n += Number(x & 1n); x >>= 1n; } return n; }
/** Distances per position (null: missing, 'flat': not usable). Each side may give several candidates per position. */
function distances(a, b) {
  return [0, 1, 2].map((i) => {
    const xs = [].concat(a?.[i] && typeof a[i][0] === 'string' ? [a[i]] : a?.[i] || []);
    const ys = [].concat(b?.[i] && typeof b[i][0] === 'string' ? [b[i]] : b?.[i] || []);
    if (!xs.length || !ys.length) return null;
    const ux = xs.filter((x) => x[1] >= FLAT), uy = ys.filter((y) => y[1] >= FLAT);
    if (!ux.length || !uy.length) return 'flat';
    return Math.min(...ux.flatMap((x) => uy.map((y) => hamming(x[0], y[0]))));
  });
}
/** Verdict for two uploads: 'same' only with 2+ close frames and runtimes within 2%. */
function verdict(a, b, secondsA, secondsB) {
  const d = distances(a, b);
  const n = d.filter((x) => typeof x === 'number');
  const close = n.filter((x) => x <= CLOSE).length;
  const far = n.filter((x) => x >= FAR).length;
  const runtimeOk = Boolean(secondsA && secondsB && Math.abs(secondsA - secondsB) <= 0.02 * Math.max(secondsA, secondsB));
  const result = close >= 2 && runtimeOk ? 'same' : close >= 2 ? 'same-frames-runtime-differs' : close === 1 ? 'one-frame' : n.length >= 2 && far >= 2 ? 'frames-differ' : 'no-evidence';
  return { distances: d, close, far, measured: n.length, runtimeOk, result };
}
module.exports = { hamming, distances, verdict, CLOSE, FAR, FLAT };
