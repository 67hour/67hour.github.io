"use strict";
/* 讀到哪裡、畫重點和筆記、自己說一遍。三個都存在學習紀錄裡，會跟著帳號同步：
   S.rd[科/章]={n 最後停在第幾節, i 畫面上第幾節, N 共幾節, t 時間, s:{節:讀完的時間}}
   S.rt[那天零點]={這台的代號:當天真的在讀課文的秒數}
   S.nt[代號]={k 科/章 或題目代號, n 第幾節, q 畫起來的原文, p 前面幾個字, x 筆記, t 建立, up 最後修改, gone 已刪}
   S.rc[科/章/s節]=[時間, 說到幾點, 共幾點] */

/* ---------- 一節課文的文字 ---------- */
const Sec=(()=>{
  const SKIP=".secbar,.pastqs,.route,svg,.drw,button:not(.gl),small,.ntnum";
  const num=h=>+(h.dataset.n||0);
  /* 從這一節的標題到下一個標題之間的文字。n=0 是第一個標題以前 */
  function build(art,n){
    const hs=[...art.querySelectorAll(":scope>h2")],h=n?hs.find(x=>num(x)===n):null;if(n&&!h)return null;const L=[];let T="";
    for(let e=h||art.firstElementChild;e&&!(e.tagName==="H2"&&e!==h);e=e.nextElementSibling){
      const w=document.createTreeWalker(e,NodeFilter.SHOW_TEXT,{acceptNode:x=>x.parentElement.closest(SKIP)?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT});
      for(let x;(x=w.nextNode());){L.push([x,T.length]);T+=x.data}}
    return {T,L,h};
  }
  const of=node=>{let e=node.nodeType===1?node:node.parentElement;const a=e?.closest("article.teach");if(!a)return null;while(e.parentElement!==a)e=e.parentElement;while(e&&e.tagName!=="H2")e=e.previousElementSibling;return [a,e?num(e):0]};
  return{build,of,num};
})();

/* ---------- 接著讀 ---------- */
const Read=(()=>{
  /* 這台瀏覽器的代號：亂數，只用來把兩台各自讀的時間分開加，和人、機型無關 */
  const make=()=>{const r=Math.random().toString(36).slice(2,8)||"x";try{const d=localStorage.getItem("bs-dev");if(d)return d;localStorage.setItem("bs-dev",r)}catch{}return r};let DEV=make();
  /* 還原較早的備份，這台的秒數會變少，但雲端還是舊的大數字，合併時新讀的就被蓋掉。換一個代號重新累計，兩邊相加就不會少 */
  const anew=()=>{try{localStorage.removeItem("bs-dev")}catch{}DEV=make()};addEventListener("storage",e=>{if(e.key==="bs-dev"&&e.newValue)DEV=e.newValue});
  const time=(d=today())=>Object.values(S.rt?.[d]||{}).reduce((a,x)=>a+x,0);
  const MIN=480;/* 中文課文一分鐘大約讀幾個字，只用來估時間 */
  const len=(d,n)=>(d.teach.split(/^## /m)[n]||"").replace(/^::(real|img|svg|q|draw|fig|pic) .*$/gm,"").replace(/[#*|:\s-]/g,"").length;
  const secs=d=>d.lite?d.s.map(([t,len],i)=>({n:i+1,t,len})):d.teach.split(/^## /m).slice(1).map((b,i)=>({n:i+1,t:plain(b.split("\n")[0].replace(/^\d+\. /,"")),len:len(d,i+1)}));
  /* 還要幾分鐘：扣掉讀完的節。和原本「約幾分」用同一個算法 */
  const left=(k,d)=>{const all=Math.max(6,Math.round((d.lite?d.teach:d.teach.length)/200)),l=secs(d),sum=l.reduce((a,x)=>a+x.len,0)||1,s=S.rd?.[k]?.s||{};return Math.max(1,Math.round(all*l.filter(x=>!s[x.n]).reduce((a,x)=>a+x.len,0)/sum))};
  const where=(k,d)=>{const r=S.rd?.[k];if(!r||S.step[k]?.teach)return null;const x=secs(d).find(y=>y.n===r.n),done=Object.keys(r.s||{}).length;return x&&(r.i>1||done)?{...r,title:x.t,done,left:left(k,d)}:null};
  /* 最近讀到一半的那一章 */
  async function last(sid,cs){
    const l=Object.entries(S.rd||{}).filter(([k,r])=>(!sid||k.startsWith(sid+"/")&&cs.some(c=>c.id===k.split("/")[1]))&&!S.step[k]?.teach&&(r.i>1||Object.keys(r.s||{}).length)&&Date.now()-r.t<30*DAY&&(sid||onNow(k))).sort((a,b)=>b[1].t-a[1].t);
    for(const [k] of l.slice(0,3)){const [a,b]=k.split("/"),s=subject(a),c=s?.chapters.find(x=>x.id===b);if(!c)continue;const d=await lite(a,b).catch(()=>null);const w=d?.teach&&where(k,d);if(w)return {k,sub:s,ch:c,n:w.n,i:w.i,N:w.N,t:w.t,title:w.title,done:w.done,left:w.left}}
    return null;
  }
  const bar=(k,d)=>{const w=where(k,d);return w&&w.i>1?el("p",{class:"resume"},el("span",{},`上次讀到第 ${w.i} 節「${w.title}」`),el("a",{class:"btn",href:`#/${k}/s${w.n}`},"接著讀")):null};
  /* 看課文的時候才計時：分頁在前面、九十秒內有動過。一節要真的停留過才算讀完，很快滑過去不算 */
  function track(art,hs,li,k){
    const dwell={},need=hs.map(h=>Math.max(4,(Sec.build(art,Sec.num(h))?.T.length||200)/MIN*60*.25));let act=Date.now(),tick=0,dirty=false;const alive=()=>{act=Date.now()},EV=["scroll","pointerdown","pointermove","keydown","touchmove"];EV.forEach(e=>addEventListener(e,alive,{passive:true}));
    const done=i=>{const r=S.rd?.[k];li[i]?.classList.toggle("rd",!!r?.s?.[Sec.num(hs[i])])};hs.forEach((_,i)=>done(i));
    const cur=()=>{let i=-1;hs.forEach((h,j)=>{if(h.getBoundingClientRect().top<innerHeight*.32)i=j});return i},end=i=>{const b=hs[i+1]?hs[i+1].getBoundingClientRect().top:art.getBoundingClientRect().bottom;return b<innerHeight*.98};
    const stop=()=>{clearInterval(T);EV.forEach(e=>removeEventListener(e,alive));document.removeEventListener("visibilitychange",hide);removeEventListener("pagehide",flush);flush()};
    const flush=()=>{if(dirty){dirty=false;save()}},hide=()=>{if(document.hidden)flush()};
    const T=setInterval(()=>{
      if(!art.isConnected){stop();return}if(document.hidden||Date.now()-act>9e4)return;
      const i=cur();if(i<0)return;
      /* 已經捲到課文下面（知識地圖、來源）就不是在讀 */
      const past=art.getBoundingClientRect().bottom<innerHeight*.25;if(past&&(!(dwell[i]>=need[i])||S.rd?.[k]?.s?.[Sec.num(hs[i])]))return;
      if(!past){dwell[i]=(dwell[i]||0)+1;const t=(S.rt||={})[today()]||={};t[DEV]=(t[DEV]||0)+1}dirty=true;
      const n=Sec.num(hs[i]),r=(S.rd||={})[k]||={n,i:i+1,N:hs.length,t:Date.now(),s:{}};
      if(!past&&dwell[i]>=3){r.n=n;r.i=i+1;r.N=hs.length;r.t=Date.now()}
      for(const j of [i-1,i])if(j>=0&&!r.s[Sec.num(hs[j])]&&dwell[j]>=need[j]&&(j<i||end(j))){r.s[Sec.num(hs[j])]=Date.now();done(j)}
      /* 先存在這台，離開這一頁或滿兩分鐘才一起上傳 */
      if(++tick%10===0)put();if(tick%120===0)flush()},1e3);
    document.addEventListener("visibilitychange",hide);addEventListener("pagehide",flush);
  }
  /* 考試範圍還沒讀的課文，照剩下的天數，每天大約幾分鐘 */
  async function pace(){
    const x=nextExam();if(!x)return null;const days=dleft(x.at);if(days<1)return null;
    const L=x.est?[{sid:x.est.sid,ch:x.est.ch}]:(x.scope||[]);if(!L.length)return null;let m=0,n=0;
    for(const y of L){const s=subject(y.sid);if(!s)return null;for(const c of chapters(s).filter(c=>c.ready&&!c.nat&&c.notes!==false&&(!y.ch?.length||y.ch.includes(c.id)))){const d=await lite(s.id,c.id),k=s.id+"/"+c.id;if(!d.teach||S.step[k]?.teach)continue;n++;m+=left(k,d)}}
    return {n,m,days,per:Math.max(1,Math.ceil(m/days))};
  }
  return{track,time,anew,bar,last,where,left,pace,secs};
})();

/* ---------- 畫重點和筆記 ---------- */
const Notes=(()=>{
  let want=null,pend=null;
  const all=()=>Object.entries(S.nt||{}).filter(([,x])=>!x.gone).map(([id,x])=>({id,...x})),isQ=x=>x.k.split("/").length>2,of=k=>all().filter(x=>x.k===k);
  const newId=()=>"n"+Date.now().toString(36)+Math.floor(Math.random()*46656).toString(36).padStart(3,"0");
  const set=(id,x)=>{(S.nt||={})[id]={...S.nt?.[id],...x,up:Date.now()};save()},del=id=>{S.nt[id]={gone:1,up:Date.now()};save()};
  const unwrap=id=>document.querySelectorAll(`mark.hl[data-n="${id}"]`).forEach(m=>{const p=m.parentNode;m.replaceWith(...m.childNodes);p.normalize()});
  function wrap(art,x){
    const b=Sec.build(art,x.n);if(!b)return false;let at=-1;
    for(let i=b.T.indexOf(x.q);i>=0;i=b.T.indexOf(x.q,i+1)){if(at<0)at=i;if(b.T.slice(Math.max(0,i-x.p.length),i)===x.p){at=i;break}}
    if(at<0)return false;const z=at+x.q.length;
    for(const [n,s] of b.L){const a=Math.max(at,s),e=Math.min(z,s+n.data.length);if(a>=e)continue;const m=el("mark",{class:"hl"+(x.x?" has":""),"data-n":x.id}),gl=n.parentElement.closest(".gl");/* 名詞按鈕整顆包起來，裡面不切開 */if(gl){if(gl.parentElement.closest(`mark.hl[data-n="${x.id}"]`))continue;gl.replaceWith(m);m.append(gl);continue}let t=n;if(a>s)t=t.splitText(a-s);if(e-a<t.data.length)t.splitText(e-a);if(!t.data.trim())continue;t.replaceWith(m);m.append(t)}
    return true;
  }
  const paint=(art,k)=>{for(const x of of(k))wrap(art,x);if(want)land(art,k)};
  /* 從筆記或搜尋來的：捲到畫的那一句。want 只用一次，開到別章就不算 */
  function land(art,k){
    const id=want,x=S.nt?.[id];want=null;if(!x||x.gone||x.k!==k||!x.q)return;
    setTimeout(()=>{const l=[...art.querySelectorAll(`mark.hl[data-n="${id}"]`)];
      /* 課文改過，原句不在了：停在那一節，把當時畫的句子放在上面 */
      if(!l.length){art.querySelector(".ntlost")?.remove();const h=art.querySelector(`:scope>h2[data-n="${x.n}"]`),p=el("p",{class:"ntlost",role:"status"},"課文更新過，這一節找不到你畫的這一句：",el("q",{},x.q.length>80?x.q.slice(0,80)+"…":x.q));h?h.after(p):art.prepend(p);p.scrollIntoView({block:"center"});return}
      l[0].closest("details")?.setAttribute("open","");l[0].scrollIntoView({block:"center"});l.forEach(y=>{y.classList.remove("landed");void y.offsetWidth;y.classList.add("landed")})},260);
  }
  /* 選起來的字 → 第幾節的哪一段 */
  function pick(){
    const g=getSelection();if(!g||g.isCollapsed||!g.rangeCount)return null;const r=g.getRangeAt(0),a=Sec.of(r.startContainer);if(!a)return null;const b=Sec.build(a[0],a[1]);if(!b)return null;let s=-1,e=-1;
    for(const [n,o] of b.L){if(!r.intersectsNode(n))continue;const i=n===r.startContainer?r.startOffset:0,j=n===r.endContainer?r.endOffset:n.data.length;if(j<=i)continue;if(s<0)s=o+i;e=o+j}
    if(s<0)return null;while(s<e&&/\s/.test(b.T[s]))s++;while(e>s&&/\s/.test(b.T[e-1]))e--;if(e-s<2)return null;if(e-s>600)e=s+600;
    return {art:a[0],n:a[1],q:b.T.slice(s,e),p:b.T.slice(Math.max(0,s-16),s)};
  }
  const tip=el("div",{class:"hltip",role:"toolbar","aria-label":"選起來的字",hidden:true});
  const chap=()=>{const [a,b]=location.hash.replace(/^#\/?/,"").split("/");return a+"/"+b};
  const make=note=>{const x=pend;pend=null;tip.hidden=true;if(!x)return;const k=chap(),same=of(k).find(y=>y.n===x.n&&y.q===x.q&&y.p===x.p),id=same?.id||newId();if(!same){set(id,{k,n:x.n,q:x.q,p:x.p,x:"",t:Date.now()});wrap(x.art,{id,...S.nt[id]})}getSelection()?.removeAllRanges();if(note)edit(id);foot()};
  tip.append(el("button",{type:"button",onclick:()=>make(false)},"畫重點"),el("button",{type:"button",onclick:()=>make(true)},"寫筆記"));
  /* 按工具列時，選起來的字不能跑掉 */
  tip.addEventListener("pointerdown",e=>e.preventDefault());tip.addEventListener("mousedown",e=>e.preventDefault());
  let tm=0;document.addEventListener("selectionchange",()=>{clearTimeout(tm);tm=setTimeout(()=>{
    const x=document.querySelector("article.teach")?pick():null;if(!x){if(!tip.contains(document.activeElement)){tip.hidden=true;pend=null}return}
    pend=x;if(!tip.isConnected)document.body.append(tip);tip.hidden=false;place()},180)});
  /* 電腦放在選字上方；手機放在畫面下面，不和系統的選字選單疊在一起 */
  const fine=matchMedia("(pointer:fine)"),place=()=>{const g=getSelection();if(!fine.matches||!g.rangeCount){tip.style.cssText="";return}const r=g.getRangeAt(0).getBoundingClientRect(),w=tip.offsetWidth,h=tip.offsetHeight,y=r.top>h+70?r.top-h-8:r.bottom+8;tip.style.cssText=`transform:none;bottom:auto;left:${Math.max(8,Math.min(innerWidth-w-8,r.left+r.width/2-w/2))}px;top:${Math.max(70,Math.min(innerHeight-h-90,y))}px`};
  addEventListener("hashchange",()=>{tip.hidden=true;pend=null});
  addEventListener("scroll",()=>{if(!tip.hidden)place()},{passive:true});
  addEventListener("click",e=>{const m=e.target.closest?.("mark.hl");if(m&&!e.target.closest(".gl,a,summary")&&getSelection()?.isCollapsed!==false)edit(m.dataset.n)});
  addEventListener("keydown",e=>{const m=e.target;if((e.key==="Enter"||e.key===" ")&&m.matches?.("mark.hl")){e.preventDefault();edit(m.dataset.n)}});
  /* 寫筆記。關掉就存，不用另外按 */
  function edit(id,after,fresh){
    const x=S.nt?.[id];if(!x||x.gone)return;const ta=el("textarea",{id:"nta",rows:"5",maxlength:"2000",placeholder:"用自己的話寫。為什麼、怎麼記、老師說了什麼…"});ta.value=x.x||"";let gone=false;
    const d=el("dialog",{class:"ntd","aria-label":"筆記"},x.q?el("blockquote",{},x.q.length>160?x.q.slice(0,160)+"…":x.q):null,el("label",{for:"nta"},"筆記"),ta,
      el("div",{class:"tabs"},el("button",{type:"button",class:"pri",onclick:()=>d.close()},"完成"),el("button",{type:"button",onclick(){if(this.dataset.ok!=="1"){this.dataset.ok="1";this.textContent="確定拿掉，再按一次";return}gone=true;d.close()}},isQ(x)?"刪掉筆記":"拿掉重點和筆記")));
    d.onclick=e=>{if(e.target===d)d.close()};
    d.onclose=()=>{const v=ta.value.trim(),now=S.nt[id];d.remove();if(now?.gone&&!gone)return after?.();if(isQ(x)&&!v&&!gone&&fresh){delete S.nt[id]}else if(gone||isQ(x)&&!v){if(!now?.gone)del(id);unwrap(id)}else if(v!==(x.x||"")){set(id,{x:v});document.querySelectorAll(`mark.hl[data-n="${id}"]`).forEach(m=>m.classList.toggle("has",!!v))}foot();after?.()};
    document.body.append(d);d.showModal();if(!matchMedia("(pointer:coarse)").matches||!x.q||!x.x)ta.focus();
  }
  /* 課文最後：這章有幾個重點 */
  const foot=(e=document.querySelector(".ntfoot"))=>{if(!e)return;const k=e.dataset.k,n=of(k).length;e.replaceChildren(n?el("a",{class:"lnk",href:"#/notes/"+k},`這一章的重點和筆記 ${n} 個`):el("span",{class:"mut"},"選起課文裡的字，就能畫重點、寫筆記。"))};
  const footer=k=>{const e=el("p",{class:"ntfoot","data-k":k});foot(e);return e};
  /* 題目的筆記：作答後才出現 */
  function line(x){
    const box=el("div",{class:"qnote"}),draw=()=>{const n=all().find(y=>y.k===x.key);box.replaceChildren(...(n?[el("p",{},el("b",{},"我的筆記"),el("span",{class:"pre"},n.x)),el("button",{type:"button",class:"lnk",onclick:()=>edit(n.id,draw)},"改筆記")]:[el("button",{type:"button",class:"lnk",onclick(){const id=newId();(S.nt||={})[id]={k:x.key,n:0,q:"",p:"",x:"",t:Date.now(),up:Date.now()};edit(id,draw,1)}},"寫筆記")]))};draw();return box;
  }
  const title=x=>{const [a,b]=x.k.split("/"),s=subject(a),c=s&&chapters(s).find(y=>y.id===b);return [s,c]};
  /* 已經在那一頁的話，網址不變就不會重新整理頁面，要自己捲過去 */
  const go=x=>()=>{want=x.id;const a=document.querySelector("article.teach");if(a&&!isQ(x)&&location.hash===href(x))land(a,x.k)};
  const href=x=>isQ(x)?"#/find/one/"+encodeURIComponent(x.k):`#/${x.k}${x.n?"/s"+x.n:""}`;
  async function stem(x){const [a,b]=x.k.split("/");try{const q=(await chapter(a,b)).all.find(q=>q.key===x.k);return q?(q.zh||q.stem):""}catch{return ""}}
  async function page(a,b){
    const only=a&&b?a+"/"+b:"",L=all().filter(x=>title(x)[0]&&(!only||x.k===only||x.k.startsWith(only+"/")));
    const head=[el("p",{class:"mut"},el("a",{href:only?"#/"+only:"#/learn"},only?title({k:only})[1]?.title||"回課文":"學習")),el("h1",{},only?"這一章的筆記":"我的筆記")];
    if(!L.length)return [...head,el("p",{},"還沒有筆記。"),el("p",{class:"mut"},"讀課文時選起一段字，下面會出現「畫重點」和「寫筆記」。做完題目，在詳解下面也可以寫。"),only?el("p",{},el("a",{class:"lnk",href:"#/notes"},"看全部的筆記")):null];
    const S1=Object.fromEntries(await Promise.all(L.filter(isQ).map(async x=>[x.id,await stem(x)])));
    const kw=el("input",{type:"search",id:"nk",placeholder:"找筆記",autocomplete:"off",oninput:()=>draw()}),box=el("div"),msg=el("p",{class:"msg","aria-live":"polite"}),show=()=>{const w=kw.value.trim().toLowerCase();return L.filter(x=>S.nt[x.id]&&!S.nt[x.id].gone&&(!w||(x.q+" "+S.nt[x.id].x+" "+(S1[x.id]||"")).toLowerCase().includes(w)))};
    const order=l=>l.sort((x,y)=>isQ(x)-isQ(y)||x.n-y.n||x.t-y.t);
    function draw(){
      const g=new Map();for(const x of show()){const k=x.k.split("/").slice(0,2).join("/");(g.get(k)||g.set(k,[]).get(k)).push(x)}
      const ks=[...g.keys()].sort((p,q)=>IX.subjects.findIndex(s=>s.id===p.split("/")[0])-IX.subjects.findIndex(s=>s.id===q.split("/")[0])||p.localeCompare(q));
      box.replaceChildren(...(ks.length?ks.map(k=>{const [s,c]=title({k});return el("section",{class:"ntg"},el("h2",{},el("small",{},s.title),c?.title||""),el("ul",{class:"ntl"},order(g.get(k)).map(x=>{const n=S.nt[x.id];return el("li",{},x.q?el("blockquote",{},el("mark",{class:"hl"},x.q)):el("p",{class:"qs"},el("small",{},"題目"),S1[x.id]||"這一題已經不在題庫裡"),n.x?el("p",{class:"pre"},n.x):null,el("p",{class:"ntb"},el("a",{class:"lnk",href:href(x),onclick:go(x)},x.q?"回課文這一句":"看這一題"),el("button",{type:"button",class:"lnk",onclick:()=>edit(x.id,draw)},n.x?"改筆記":"寫筆記")))})))}):[el("p",{},"找不到，換個字試試。")]));
    }
    const text=()=>{const g=new Map();for(const x of order(show())){const [s,c]=title(x),h=`${s.title}｜${c?.title||""}`;(g.get(h)||g.set(h,[]).get(h)).push((x.q?"「"+x.q+"」":"題目："+(S1[x.id]||""))+(S.nt[x.id].x?"\n　"+S.nt[x.id].x.replace(/\n/g,"\n　"):""))}return [...g].map(([h,l])=>h+"\n\n"+l.join("\n\n")).join("\n\n\n")};
    draw();return [...head,el("p",{class:"mut"},`${L.length} 個。登入後會同步到你的其他裝置，其他使用者看不到。`),L.length>6?el("div",{class:"fld"},el("label",{for:"nk",class:"sr"},"找筆記"),kw):null,box,
      el("div",{class:"tabs"},el("button",{type:"button",async onclick(){try{await navigator.clipboard.writeText(text());msg.className="msg";msg.textContent="已複製，可以貼到別的地方。"}catch{msg.className="msg err";msg.textContent="瀏覽器不讓複製，可以改用列印。"}}},"複製全部文字"),el("button",{type:"button",onclick:()=>print()},"列印"),only?el("a",{class:"btn",href:"#/notes"},"全部的筆記"):null),msg];
  }
  /* 搜尋用 */
  const items=()=>all().filter(x=>title(x)[0]&&(x.q||x.x)).map(x=>{const [s,c]=title(x);return {g:"筆記",b:2,t:x.x||x.q,sub:s.title+" › "+(c?.title||""),k:x.q,u:href(x),note:x}});
  return{paint,line,footer,page,all,items,go,edit,get n(){return all().length}};
})();

/* ---------- 自己說一遍 ---------- */
const Say=(()=>{
  const OUT=/^(想深一層|國考還會問)$|^臨床[：:]/,cl=t=>t.replace(/\[\[[^|\]]*\|?([^\]]*)\]\]/g,"$1").replace(/\[([^\]]*)\]\([^)]*\)/g,"$1").replace(/==/g,"").trim(),cut=(t,c)=>{const i=t.indexOf(c);return i<0?[t.trim(),""]:[t.slice(0,i).trim(),t.slice(i+c.length).trim()]};
  /* 這一節要說得出來的重點。全部取自課文，不另外寫 */
  function points(src){
    const P=[];let hd=[];const row=l=>l.replace(/^\||\|$/g,"").split("|").map(x=>x.trim()),add=(w,t,key)=>{t=cl(t);/* 開場的問句、「分成兩種：」不是重點 */if(/[：:？?]$/.test(t.replace(/\*/g,"")))return;if(t.replace(/\*/g,"").length>=6)P.push({w,t,i:P.length,key})};let tb=0;
    for(const l of src.split("\n").slice(1)){
      const m=/^::(\w+) ?(.*)$/.exec(l);
      if(m){const [,k,x]=m;
        if(k==="vs")for(const p of x.split("||")){const [a,b]=cut(p,"|");add(3,`**${a.replace(/\*\*/g,"")}**：${b.split(";").map(y=>y.trim()).join("；")}`)}
        else if(k==="flow"){const s=x.split(" > ").map(p=>cut(p,"|")[0].replace(/^\d+\. /,""));if(s.length>1)add(3,"順序："+s.join(" → "),s)}
        else if(k==="pts")for(const p of cut(x,"|")[1].split(" || "))add(2,p);
        else if(k==="ask"){const [q,a]=cut(x,"||");add(2,`${q}　${a}`)}
        continue}
      /* 表格：第一格是名稱就寫「名稱：欄名 內容」；左右兩欄各是一類的，欄名都要寫出來，才不會接錯 */
      if(/^\|/.test(l)){if(/^\|[\s|:-]+\|?$/.test(l)){tb=1;continue}const c=row(l);if(!tb){hd=c.map(x=>x.replace(/\*\*/g,""));continue}
        if(c.length<2||!c[0])continue;const v=c.slice(1).map((x,i)=>x&&(hd[i+1]&&(c.length>2||!/\*\*/.test(c[0]))?hd[i+1]+" ":"")+x).filter(Boolean).join("；");
        add(1,c.length>2||/\*\*/.test(c[0])||!hd[0]?`**${c[0].replace(/\*\*/g,"")}**：${v}`:`**${hd[0]}**：${c[0]}；${v}`);continue}tb=0;
      if(/^[>#!]|^依據/.test(l)||!l.trim())continue;
      for(const s of l.replace(/^- /,"").split(/(?<=。)/))if(/\*\*/.test(s))add(3,s);else if(s.length>12)add(.5,s)}
    const ok=P.filter(p=>p.t.length<=150);ok.sort((a,b)=>b.w-a.w||a.i-b.i);return ok.slice(0,7).filter((p,i)=>p.w>=1||i<3).sort((a,b)=>a.i-b.i);
  }
  /* 有沒有說到：看粗體和英文名詞，中英文都算。只是幫忙先勾，可以自己改 */
  const norm=t=>t.toLowerCase().replace(/[₀-₉]/g,x=>"₀₁₂₃₄₅₆₇₈₉".indexOf(x)).replace(/那裡的|這裡的/g,"").replace(/[\s*，。、；：「」（）()→\-–]/g,""),COM=new Set("the and for with from not are was can has have this that into only most more than".split(" "));
  const alias=w=>{const a=[w];if(window.TERM_ZH1===undefined&&typeof TERM_ZH!=="undefined"){window.TERM_ZH1=Object.fromEntries(Object.entries(TERM_ZH).map(([z,e])=>[e.toLowerCase(),z]))}const z=window.TERM_ZH1?.[w.toLowerCase()],e=typeof TERM_ZH!=="undefined"&&TERM_ZH[w];if(z)a.push(z);if(e)a.push(e);return a};
  const keys=p=>{const b=p.key||[...p.t.matchAll(/\*\*(.+?)\*\*/g)].map(m=>m[1]),en=(p.t.match(/[A-Za-z][A-Za-z0-9-]{2,}/g)||[]).filter(w=>!COM.has(w.toLowerCase())),l=b.length?b:en.length?en:[p.t];const r=[...new Set(l.flatMap(x=>x.split(/[、；，:：]/)).map(x=>x.replace(/（.*?）/g,"").trim()).filter(x=>x.length>1))].slice(0,8);/* 粗體只有一個字（左、右、快、慢）時看整句 */return r.length?r:p.t.replace(/\*/g,"").split(/[，；。]/).map(x=>x.trim()).filter(x=>x.length>1)};
  const gram=t=>{const s=[];for(let i=0;i<t.length-1;i++)s.push(t.slice(i,i+2));return s};
  const said=(key,me)=>alias(key).some(k=>{const n=norm(k);if(!n)return false;if(me.includes(n))return true;if(/^[a-z0-9]+$/.test(n)||n.length<4)return false;const g=gram(n);return g.filter(x=>me.includes(x)).length/g.length>=.55});
  /* 「標題：內容；內容」這種：說到標題，或說到三分之一以上的內容 */
  const hit=(p,me)=>{if(me&&me.includes(norm(p.t)))return true;const some=(k,r)=>k.length>0&&k.filter(x=>said(x,me)).length/k.length>=r,m=/^\*\*(.+?)\*\*：(.+)$/.exec(p.t);
    if(m&&!p.key){const h=m[1].split(/[、，：:]/).map(x=>x.replace(/（.*?）/g,"").trim()).filter(x=>norm(x).length>1),b=m[2].replace(/\*/g,"").split(/[；;，、。→]/).map(x=>x.replace(/（.*?）/g,"").trim()).filter((x,i,l)=>norm(x).length>=(l.some(y=>norm(y).length>=3)?3:2));return h.length>0&&h.every(x=>said(x,me))||b.some(x=>norm(x).length>=4&&me.includes(norm(x)))||some(b,.33)}return some(keys(p),.5)};
  const list=d=>d.teach.split(/^## /m).slice(1).map((b,i)=>({n:i+1,t:plain(b.split("\n")[0].replace(/^\d+\. /,"")),b})).filter(x=>!OUT.test(x.t)).map(x=>({...x,p:points(x.b)})).filter(x=>x.p.length>=2);
  const info=key=>{const r=S.rc?.[key];return r?`上次說到 ${r[1]} / ${r[2]} 點`:""};
  /* 課文每一節最後加一個入口 */
  function bars(art,k,d){
    const L=new Set(list(d).map(x=>x.n));for(const h of art.querySelectorAll(":scope>h2")){const n=Sec.num(h);if(!L.has(n))continue;let e=h.nextElementSibling,b=null,last=h;while(e&&e.tagName!=="H2"){if(e.matches(".secbar"))b=e;last=e;e=e.nextElementSibling}
      if(!b){b=el("div",{class:"secbar"});last.after(b)}b.append(el("a",{class:"lnk say",href:`#/say/${k}/${n}`},S.rc?.[`${k}/s${n}`]?"再說一遍":"自己說一遍"))}
  }
  async function page(a,b,n){
    const s=subject(a),c=s&&chapters(s).find(x=>x.id===b);if(!c?.ready)return a?V.none():home();const d=await chapter(a,b);if(!d.teach)return V.none();const L=list(d),x=L.find(y=>y.n===+n),k=a+"/"+b;
    if(!x)return [el("p",{class:"mut"},el("a",{href:"#/"+k},c.title)),el("h1",{},"自己說一遍"),el("p",{},"闔上課文，挑一節，用自己的話說出來，再對照課文的重點。"),el("ul",{class:"rows"},L.map(y=>el("li",{},el("a",{href:`#/say/${k}/${y.n}`},el("b",{},y.t),el("small",{},info(`${k}/s${y.n}`)||`${y.p.length} 個重點`)))))];
    const key=`${k}/s${x.n}`,ta=el("textarea",{id:"say",rows:"7",placeholder:"想到什麼寫什麼，打關鍵字也可以。手機可以按鍵盤上的麥克風用講的。"}),out=el("div"),nx=L[L.indexOf(x)+1];
    const check=()=>{
      const me=norm(ta.value),on=x.p.map(p=>me.length>1&&hit(p,me)),sum=el("p",{class:"saysum","aria-live":"polite"}),keep=()=>{const h=on.filter(Boolean).length;(S.rc||={})[key]=[Date.now(),h,on.length];save();sum.replaceChildren(el("b",{},`說到 ${h} / ${on.length} 點`),h===on.length?"，這一節說得完整了。":h?"。沒說到的，再看一眼就好。":"。先看一次重點，蓋起來再說一遍。")};
      ta.readOnly=true;btn.hidden=true;
      const ul=el("ul",{class:"saypts"},x.p.map((p,i)=>{const b=el("button",{type:"button","aria-pressed":String(on[i]),onclick(){on[i]=!on[i];this.setAttribute("aria-pressed",String(on[i]));keep()}},el("span",{class:"ck","aria-hidden":"true"}),el("span",{},Guide.inl(Terms.fix(p.t,key))));return el("li",{},b)}));
      out.replaceChildren(sum,el("p",{class:"mut"},me.length>1?"照你打的字先勾了，不對就點一下改。":"剛剛有說到的，點一下勾起來。"),ul,el("div",{class:"tabs"},el("a",{class:"btn pri",href:nx?`#/say/${k}/${nx.n}`:"#/"+k},nx?"下一節："+nx.t:"回課文"),el("a",{class:"btn",href:`#/${k}/s${x.n}`},"回去看這一節"),el("button",{type:"button",onclick(){ta.readOnly=false;ta.value="";btn.hidden=false;out.replaceChildren();ta.focus()}},"再說一遍")));keep();sum.scrollIntoView({block:"center",behavior:"smooth"});
    },btn=el("div",{class:"tabs"},el("button",{type:"button",class:"pri",onclick:check},"對照重點"));
    return [el("p",{class:"mut"},el("a",{href:`#/say/${k}`},c.title+"，自己說一遍")),el("h1",{},x.t),el("p",{},`這一節在講什麼？先不要看課文，把記得的說出來。課文有 ${x.p.length} 個重點。`),el("label",{for:"say",class:"sr"},"用自己的話寫"),ta,btn,out];
  }
  /* 沒指定章：上次沒說完整的先，再來是讀過還沒說的 */
  async function home(){
    const old=Object.entries(S.rc||{}).filter(([k,[t,h,n]])=>h<n&&Date.now()-t>12*36e5&&onNow(k)).sort((a,b)=>a[1][0]-b[1][0]).slice(0,6),rd=Object.entries(S.rd||{}).filter(([k])=>onNow(k)).sort((a,b)=>b[1].t-a[1].t),l=[],o=[];
    for(const [k] of old){const [a,b,c]=k.split("/"),d=await chapter(a,b).catch(()=>null),x=d?.teach&&list(d).find(y=>"s"+y.n===c);if(x)o.push([k,x,subject(a).chapters.find(y=>y.id===b)?.title])}
    for(const [k,r] of rd){if(l.length>=8)break;const [a,b]=k.split("/"),d=await chapter(a,b).catch(()=>null);if(!d?.teach)continue;for(const y of list(d))if(r.s?.[y.n]&&!S.rc?.[`${k}/s${y.n}`]&&l.length<8)l.push([`${k}/s${y.n}`,y,subject(a).chapters.find(z=>z.id===b)?.title])}
    const ul=L=>el("ul",{class:"rows"},L.map(([k,x,c])=>el("li",{},el("a",{href:"#/say/"+k.replace(/\/s(\d+)$/,"/$1")},el("b",{},x.t),el("small",{},c+(info(k)?"．"+info(k):""))))));
    return [el("p",{class:"mut"},el("a",{href:"#/review"},"複習")),el("h1",{},"自己說一遍"),el("p",{},"闔上課文，用自己的話把一節說出來，再對照課文的重點。講得出來，才是真的懂。"),o.length?el("section",{},el("h2",{},"上次沒說完整"),ul(o)):null,l.length?el("section",{},el("h2",{},"讀過，還沒說過"),ul(l)):null,!o.length&&!l.length?el("p",{},"讀完一節課文，這裡就會出現。也可以在課文每一節的最後按「自己說一遍」。"):null,!o.length&&!l.length?el("a",{class:"btn pri",href:"#/learn"},"去讀課文"):null];
  }
  return{page,bars,list,points,hit,norm,keys};
})();
