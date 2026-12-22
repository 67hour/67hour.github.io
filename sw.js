/* 有網路時抓最新版並存一份，沒網路時用存好的 */
const C="67h-25",CORE=["./","index.html","assets/style.css","assets/ui.css","assets/app.js","assets/cloud.js","assets/flow.js","data/quotes.json","data/cell.json","assets/cell.js","assets/crew.js","assets/guide.js","data/cloud.json","assets/vendor/marked.min.js","assets/vendor/purify.min.js","assets/vendor/fsrs.js","assets/search.js","assets/vendor/d3.min.js","assets/vendor/markmap-view.js","data/index.json","data/roots.json","manifest.webmanifest","assets/icon-192.png"];
/* GitHub Pages 偶爾會回 503，等一下再試一次 */
const nap=ms=>new Promise(r=>setTimeout(r,ms));
async function grab(req,n=2){for(let i=0;;i++){try{const r=await fetch(req,{cache:"no-cache"});if(r.status<500&&r.status!==429||i>=n)return r}catch(e){if(i>=n)throw e}await nap(400*(i+1)*(i+1))}}
/* 一次只抓 5 個，不和正在開的頁面搶 */
async function fill(c,l){const q=[...new Set(l)];await Promise.all(Array.from({length:5},async()=>{for(let u;(u=q.shift());){const r=await grab(u,3);if(!r.ok)throw Error(u+" "+r.status);await c.put(u,r)}}))}
addEventListener("install",e=>e.waitUntil(caches.open(C).then(async c=>{
  await fill(c,CORE);const ix=await (await c.match("data/index.json")).json(),l=[];
  for(const s of ix.subjects)if(s.guide)l.push("data/"+s.id+"/guide.json");
  for(const s of ix.subjects)for(const h of s.chapters)if(h.ready&&!h.nat){const d="data/"+s.id+"/";l.push(...(h.notes===false?[]:[d+h.id+".notes.txt"]),d+h.id+".questions.json",...(h.teach?[d+h.id+".teach.txt",d+h.id+".map.txt"]:[]),...(h.flow?[d+h.id+".flow.json"]:[]),...(h.figures||[]).flatMap(f=>[d+f+".figure.json",d+f+".svg"]))}
  await fill(c,l);
}).then(()=>skipWaiting())));
addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith("67h-")&&x!==C).map(x=>caches.delete(x)))).then(()=>clients.claim())));
addEventListener("fetch",e=>{
  if(e.request.method!=="GET"||new URL(e.request.url).origin!==location.origin)return;
  const old=()=>caches.match(e.request,{ignoreSearch:true});
  e.respondWith(grab(e.request,1).then(async r=>{if(r.ok){const x=r.clone();caches.open(C).then(c=>c.put(e.request,x)).catch(()=>{});return r}return r.status>=500||r.status===429?await old()||r:r}).catch(async()=>await old()||Response.error()));
});
