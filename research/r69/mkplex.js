const fs=require('fs');const {loadData}=require('/home/claude/select-naija/src/data');
const R=JSON.parse(process.argv[2]);
const data=loadData('./data');const titles=data.titles||data.catalogue||[];
const byId=new Map(titles.map(t=>[t.id,t]));
const tubi=require('/home/claude/select-naija/data/tubi.json').titles;
const out=[];const seen=new Set();
for(const [n,y,rk,pt,py,country,pimdb,imdb,min,drm,h,studio] of R){
  if(seen.has(rk)||drm!==false)continue;
  let titleId=null, why=null;
  if(imdb&&pimdb===imdb){const e=tubi.find(x=>x.imdbId===imdb);const cand=[`snaija-tubi-${e.tubiId}`,e.identity?.titleId].filter(Boolean).find(id=>byId.has(id));titleId=cand||null;why='IMDb id on Plex = IMDb id of the Tubi UK title';}
  else if(!imdb&&/nigeria/i.test(country)&&['Finding Hubby','Love Me a Little More','Oath Keepers','Obidike'].includes(n)){
    const e=tubi.find(x=>x.imdbId===pimdb); if(e){const cand=[`snaija-tubi-${e.tubiId}`,e.identity?.titleId].filter(Boolean).find(id=>byId.has(id));titleId=cand||null;why='IMDb id on Plex = IMDb id of the Tubi UK title';} else why='Nigerian film on Plex (country Nigeria, IMDb '+pimdb+'), not yet in the catalogue';
  } else continue;
  if(!titleId&&byId.has(pimdb)){titleId=pimdb;why='IMDb id on Plex = catalogue title id';}
  seen.add(rk);
  out.push({ratingKey:rk,name:pt,year:py||y,imdb:pimdb,minutes:min,country,studio:studio||null,titleId,why});
}
fs.writeFileSync('data/plex.json',JSON.stringify({generatedAt:new Date().toISOString(),note:'Plex free (AVOD) Nigerian films checked from the UK on 20 Dec 2026: drm:false HLS, IMDb id on Plex. scripts: R69 browser check (research/r69-selectde-integration.md).',titles:out},null,1)+'\n');
console.log(out.length, out.filter(x=>!x.titleId).map(x=>x.name), out.filter(x=>x.titleId).length);
console.log(Object.keys(data));
