const { compare, F, meta, home, pool, J, R } = require('./r43-compare');
const g = J(R('data','same-film.json')).groups.filter(x=>/frame/.test(x.evidence) && x.pinned);
const res = {}; let n=0; const neg = {};
for (const x of g) { const ids = Object.values(x.pinned).map(a=>a[0]).filter(v=>F.has(v)&&meta.get(v)?.s); if (ids.length<2) continue;
  const r = compare(ids[0], ids[1]); res[r.cls]=(res[r.cls]||0)+1; n++; }
console.log('positive pairs', n, res);
// Negative control: random pairs within 2% runtime from different entries
let m=0; for (let i=0;i<pool.length-1 && m<20000;i+=3){ const a=pool[i], b=pool[i+1]; if(!home.has(a.v)||!home.has(b.v)||home.get(a.v).id===home.get(b.v).id) continue; const r=compare(a.v,b.v); neg[r.cls]=(neg[r.cls]||0)+1; m++; }
console.log('negative pairs', m, neg);
// Clean negative control: pairs whose runtimes differ by 10%+ (cannot be the same upload); count frame-level matches.
const fr = { twoDistinct: 0, twoClose: 0, oneDistinct: 0, n: 0 };
for (let i = 0; i < pool.length && fr.n < 30000; i += 2) {
  const a = pool[i]; const b = pool[(i * 7919) % pool.length];
  if (!b || Math.abs(a.s - b.s) < 0.1 * Math.max(a.s, b.s)) continue;
  const r = compare(a.v, b.v); fr.n++;
  if (r.distinct >= 2) fr.twoDistinct++; else if (r.close >= 2) fr.twoClose++; else if (r.distinct === 1) fr.oneDistinct++;
}
console.log('impossible pairs', fr);
