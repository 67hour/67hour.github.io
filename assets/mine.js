"use strict";
/* 我的講義：在瀏覽器裡讀 PDF，把每一頁對到網站的章節，抓出選擇題。檔案存在這台裝置的 IndexedDB，不上傳 */
const Mine=(()=>{
  const DIR="assets/vendor/pdf/",MAX=150;
  let LIB=null,OPEN={id:null,doc:null};
  const lib=()=>LIB||=import("./vendor/pdf/pdf.min.mjs").then(m=>{m.GlobalWorkerOptions.workerSrc=DIR+"pdf.worker.min.mjs";return m}).catch(e=>{LIB=null;throw Error("讀 PDF 的程式沒有載入，請確認網路")});
  const openPdf=async data=>{const L=await lib(),u=new URL(DIR,location.href).href;return L.getDocument({data,cMapUrl:u+"cmaps/",cMapPacked:true,wasmUrl:u+"wasm/",useSystemFonts:true,isEvalSupported:false}).promise};
  /* 資料庫：file 放文字和比對結果，blob 放原檔（ArrayBuffer；Safari 的無痕視窗存不了 Blob） */
  const db=()=>new Promise((ok,no)=>{const r=indexedDB.open("bs-mine",1);r.onupgradeneeded=()=>{r.result.createObjectStore("file",{keyPath:"id"});r.result.createObjectStore("blob")};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
  const on=async(st,mode,f)=>{const d=await db();try{return await new Promise((ok,no)=>{const t=d.transaction(st,mode),r=f(st.map?st.map(x=>t.objectStore(x)):t.objectStore(st),t);t.oncomplete=()=>ok(r?.result);t.onerror=t.onabort=()=>no(t.error||r?.error||Error("沒有存進去"))})}finally{d.close()}};
  const files=()=>on("file","readonly",s=>s.getAll()).then(l=>l.sort((a,b)=>b.at-a.at)),file=id=>on("file","readonly",s=>s.get(id));
  /* 更新：在同一個交易裡先讀現在的內容再改。別的分頁已經刪掉就停下來，不能把它存回去 */
  const GONE="這份講義已經在另一個分頁刪除了，剛剛的修改沒有存。";
  const change=async(id,f)=>{let gone=false;const r=await on("file","readwrite",s=>{const g=s.get(id);g.onsuccess=()=>{const c=g.result;if(!c){gone=true;return}f(c);s.put(c)};return g});if(gone){const e=Error(GONE);e.gone=true;throw e}return r};
  const packName=r=>"我的講義："+r.name+"（"+r.id+"）",ours=(p,id)=>p.name.startsWith("我的講義：")&&p.name.endsWith("（"+id+"）");
  /* 題庫包在另一個資料庫。看資料庫裡真的有沒有，不看這個分頁記得的 */
  const inBank=async id=>(await tx("readonly",s=>s.getAll())).filter(p=>ours(p,id));
  const unbank=async id=>{for(const p of await inBank(id))await tx("readwrite",s=>s.delete(p.name))};
  const again=async()=>{await loadPacks();for(const k in cache)delete cache[k];Find.reset()};
  /* 刪除：題庫包 → 講義和原檔（同一個交易）→ 再看一次題庫包，別的分頁可能剛好加進去 */
  const drop=async id=>{await unbank(id);await on(["file","blob"],"readwrite",([a,b])=>{a.delete(id);b.delete(id)});if(OPEN.id===id){OPEN.doc?.loadingTask?.destroy?.();OPEN={id:null,doc:null}}await unbank(id)};
  /* 告訴其他分頁 */
  const CH="BroadcastChannel" in window?new BroadcastChannel("bs-mine"):null,tell1=id=>CH?.postMessage(id);
  if(CH)CH.onmessage=async e=>{if(!window.IXr)return;await again().catch(()=>{});const h=location.hash;if(h==="#/mine"||h.startsWith("#/mine/"+e.data)||h==="#/data")route()};
  const doc=async id=>{if(OPEN.id===id)return OPEN.doc;OPEN.doc?.loadingTask?.destroy?.();OPEN={id:null,doc:null};const b=await on("blob","readonly",s=>s.get(id));if(!b)throw Error("找不到原檔，請重新匯入");const d=await openPdf(new Uint8Array(b));OPEN={id,doc:d};return d};
  const rest=()=>new Promise(r=>setTimeout(r));

  /* ---- 抽文字 ---- */
  async function text(d,tell){
    const out=[];
    for(let i=1;i<=d.numPages;i++){const p=await d.getPage(i),c=await p.getTextContent();let t="";for(const x of c.items)if(x.str!==undefined)t+=x.str+(x.hasEOL?"\n":"");out.push(t.normalize("NFKC").replace(/[ \t]+/g," ").trim());p.cleanup();if(i%5===0||i===d.numPages){tell(`讀第 ${i} / ${d.numPages} 頁`);await rest()}}
    return out;
  }
  /* ---- 對章節：英文單字和中文兩個字一組，越少見的字分數越高（和 tools/ref.py 同一套） ---- */
  const words=t=>{const w=(t.toLowerCase().match(/[a-z][a-z0-9-]{2,}/g)||[]);for(const s of t.match(/[\u4e00-\u9fff]{2,}/g)||[])for(let i=0;i<s.length-1;i++)w.push(s.slice(i,i+2));return w};
  const bare=t=>t.replace(/[*=`|]/g," ");
  async function match(pages,only,tell,np=pages.length){
    const W=pages.map(t=>new Set(words(t))),all=new Set(W.flatMap(w=>[...w])),known=new Set(),S=[],H=[];
    const put=(C,ws)=>{let n=0;for(const w of ws){n++;if(all.has(w)){C.set(w,(C.get(w)||0)+1);known.add(w)}}return n};
    const subs=IX.subjects.filter(s=>s.chapters.some(c=>c.ready&&c.teach));
    for(const [i,s] of subs.entries()){tell(`比對 ${s.title}（${i+1} / ${subs.length}）`);
      for(const c of s.chapters.filter(c=>c.ready&&c.teach)){const d=await chapter(s.id,c.id),k=s.id+"/"+c.id,h={s:s.id,c:c.id,C:new Map(),len:0,z:[]},by={};
        /* 考古和講義常是英文，課文是中文：把已經歸到這一節的題目也算進去 */
        for(const q of d.qs)if(!q.key.includes("/my-")){const w=new Set(words(q.stem+" "+(q.zh||"")+" "+q.options.join(" ")+" "+(q.explain||""))),r=q.r?.[0];if(r?.startsWith(k+"/s"))(by[+r.split("/s")[1]]||=[]).push(...w);h.len+=put(h.C,w)}
        h.len+=put(h.C,words((c.title+" ").repeat(4)+bare(d.teach)+" "+bare(d.notes)));
        bare(d.teach).split(/^## /m).slice(1).forEach((b,j)=>{const t=b.slice(0,b.indexOf("\n")).replace(/^\d+\. /,"");if(/^(想深一層|國考還會問)$/.test(t))return;const x={n:j+1,t,C:new Map(),len:0};x.len=put(x.C,words((t+" ").repeat(3)+b))+put(x.C,by[j+1]||[]);h.z.push(x)});
        if(!only||s.id===only)H.push(h)}
      await rest()}
    const score=(U,L)=>{const N=L.length,av=L.reduce((n,x)=>n+x.len,0)/Math.max(1,N),df=new Map();for(const x of L)for(const w of x.C.keys())df.set(w,(df.get(w)||0)+1);const idf=w=>{const f=df.get(w);return f?Math.log(1+(N-f+.5)/(f+.5)):0};return U=>{const u=[...U].filter(w=>df.has(w)),full=u.reduce((n,w)=>n+idf(w),0)||1;return [u.length,L.map(x=>{let n=0;for(const w of u){const c=x.C.get(w);if(c)n+=idf(w)*c*2.2/(c+1.2*(.4+.6*x.len/av))}return {x,v:n/full}}).sort((a,b)=>b.v-a.v)]}};
    const big=score(0,H),low=new Map(),rank=W.map(w=>{const [n,l]=big(w);if(n<8)return [];const m=l.reduce((n,y)=>n+y.v,0)/l.length,sd=Math.sqrt(l.reduce((n,y)=>n+(y.v-m)**2,0)/l.length)||1;return l.slice(0,10).map(y=>({...y,z:(y.v-m)/sd}))});
    /* 整份多半是同一兩科：先看哪一科總分高，再把那幾科和前後頁的章節加一點分 */
    const tot={};for(const r of rank.slice(0,np))for(const y of r.slice(0,3))tot[y.x.s]=(tot[y.x.s]||0)+y.v;const main=Object.entries(tot).sort((a,b)=>b[1]-a[1]).slice(0,2).map(x=>x[0]);
    const near=(i,x)=>i>=np?0:[i-1,i+1].filter(j=>rank[j]?.slice(0,2).some(y=>y.x===x)).length;
    const hit=rank.map((r,i)=>{const l=r.map(y=>({...y,b:y.v*(main[0]===y.x.s?1.2:main[1]===y.x.s?1.1:1)*(1+.06*near(i,y.x))})).sort((a,b)=>b.b-a.b);
      return l.filter((y,j)=>(only||y.z>=2.2)&&y.v>=.16&&(j===0||y.b>l[0].b*.9)).slice(0,2).map(y=>{if(!low.has(y.x))low.set(y.x,score(0,y.x.z));const q=low.get(y.x)(W[i])[1][0]?.x||y.x.z[0];return [y.x.s,y.x.c,q.n,q.t,Math.round(y.v*100),+y.z.toFixed(1)]})});
    return {known,hit,main};
  }
  /* ---- 抓選擇題 ---- */
  const NUM=/^\s*(?:[（(]\s*([A-Ea-e]{1,5})\s*[)）]\s*)?(?:第\s*)?(\d{1,3})\s*(?:題\s*[:：.]?|[.、)）:：](?!\d))\s*(.*)$/,OPT=/(?:^|[\s　])([（(]?)([A-Ea-e])\s*([)）.、:：])\s*(?=\S)/g,ANS=/(?:答案|正解|解答|Ans(?:wer)?)\s*(?:是|為)?\s*[:：.]?\s*[（(【]?\s*([A-Ea-e](?:\s*[、,，]?\s*[A-Ea-e]){0,4})(?![A-Za-z])/i,EXP=/(?:詳解|解析|說明|Explanation)\s*[:：]\s*([\s\S]*)$/i;
  const tidy=t=>t.replace(/\s*\n\s*/g," ").replace(/([\u4e00-\u9fff，。；：、]) (?=[\u4e00-\u9fff，。；：、])/g,"$1").replace(/\s+/g," ").replace(/([\u4e00-\u9fff）」])\s*([,?!:;])/g,(m,a,b)=>a+"，？！：；"[",?!:;".indexOf(b)]).trim();
  function opts(t){
    /* 從 A 開始依序找 A、B、C…，中間的括號字母不算 */
    const m=[...t.matchAll(OPT)].map(x=>({l:x[2].toUpperCase(),y:(x[1]?"(":x[3])+(x[2]>"Z"),at:x.index,to:x.index+x[0].length})),seq=[];
    for(let i=0;i<m.length;i++)if(m[i].l==="A"){const q=[m[i]];for(let j=i+1;j<m.length&&q.length<5;j++)if(m[j].l==="ABCDE"[q.length]&&m[j].y===m[i].y)q.push(m[j]);if(q.length>seq.length)seq.splice(0,9,...q)}
    return seq.length>=3?{stem:t.slice(0,seq[0].at),o:seq.map((x,i)=>t.slice(x.to,seq[i+1]?.at??t.length))}:null;
  }
  /* 像題目的句子；筆記裡「A. B. C.」的條列要排除 */
  const ASKS=/[?？]|何者|下列|以下|哪一|哪些|哪個|為何|多少|敘述|正確|錯誤|不是|有誤|_{2,}|[（(]\s*[)）]|[:：]\s*$|\b(?:which|what|who|when|where|how|why|except|following|not true|correct|incorrect|best|most likely)\b/i;
  /* 答案表：「1 2 3…」一排數字，後面一排字母；或「1.C 2.A 3.D」連續寫 */
  function tables(pages){
    const T=[];
    pages.forEach((t,i)=>{
      const k=t.split(/\s+/);for(let a=0;a<k.length;a++){if(!/^\d{1,3}$/.test(k[a]))continue;let b=a;while(b+1<k.length&&/^\d{1,3}$/.test(k[b+1])&&+k[b+1]===+k[b]+1)b++;const n=b-a+1;if(n<5){continue}
        const v=k.slice(b+1,b+1+n);if(v.length===n&&v.every(x=>/^[A-Ea-e]{1,5}$/.test(x)))T.push({p:i+1,m:v.map((x,j)=>[+k[a]+j,x])});a=b}
      const m=[...t.matchAll(/(?:^|\s)(\d{1,3})\s*[.、:：]?\s*[（(]?([A-E]{1,5})[)）]?(?=\s|$|[,，;；])/g)];for(let a=0;a<m.length;){let b=a;while(b+1<m.length&&+m[b+1][1]===+m[b][1]+1&&m[b+1].index-m[b].index<26)b++;if(b-a>=4)T.push({p:i+1,m:m.slice(a,b+1).map(x=>[+x[1],x[2]])});a=b+1}
    });
    /* 接著編號的表併成一張 */
    const O=[];for(const t of T){const l=O[O.length-1];if(l&&t.p-l.p2<=1&&t.m[0][0]===l.m[l.m.length-1][0]+1){l.m.push(...t.m);l.p2=t.p}else O.push({...t,p2:t.p})}return O;
  }
  /* 「3. (B) 因為…」是詳解，不是題目 */
  const LEAD=/^\s*[（(【]?\s*([A-E]{1,5})\s*[)）】.、:：]\s*(?=\S)/,isEx=o=>o.filter(x=>/^\s*(?:錯|對|正確|不正確|不對|誤)/.test(x)).length>1;
  const runs=l=>{const G=[];for(const x of l){const g=G[G.length-1];g&&x.n>g[g.length-1].n?g.push(x):G.push([x])}return G};
  const idx=(a,n)=>[...new Set(a.toUpperCase())].map(y=>"ABCDE".indexOf(y)).filter(i=>i>=0&&i<n);
  function ask(pages){
    const L=pages.flatMap((t,i)=>t.split("\n").map(l=>[l,i+1])),B=[];let cur=null;
    for(const [l,p] of L){const m=l.match(NUM),n=m&&+m[2];
      if(m&&n>0&&(!cur||n===cur.n+1||opts(cur.t)||n===1&&cur.n>2&&LEAD.test(cur.t))){cur={n,p,t:m[3],a:m[1]||""};B.push(cur)}else if(cur&&cur.t.length<3000)cur.t+="\n"+l}
    const out=[],EX=[];
    for(const b of B){let t=b.t,ex="",a=b.a;const e=t.match(EXP);if(e){ex=tidy(e[1]).slice(0,900);t=t.slice(0,e.index)}
      const head=t.match(/^\s*[（(【]\s*([A-Ea-e]{1,5})\s*[)）】]\s*(?=\S)/);if(!a&&head&&opts(t.slice(head[0].length))){a=head[1];t=t.slice(head[0].length)}
      const an=t.match(ANS)||ex.match(ANS);if(an){a||=an[1];const i=t.search(ANS);if(i>=0){const tail=t.slice(i).replace(ANS,"");if(!ex&&tidy(tail).length>6&&!opts(tail))ex=tidy(tail).slice(0,900);t=t.slice(0,i)}}
      const ld=b.t.match(LEAD),o=opts(t);if(!o||isEx(o.o)){if(ld){let w=tidy(b.t.slice(ld[0].length));const q=w.match(LEAD);if(q&&q[1]===ld[1])w=w.slice(q[0].length);EX.push({n:b.n,p:b.p,a:ld[1],e:w.replace(/\s*【(?:題目|簡答|詳解|答案)】.*$/,"").slice(0,900)})}continue}let bn=b.n;const re=o.stem.match(/\n\s*(\d{1,3})\s*[.、](?!\d)\s*([\s\S]+)$/);if(re&&!ASKS.test(o.stem.slice(0,re.index).trim())&&ASKS.test(re[2].trim())){o.stem=re[2];bn=+re[1]}const s=tidy(o.stem),O=o.o.map(tidy),ok=ASKS.test(o.stem.trim())&&(O.length>3||a);if(s.length<4||s.length>900||O.some(x=>!x||x.length>400))continue;
      const A=[...new Set(a.toUpperCase().replace(/[^A-E]/g,""))].map(x=>"ABCDE".indexOf(x)).filter(i=>i<O.length);out.push({ok,n:bn,p:b.p,s,o:O,a:A,e:ex.replace(/^[【\]】）)：:\s]+/,"")})}
    /* 大部分都像題目的檔案，沒有問號的也收；筆記就只收像題目的 */
    const most=out.filter(x=>x.ok).length>out.length*.6,l=out.filter(x=>x.ok||most&&x.o.length>3).map(({ok,...x})=>x);
    for(const x of l)if(/複選|多選|應選|選出所有|select all|choose (?:two|three|all)/i.test(x.s))x.m=true;
    /* 題號重新從頭算就是另一份；答案表、後面的詳解配給題號對得上、最近的那一份 */
    const G=runs(l),fit=(p,M,used)=>G.filter(g=>!used.has(g)).map(g=>({g,hit:g.filter(x=>M.has(x.n)).length/g.length,d:p>=g[g.length-1].p?p-g[g.length-1].p:Math.abs(p-g[0].p)+.5})).filter(x=>x.hit>=.6).sort((a,b)=>a.d-b.d)[0]?.g;
    const u1=new Set(G.filter(g=>g.every(x=>x.a.length))),u2=new Set();
    for(const t of tables(pages)){const M=new Map(t.m),g=fit(t.p,M,u1);if(!g)continue;u1.add(g);for(const x of g)if(!x.a.length&&M.has(x.n)){x.a=idx(M.get(x.n),x.o.length);if(x.a.length)x.t=1}}
    for(const r of runs(EX)){if(r.length<3)continue;const M=new Map(r.map(x=>[x.n,x])),g=fit(r[0].p,M,u2);if(!g)continue;u2.add(g);for(const x of g){const y=M.get(x.n);if(!y)continue;x.e||=y.e;const a=idx(y.a,x.o.length);if(!x.a.length&&a.length){x.a=a;x.t=2}else if(x.t&&a.length&&a.join()!==x.a.join())x.c=a.map(i=>"ABCDE"[i]).join("、")}}
    for(const x of l)if(x.a.length>1)x.m=true;
    return l;
  }
  /* ---- 匯入 ---- */
  async function add(f,tell){
    if(f.size>MAX*1e6)throw Error(`檔案超過 ${MAX} MB，請先拆開`);
    tell("打開檔案…");const buf=await f.arrayBuffer();let d;
    try{d=await openPdf(new Uint8Array(buf.slice(0)))}catch(e){throw Error(e.name==="PasswordException"?"這份有密碼，請先另存成沒有密碼的 PDF":/Invalid|Missing/.test(e.name)?"這不是有效的 PDF":e.message)}
    const pages=await text(d,tell);OPEN={id:null,doc:null};d.loadingTask?.destroy?.();
    const r={id:Date.now().toString(36)+Math.floor(Math.random()*1296).toString(36),name:f.name.replace(/\.pdf$/i,""),size:f.size,at:Date.now(),pages,only:"",last:1};
    await study(r,tell);
    try{await on(["file","blob"],"readwrite",([a,b])=>{b.put(buf,r.id);a.put(r)})}catch{throw Error("瀏覽器存不下，可能是空間不足或無痕模式")}
    navigator.storage?.persist?.();tell1(r.id);return r;
  }
  async function study(r,tell){
    /* 題目只在匯入時抓一次。重新比對只換章節，你補的答案、單複選、不要的題都留著，題目代號也不會變 */
    tell("找題目…");await rest();const q=r.q||=ask(r.pages),np=r.pages.length,m=await match([...r.pages,...q.map(x=>x.s+" "+x.o.join(" ")+" "+x.e)],r.only,tell,np);r.hit=m.hit.slice(0,np);r.v=VER;
    q.forEach((x,i)=>{const h=m.hit[np+i][0]||r.hit[x.p-1][0];x.k=h?h[0]+"/"+h[1]:""});
    const C={};for(const t of r.pages)for(const w of new Set(t.match(/[A-Za-z][A-Za-z-]{4,}/g)||[])){const k=w.toLowerCase();(C[k]||=[w,0])[1]++}
    r.miss=Object.entries(C).filter(([k,x])=>x[1]>1&&!m.known.has(k)&&!m.known.has(k.replace(/s$/,""))&&!m.known.has(k+"s")).sort((a,b)=>b[1][1]-a[1][1]).slice(0,40).map(x=>x[1]);
  }

  /* ---- 畫面 ---- */
  const secA=([s,c,n,t],cls)=>{const S=subject(s),C=S?.chapters.find(x=>x.id===c);return C?el("a",{class:cls,href:`#/${s}/${c}/s${n}`},el("small",{},S.title),el("span",{},`${C.title}：${t}`)):null};
  const span=l=>{const o=[];for(const n of l){const e=o[o.length-1];e&&e[1]===n-1?e[1]=n:o.push([n,n])}return o};
  const groups=r=>{const G=new Map();r.hit.forEach((h,i)=>{if(!h[0])return;const k=h[0][0]+"/"+h[0][1];(G.get(k)||G.set(k,[]).get(k)).push(i+1)});return [...G].sort((a,b)=>b[1].length-a[1].length||a[1][0]-b[1][0])};
  const scan=r=>r.pages.filter(t=>t.replace(/\s/g,"").length<5).length;
  async function list(){
    const msg=el("p",{class:"msg","aria-live":"polite"}),say=(t,e)=>{msg.className="msg"+(e?" err":"");msg.textContent=t};let L=[];try{L=await files()}catch{return [el("h1",{},"我的講義"),el("p",{},"這個瀏覽器不能存檔案（可能是無痕模式），換一般視窗再試。")]}
    const take=async l=>{l=[...l].filter(f=>/\.pdf$/i.test(f.name)||f.type==="application/pdf");if(!l.length){say("請選 PDF 檔。",1);return}inp.disabled=true;drp.classList.add("busy1");let last=null,bad=[];
      for(const f of l)try{last=await add(f,t=>say(`「${f.name}」${t}`))}catch(e){bad.push(`「${f.name}」${e.message}`)}
      inp.disabled=false;drp.classList.remove("busy1");if(!bad.length&&l.length===1){location.hash="#/mine/"+last.id;return}if(location.hash==="#/mine")await route();const m=document.querySelector("main .msg");if(m){m.className="msg"+(bad.length?" err":"");m.textContent=(l.length-bad.length?`已匯入 ${l.length-bad.length} 份。`:"")+(bad.length?"沒有匯入："+bad.join("；")+"。":"")}};
    const inp=el("input",{type:"file",id:"pdf",accept:".pdf,application/pdf",multiple:true,onchange(){take(this.files)}}),drp=el("div",{class:"pdrop"},el("label",{for:"pdf",class:"btn pri"},"選 PDF"),inp,el("span",{class:"mut pcx"},"或把檔案拖到這裡"));
    drp.ondragover=e=>{e.preventDefault();drp.classList.add("over")};drp.ondragleave=()=>drp.classList.remove("over");drp.ondrop=e=>{e.preventDefault();drp.classList.remove("over");if(!inp.disabled)take(e.dataTransfer.files)};
    return [el("p",{class:"mut"},el("a",{href:"#/learn"},"學習")),el("h1",{},"我的講義"),el("p",{},"匯入講義、共筆或考古的 PDF，網站會找出每一頁在講哪一章，再把裡面的選擇題抓出來練。"),el("p",{class:"mut"},"檔案只存在這台裝置，不會上傳，也不會同步到別台。清掉瀏覽器資料就會不見，原檔請留著。"),drp,msg,
      L.length?el("ul",{class:"mplist one"},L.map(r=>{const g=groups(r);return el("li",{},el("a",{href:"#/mine/"+r.id},el("b",{},r.name),el("span",{},g.length?[...new Set(g.map(x=>subject(x[0].split("/")[0])?.title))].slice(0,2).join("、"):"沒有對到章節"),el("small",{},`${r.pages.length} 頁`+(r.q.length?`・${r.q.length} 題`:""))))})):null];
  }
  async function page(id,tab,n){
    const r=await file(id);if(!r)return [el("h1",{},"找不到這份講義"),el("p",{},"可能已經在另一個分頁刪除，或是在別台裝置匯入的。"),el("a",{class:"btn",href:"#/mine"},"我的講義")];
    try{if(!!added(r)!==!!(await inBank(id)).length)await again()}catch{}
    const base="#/mine/"+id,T=[["","對到的章節"],["p","一頁一頁看"],["q",`抓到的題目 ${r.q.length}`],["w","網站沒教的字"]].filter(t=>(t[0]!=="q"||r.q.length)&&(t[0]!=="w"||r.miss.length));
    const head=[el("p",{class:"mut"},el("a",{href:"#/mine"},"我的講義")),el("h1",{class:"mtitle"},r.name),el("div",{class:"tabs chtabs"},T.map(([k,t])=>el("a",{class:"btn",href:k==="p"?`${base}/p/${r.last||1}`:k?base+"/"+k:base,"aria-current":(tab||"")===k?"page":null},t)))];
    return [...head,...(tab==="p"?await view(r,+n||1):tab==="q"?quiz(r):tab==="w"?miss(r):over(r))];
  }
  function over(r){
    const g=groups(r),no=r.hit.map((h,i)=>h[0]?0:i+1).filter(Boolean),pg=l=>span(l).flatMap(([a,b],i)=>[i?"、":"",el("a",{href:`#/mine/${r.id}/p/${a}`},a===b?String(a):`${a}–${b}`)]),sc=scan(r);
    const msg=el("p",{class:"msg","aria-live":"polite"}),sel=el("select",{id:"psub",async onchange(){this.disabled=true;const n={...r,only:this.value,q:r.q.map(x=>({...x}))};
      try{await study(n,t=>{msg.textContent=t});await change(r.id,c=>{c.only=n.only;c.hit=n.hit;c.miss=n.miss;c.v=n.v;c.q.forEach((x,i)=>{x.k=n.q[i].k})});tell1(r.id);if(location.hash==="#/mine/"+r.id)await route()}
      catch(e){if(e.gone)return gone();this.disabled=false;this.value=r.only;msg.className="msg err";msg.textContent="沒有比對完："+e.message}}},el("option",{value:""},"自動判斷"),IX.subjects.filter(s=>s.chapters.some(c=>c.teach)).map(s=>el("option",{value:s.id,selected:r.only===s.id||null},s.title)));
    const del=el("button",{type:"button",async onclick(){
      if(this.dataset.ok!=="1"){let n=0;try{n=(await inBank(r.id)).length}catch{}this.dataset.ok="1";this.textContent=n?"連同題庫裡的題目一起刪，再按一次":"確定刪除，再按一次";return}
      this.disabled=true;try{await drop(r.id)}catch{this.disabled=false;const p=document.querySelector("#delmsg");p.className="msg err";p.textContent="沒有刪完，請再按一次。";await again().catch(()=>{});return}
      await again().catch(()=>{});tell1(r.id);location.hash="#/mine"}},"刪除這份講義");
    return [sc===r.pages.length?el("p",{},"這份整份都是圖片（掃描或拍照），抓不到文字，所以不能比對章節和找題目。還是可以一頁一頁看。"):sc?el("p",{class:"mut"},`有 ${sc} 頁是圖片，抓不到文字，沒有比對。`):null,
      g.length?el("ul",{class:"mplist one"},g.map(([k,l])=>{const [s,c]=k.split("/"),S=subject(s),C=S.chapters.find(x=>x.id===c);return el("li",{class:"mrow"},el("a",{href:"#/"+k},el("b",{},C.title),el("span",{},S.title)),el("p",{class:"mut"},"第 ",pg(l)," 頁"))})):el("p",{},"沒有對到網站的章節。可能是網站還沒有這個主題。"),
      no.length&&g.length?el("p",{class:"mut"},"沒有對到的：第 ",pg(no)," 頁。多半是封面、目錄、圖片，或網站還沒教的內容。"):null,
      el("details",{class:"unit opts"},el("summary",{},el("b",{},"對錯科了？")),el("div",{class:"fld"},el("label",{for:"psub"},"只和這一科比對"),sel),msg),
      el("p",{class:"mut src"},"用文字比對的，少數頁可能放錯。"),el("p",{},del),el("p",{class:"msg",id:"delmsg","aria-live":"polite"})];
  }
  async function view(r,n){
    n=Math.max(1,Math.min(r.pages.length,n));if(r.last!==n){r.last=n;change(r.id,c=>{c.last=n}).catch(e=>e.gone&&gone())}
    const to=i=>`#/mine/${r.id}/p/${i}`,N=r.pages.length,cv=el("canvas",{role:"img","aria-label":`第 ${n} 頁`}),box=el("div",{class:"ppage"},cv),h=r.hit[n-1]||[],q=r.q.filter(x=>x.p===n).length;
    const nav=c=>el("div",{class:"tabs pnav "+c},n>1?el("a",{class:"btn",href:to(n-1),rel:"prev"},"上一頁"):null,el("span",{},`${n} / ${N}`),n<N?el("a",{class:"btn pri",href:to(n+1),rel:"next"},"下一頁"):null);
    (async()=>{try{const d=await doc(r.id),p=await d.getPage(n);await rest();const w=Math.max(280,box.clientWidth||700),v=p.getViewport({scale:1}),k=w/v.width*Math.min(2.5,Math.max(1.5,devicePixelRatio||1)),V=p.getViewport({scale:Math.min(k,4000/Math.max(v.width,v.height))});cv.width=V.width;cv.height=V.height;await p.render({canvas:cv,viewport:V}).promise;cv.dataset.ok="1"}catch(e){if(e.name!=="RenderingCancelledException")box.replaceChildren(el("p",{class:"msg err"},"這一頁畫不出來："+e.message))}})();
    return [nav("top"),el("div",{class:"pview"},box,el("aside",{},el("h2",{},"這一頁在講"),h.length?el("div",{class:"psec"},h.map(x=>secA(x))):el("p",{class:"mut"},r.pages[n-1].length<5?"這一頁是圖片，抓不到文字。":"沒有對到網站的章節。"),q?el("p",{},el("a",{href:`#/mine/${r.id}/q`},`這一頁有 ${q} 題選擇題`)):null,
      r.pages[n-1].length>4?el("details",{class:"unit"},el("summary",{},el("b",{},"這一頁的文字")),el("pre",{class:"ptext"},r.pages[n-1])):null)),nav("bot")];
  }
  const added=r=>packs.find(p=>ours(p,r.id));
  /* 這一頁還開著，講義卻被別的分頁刪了 */
  const gone=()=>{main.replaceChildren(el("h1",{},"找不到這份講義"),el("p",{class:"msg err"},GONE),el("a",{class:"btn",href:"#/mine"},"我的講義"));again().catch(()=>{})};
  function quiz(r){
    const msg=el("p",{class:"msg","aria-live":"polite"}),had=added(r),main=groups(r)[0]?.[0],ready=()=>r.q.filter(x=>x.a.length&&!x.off).length,btn=el("button",{type:"button",class:"pri",onclick:save1}),cnt=()=>{const n=ready();btn.textContent=had?`更新題庫（${n} 題）`:`加入題庫（${n} 題）`;btn.disabled=!n};cnt();
    async function save1(){
      /* 用資料庫裡現在的答案，別的分頁可能改過 */
      const now=await file(r.id).catch(()=>null);if(!now)return gone();const by={},ids=new Set;for(const x of now.q){let i=`my-${r.id}-${x.p}-${x.n}`;while(ids.has(i))i+="b";ids.add(i);x.id=i}
      for(const x of now.q)if(x.a.length&&!x.off){const k=x.k||main;if(!k)continue;(by[k]||=[]).push(x)}
      if(!Object.keys(by).length){msg.className="msg err";msg.textContent="沒有對到章節，不知道要放哪一科。先到「對到的章節」選科目。";return}
      const p={name:packName(r),chapters:Object.entries(by).map(([k,l])=>({subject:k.split("/")[0],id:k.split("/")[1],questions:l.map(x=>({id:x.id,stem:x.s,options:x.o,answer:x.a.length>1?x.a:x.a[0],explain:x.e||"這題是從你匯入的 PDF 抓出來的，沒有附詳解。",source:"我的講義",note:`「${r.name}」第 ${x.p} 頁第 ${x.n} 題`}))}))};
      const e=checkPack(p);if(e){msg.className="msg err";msg.textContent="沒有加入："+e;return}
      /* 先確定講義還在，寫完再看一次：別的分頁可能剛好在這中間刪掉 */
      try{await change(r.id,()=>{});await tx("readwrite",s=>s.put(p));if(!await file(r.id)){await unbank(r.id);return gone()}await again();tell1(r.id);await route();const m=document.querySelector("main .msg");if(m)m.textContent="已加入。這些題目也會出現在各章的「做題」裡。"}catch(e){if(e.gone)return gone();msg.className="msg err";msg.textContent="瀏覽器存不下。"}
    }
    const noa=r.q.filter(x=>!x.a.length).length;
    return [el("p",{},`找到 ${r.q.length} 題。`+(noa?`其中 ${noa} 題沒有抓到答案，點選項就能補上。`:"每題都有抓到答案，加入前請大概看一下。")),el("div",{class:"tabs"},btn,had?el("button",{type:"button",async onclick(){const l=[];for(const c of had.chapters){const d=await chapter(c.subject,c.id),s=new Set(c.questions.map(q=>q.id));l.push(...d.qs.filter(q=>s.has(q.id)))}goRun(byNeed(l).slice(0,20).map(q=>({q})),{title:r.name,back:[`#/mine/${r.id}/q`,"回這份講義"]})}},"開始練"):null,had?el("button",{type:"button",async onclick(){await unbank(r.id);await again();tell1(r.id);await route()}},"從題庫拿掉"):null),msg,
      el("ol",{class:"pq"},r.q.map((x,i)=>{const li=el("li",{class:x.off?"off":null}),draw=()=>li.replaceChildren(el("p",{class:"stem"},x.s),el("div",{class:"popt",role:"group","aria-label":"答案"},x.o.map((o,i)=>el("button",{type:"button","aria-pressed":String(x.a.includes(i)),onclick(){const on=x.a.includes(i);x.a=x.m?(on?x.a.filter(j=>j!==i):[...x.a,i].sort()):on&&x.a.length===1?[]:[i];x.u=1;x.t=0;delete x.c;save2()}},el("span",{class:"ltr"},"ABCDE"[i]),el("span",{},o)))),el("p",{class:"mut"},el("a",{href:`#/mine/${r.id}/p/${x.p}`},`第 ${x.p} 頁`),`・第 ${x.n} 題・`+(x.a.length?"答案 "+x.a.map(i=>"ABCDE"[i]).join("、")+(x.c?"（答案表），詳解寫 "+x.c+"，自己確認一下":x.t===1?"（從答案表對到）":x.t?"（從詳解對到）":""):"還沒有答案")+"・",el("button",{type:"button",class:"lnk",onclick(){x.m=!x.m;if(!x.m&&x.a.length>1){x.a=[];x.u=1;x.t=0;delete x.c}save2()}},x.m?"改成單選":"改成複選"),"・",el("button",{type:"button",class:"lnk",onclick(){x.off=!x.off;li.classList.toggle("off",!!x.off);save2()}},x.off?"放回來":"這題不要"))),save2=()=>{draw();cnt();change(r.id,c=>{c.q[i]={...c.q[i],a:x.a,m:x.m,u:x.u,t:x.t,c:x.c,off:x.off}}).catch(e=>{if(e.gone)gone();else{msg.className="msg err";msg.textContent="剛剛的修改沒有存進去，瀏覽器可能沒有空間。"}})};draw();return li}))];
  }
  function miss(r){return [el("p",{},"這些英文字在這份講義出現兩頁以上，網站的課文、重點和題目都沒有。可能是網站還沒教的內容，也可能只是人名或圖片出處。"),el("ul",{class:"pmiss"},r.miss.map(([w,n])=>el("li",{},w,el("small",{},`${n} 頁`))))]}
  return{list,page,files,ask,match,words};
})();
