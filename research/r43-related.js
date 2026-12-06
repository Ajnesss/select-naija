// Related-channel comparisons (One And Two vs Uchenna Mbunabo TV; BabarexTV vs Sandra Okunzuwa TV; also Uche Nancy tv).
const { compare, F, meta, pool } = require('./r43-compare');
const inv = require('./out/inventory.json');
const pairs = [['UChKCY9X0CIYtnRgIOH_egFg', 'Uchenna Mbunabo Tv'], ['UC4dptB_sE0skfVAWm1_HE_A', 'SANDRA OKUNZUWA TV'], ['UChKCY9X0CIYtnRgIOH_egFg', 'Uche Nancy tv'], ['UC4dptB_sE0skfVAWm1_HE_A', 'Uche Nancy tv']];
for (const [cid, rel] of pairs) {
  const mine = inv[cid].videos.filter((v) => !v.private && v.duration >= 1200 && F.has(v.id));
  const theirs = pool.filter((p) => meta.get(p.v)?.ch === rel);
  const tally = {}; let compared = 0; const best = [];
  for (const a of mine) for (const b of theirs) {
    if (Math.abs(a.duration - b.s) > Math.max(180, 0.05 * a.duration)) continue;
    const r = compare(a.id, b.v); compared++; tally[r.cls] = (tally[r.cls] || 0) + 1;
    if (['confirmed', 'probable', 'uncertain'].includes(r.cls)) best.push([r.cls, a.title.slice(0, 50), meta.get(b.v).title.slice(0, 50), r.pct, r.close, r.distinct]);
  }
  // Also all-vs-all regardless of runtime (catch different cuts / split uploads): frame matches only.
  let anyFrame = 0; for (const a of mine) for (const b of theirs) { const r = compare(a.id, b.v); if (r.distinct >= 1) anyFrame++; }
  console.log(inv[cid].title, 'vs', rel, '| candidate uploads', mine.length, '| related uploads hashed', theirs.length, '| pairs in runtime window', compared, tally, '| any distinctive frame (no runtime limit)', anyFrame, best);
}
