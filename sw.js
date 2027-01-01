/* 這一版的檔案存一份，之後直接用存的（不問網路）。換版只要改這裡和 index.html 的版本號 */
const N="82",C="67h-"+N,CORE=["./","index.html","assets/style.css","assets/ui.css","assets/theme.css","assets/land.css","assets/pad-land.css","assets/pad-port.css","assets/fonts/serif.woff2","assets/fonts/black.woff2","assets/terms-data.js","assets/terms.js","assets/app.js","assets/cloud.js","assets/flow.js","data/lines.json","assets/cell.js","assets/sprint.js","assets/dress.js","assets/art.js","assets/passport.js","assets/keys.js","assets/crew.js","assets/draw.js","assets/guide.js","assets/trust.js","assets/lab.js","assets/learn.js","assets/maps.js","assets/mine.js","assets/keep.js","assets/crowd.js","data/cloud.json","assets/vendor/marked.min.js","assets/vendor/purify.min.js","assets/vendor/fsrs.js","assets/search.js","assets/vendor/d3.min.js","assets/vendor/markmap-view.js","data/index.json","data/roots.json","data/doubt.json","data/review.json","data/sources.json","data/errata.json","data/learn.json","data/maps.json","data/regrade.json","manifest.webmanifest","assets/icon-192.png"];
/* GitHub Pages 偶爾會回 503，等一下再試一次 */
const nap=ms=>new Promise(r=>setTimeout(r,ms));
async function grab(req,n=2){for(let i=0;;i++){try{const r=await fetch(req,{cache:"no-cache"});if(r.status<500&&r.status!==429||i>=n)return r}catch(e){if(i>=n)throw e}await nap(400*(i+1)*(i+1))}}
/* 一次只抓 3 個，不和正在開的頁面搶 */
async function fill(c,l){const q=[...new Set(l)];await Promise.all(Array.from({length:3},async()=>{for(let u;(u=q.shift());){const r=await grab(u,3);if(!r.ok)throw Error(u+" "+r.status);await c.put(u,r)}}))}
addEventListener("install",e=>e.waitUntil(caches.open(C).then(async c=>{
  await fill(c,CORE);const ix=await (await c.match("data/index.json")).json();
  await fill(c,ix.subjects.filter(s=>s.chapters.some(h=>h.ready&&!h.nat)).map(s=>"data/"+s.id+"/all.json"));
}).then(()=>skipWaiting())));
addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith("67h-")&&x!==C).map(x=>caches.delete(x)))).then(()=>clients.claim())));
addEventListener("fetch",e=>{
  const u=new URL(e.request.url);if(e.request.method!=="GET"||u.origin!==location.origin)return;
  const kept=()=>caches.open(C).then(c=>c.match(e.request,{ignoreSearch:true})),v=u.searchParams.get("v");
  /* 首頁要問網路才知道有沒有新版，但最多等 1.5 秒 */
  if(e.request.mode==="navigate"){const net=grab(e.request,0);net.catch(()=>{});
    e.respondWith((async()=>{const old=await kept()||(u.pathname.endsWith("/")?await caches.match("index.html"):null);if(!old)return net;
      const r=await Promise.race([net.catch(()=>null),nap(1500)]);return r&&r.ok?r:old})());return}
  e.respondWith((async()=>{
    const same=!v||v===N,old=await kept();if(same&&old)return old;
    try{const r=await grab(e.request,1);if(r.ok){if(same){const x=r.clone();caches.open(C).then(c=>c.put(u.origin+u.pathname,x)).catch(()=>{})}return r}return r.status>=500||r.status===429?old||r:r}catch(x){return old||Response.error()}
  })());
});
