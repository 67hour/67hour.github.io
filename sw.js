/* 這一版的檔案存一份，之後直接用存的（不問網路）。換版改這裡和 index.html 的版本號，再跑 python3 tools/files.py */
const N="83",C="67h-"+N,CORE=["./","index.html","assets/style.css","assets/ui.css","assets/theme.css","assets/land.css","assets/pad-land.css","assets/pad-port.css","assets/fonts/serif.woff2","assets/fonts/black.woff2","assets/terms-data.js","assets/terms.js","assets/app.js","assets/cloud.js","assets/flow.js","data/lines.json","assets/cell.js","assets/sprint.js","assets/dress.js","assets/art.js","assets/passport.js","assets/keys.js","assets/crew.js","assets/draw.js","assets/guide.js","assets/trust.js","assets/lab.js","assets/learn.js","assets/maps.js","assets/mine.js","assets/keep.js","assets/crowd.js","data/cloud.json","assets/vendor/marked.min.js","assets/vendor/purify.min.js","assets/vendor/fsrs.js","assets/search.js","assets/vendor/d3.min.js","assets/vendor/markmap-view.js","data/index.json","data/brief.json","data/roots.json","data/doubt.json","data/review.json","data/sources.json","data/errata.json","data/learn.json","data/maps.json","data/regrade.json","manifest.webmanifest","assets/icon-192.png"];
/* GitHub Pages 偶爾會回 503，等一下再試一次 */
const nap=ms=>new Promise(r=>setTimeout(r,ms));
async function grab(req,n=2){for(let i=0;;i++){try{const r=await fetch(req,{cache:"no-cache"});if(r.status<500&&r.status!==429||i>=n)return r}catch(e){if(i>=n)throw e}await nap(400*(i+1)*(i+1))}}
/* 內容指紋（data/files.json，tools/files.py 產生）。每次發布，GitHub Pages 會把所有檔案的時間都改掉，瀏覽器分不出哪些真的有改，
   整站 5 MB 就要重抓一次。所以自己比內容：指紋一樣就沿用上一版存的那一份 */
const hex=async r=>[...new Uint8Array(await crypto.subtle.digest("SHA-256",await r.arrayBuffer()))].slice(0,5).map(x=>x.toString(16).padStart(2,"0")).join("");
const list=v=>fetch("data/files.json?v="+v,{cache:"no-store"}).then(r=>r.ok?r.json():{}).catch(()=>({}));
const same=async(r,h)=>!!h&&!!r&&await hex(r.clone()).catch(()=>"")===h;
/* 一次只抓 3 個，不和正在開的頁面搶 */
async function fill(c,l,m,olds){const q=[...new Set(l)];await Promise.all(Array.from({length:3},async()=>{for(let u;(u=q.shift());){
  const h=m[u==="./"?"index.html":u];let r=null;for(const o of olds){const x=await o.match(u);if(await same(x,h)){r=x;break}}
  if(!r){r=await grab(u,3);if(!r.ok)throw Error(u+" "+r.status);/* 剛發布時，有些節點還在給舊的檔案，等一下再要一次 */if(h&&!await same(r,h)){await nap(1500);const y=await fetch(u,{cache:"reload"}).catch(()=>null);if(y?.ok)r=y}}
  await c.put(u,r)}}))}
addEventListener("install",e=>e.waitUntil((async()=>{
  const c=await caches.open(C),m=await list(N),olds=await Promise.all((await caches.keys()).filter(x=>x.startsWith("67h-")&&x!==C).sort((a,b)=>b.slice(4)-a.slice(4)).map(x=>caches.open(x)));
  await fill(c,CORE,m,olds);const ix=await (await c.match("data/index.json")).json();
  await fill(c,ix.subjects.filter(s=>s.chapters.some(h=>h.ready&&!h.nat)).map(s=>"data/"+s.id+"/all.json"),m,olds);
  /* 看過的圖也帶過來，不用再下載 */
  for(const o of olds)for(const k of await o.keys()){const u=decodeURI(new URL(k.url).pathname.slice(new URL(registration.scope).pathname.length));if(!m[u]||await c.match(u))continue;const r=await o.match(k);if(await same(r,m[u]))await c.put(u,r)}
  await skipWaiting();
})()));
addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith("67h-")&&x!==C).map(x=>caches.delete(x)))).then(()=>clients.claim())));
/* 頁面已經是新版、這裡還是舊版的時候：沒改過的檔案照樣用存的 */
const next={};const kin=(v,p,r)=>{const k=next[v]||={m:list(v),ok:{}};return k.ok[p]||=k.m.then(m=>same(r,m[p]))};
addEventListener("fetch",e=>{
  const u=new URL(e.request.url);if(e.request.method!=="GET"||u.origin!==location.origin)return;
  const kept=()=>caches.open(C).then(c=>c.match(e.request,{ignoreSearch:true})),v=u.searchParams.get("v");
  /* 首頁要問網路才知道有沒有新版，但最多等 1.5 秒 */
  if(e.request.mode==="navigate"){const net=grab(e.request,0);net.catch(()=>{});
    e.respondWith((async()=>{const old=await kept()||(u.pathname.endsWith("/")?await caches.match("index.html"):null);if(!old)return net;
      const r=await Promise.race([net.catch(()=>null),nap(1500)]);return r&&r.ok?r:old})());return}
  e.respondWith((async()=>{
    const mine=!v||v===N,old=await kept();if(mine&&old)return old;
    if(old&&/^\d+$/.test(v)&&await kin(v,decodeURI(u.pathname.slice(new URL(registration.scope).pathname.length)),old))return old;
    try{const r=await grab(e.request,1);if(r.ok){if(mine){const x=r.clone();caches.open(C).then(c=>c.put(u.origin+u.pathname,x)).catch(()=>{})}return r}return r.status>=500||r.status===429?old||r:r}catch(x){return old||Response.error()}
  })());
});
