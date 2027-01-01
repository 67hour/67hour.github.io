"use strict";
const $=s=>document.querySelector(s), main=$("#main");
const pad2=n=>String(n).padStart(2,"0");
const el=(t,a={},...c)=>{const e=document.createElement(t);for(const k in a){if(k.startsWith("on"))e[k]=a[k];else if(a[k]===true)e.setAttribute(k,"");else if(a[k]!=null&&a[k]!==false)e.setAttribute(k,a[k])}e.append(...c.flat().filter(x=>x!=null));return e};
const DAY=864e5, kbd=k=>el("kbd",{},k);

/* 學習紀錄：存在這台裝置的瀏覽器 */
let S={cards:{},q:{},term:null,saved:0,music:null,cram:null,exam:{},mode:"calm",step:{},theme:"auto",day:{},fav:{},sort:"order",log:[],pf:{},ex:null,exh:[],part:{}};
try{S=Object.assign(S,JSON.parse(localStorage.getItem("bs")||"{}"))}catch{}
let WROTE="";const put=()=>{try{localStorage.setItem("bs",WROTE=JSON.stringify(S))}catch{}};
const save=()=>{put();badge();if(window.IXok)Cloud.later(()=>S,took)};
/* 收藏、猜測、單科考試日期的最後一次動作（正＝加上，負＝拿掉），合併時才知道是刪掉的還是別台還沒有的 */
const last1=(t,k,on)=>{(S.tg||={})[t+":"+k]=on?Date.now():-Date.now()};
/* 雲端合併進來的紀錄：安靜收下，不重畫正在做的題目，也不再觸發一次上傳 */
const took=m=>{S={...S,...m,ex:S.ex,cram:S.cram};put();badge()};
/* 同一台電腦開兩個分頁：另一個分頁存了紀錄就併進來，才不會輪到這頁存檔時把它蓋掉 */
const pull=()=>{let t=null;try{t=localStorage.getItem("bs")}catch{}if(!t||t===WROTE)return;WROTE=t;try{S=Cloud.join(S,JSON.parse(t));badge()}catch{}};
addEventListener("storage",e=>{if(e.key==="bs")pull();else if(e.key===Cloud.LS)Cloud.other();else if(e.key==="bs-ep"&&e.newValue){/* 另一個分頁還原了備份：整份換掉，不能併 */LEAVE=null;try{S={...S,...JSON.parse(localStorage.getItem("bs"))}}catch{}location.reload()}});
addEventListener("pageshow",e=>{if(e.persisted){pull();Cloud.other()}});document.addEventListener("visibilitychange",()=>{if(!document.hidden){pull();Cloud.ready&&Cloud.other()}});
/* 記下這份紀錄已經包含雲端的哪一版（和紀錄存在同一格，不會對不起來） */
const sv=v=>{S._sv=v;put()};
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&window.IXok)Cloud.wake(()=>S,took)});addEventListener("online",()=>window.IXok&&Cloud.wake(()=>S,took));
const today=()=>{const d=new Date();d.setHours(0,0,0,0);return d.getTime()};
/* 複習排程用 ts-fsrs（FSRS 演算法）。設了考試時間時，下次複習不會排到考試之後 */
const midnight=t=>{const d=new Date(t);d.setHours(0,0,0,0);return d.getTime()};
const sched=FSRS.fsrs({enable_fuzz:false,enable_short_term:false,maximum_interval:365});
function plan(key,ok){
  const now=new Date(),o=S.cards[key]?.f,c=o?{...o,due:new Date(o.due),last_review:o.last_review&&new Date(o.last_review)}:FSRS.createEmptyCard(now);
  const f=sched.next(c,now,ok?FSRS.Rating.Good:FSRS.Rating.Again).card,ex=S.exam[key.split("/")[0]];let due=midnight(f.due);
  if(ex>Date.now()&&due>=midnight(ex))due=Math.max(today()+DAY,midnight(ex)-DAY);
  if(ex>Date.now()&&due>=ex)due=today();
  S.cards[key]={f,due};
}
/* q：n 作答次數、f 第一次是否答對、l 最近一次是否答對。again＝同一輪內重做，只更新最近一次 */
function grade(key,ok,again){
  const h=S.q[key];Crowd.note(key,ok,again,!h);if(h){h.n++;h.l=+ok}else S.q[key]={n:1,f:+ok,l:+ok};(S.conf||={})[key]=3;
  const t=today();(S.day[t]||=[0,0])[ok?0:1]++;S.log.push([key,Date.now(),+ok]);if(S.log.length>5000)S.log.splice(0,500);
  if(!again)plan(key,ok);window.Cell?.mark(ok);
}

/* 較大的套件用到才載入 */
const loaded={};
const lib=u=>loaded[u]||=new Promise((ok,no)=>{const e=document.createElement("script");if(window.LAZY?.[u]){e.textContent=window.LAZY[u];document.head.append(e);ok()}else{e.src=u;e.onload=ok;e.onerror=()=>{delete loaded[u];no(Error("讀不到 "+u))};document.head.append(e)}});

/* 私人教材包：存在 IndexedDB，不會上傳 */
const db=()=>new Promise((ok,no)=>{const r=indexedDB.open("bs",1);r.onupgradeneeded=()=>r.result.createObjectStore("packs",{keyPath:"name"});r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const tx=async(m,f)=>{const d=await db();return new Promise((ok,no)=>{const r=f(d.transaction("packs",m).objectStore("packs"));r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})};
let packs=[],IX;
let BASE;
const loadPacks=async()=>{try{packs=await tx("readonly",s=>s.getAll())}catch{packs=[]}
  IX.subjects=[...BASE];packs.forEach(p=>(p.subjects||[]).forEach(s=>{if(!IX.subjects.some(x=>x.id===s.id))IX.subjects.push({en:"",chapters:[],...s})}))};
/* 版本號跟著 app.js?v=，換版時資料也會跟著換 */
const VER=new URL(document.currentScript.src).searchParams.get("v")||"";
const get=async(u,json)=>{if(VER&&u.startsWith("data/"))u+="?v="+VER;let r;for(let i=0;i<3;i++){r=await fetch(u);if(r.status<500&&r.status!==429)break;await new Promise(k=>setTimeout(k,500*(i+1)))}if(!r.ok)throw Error("讀不到 "+u);return json?r.json():r.text()};

/* 期中、期末：章節標 exam，科目標 now（預設看哪一段） */
const partOf=s=>{const c=s.chapters.map(x=>x.exam).filter(Boolean);if(!c.length)return "all";const p=S.part[s.id]??s.now??"all";return p==="all"||c.includes(p)?p:"all"};
const inPart=(s,l,p=partOf(s))=>p==="all"?l:l.filter(c=>!c.exam||c.exam===p);
const byPart=(a,b)=>["期中","期末","國考"].indexOf(a)-["期中","期末","國考"].indexOf(b);
const parts=s=>{const e=[...new Set(s.chapters.map(c=>c.exam).filter(Boolean))].sort(byPart);return e.length?el("div",{class:"seg3",role:"group","aria-label":"考試範圍"},[...e,"all"].map(p=>el("button",{type:"button","aria-pressed":String(partOf(s)===p),onclick(){S.part[s.id]=p;save();route()}},p==="all"?"全部":p))):null};
const scope=s=>el("div",{class:"scope"},parts(s),both(s)?natSwitch():null);
/* 國考題要不要混進平時練習和段考衝刺，由使用者決定（S.natq）。只有國考題的科目一律顯示 */
const both=s=>{const l=chapters(s).filter(c=>c.ready);return l.some(c=>c.nat)&&l.some(c=>!c.nat)};
const natOn=s=>!both(s)||!!S.natq,withNat=(s,l)=>natOn(s)?l:l.filter(c=>!c.nat);
const natSwitch=after=>el("label",{class:"sw"},el("input",{type:"checkbox",role:"switch",checked:!!S.natq,onchange(){S.natq=this.checked;save();(after||route)()}}),el("i",{"aria-hidden":"true"}),el("span",{},"加入國考題"));
const cache={};
const subject=id=>IX.subjects.find(s=>s.id===id);
const packed=(s,c)=>packs.flatMap(p=>p.chapters.filter(x=>x.subject===s&&x.id===c));
function chapters(s){
  const l=s.chapters.map(c=>({...c,ready:c.ready||packed(s.id,c.id).length>0}));
  packs.forEach(p=>p.chapters.forEach(x=>{if(x.subject===s.id&&!l.some(c=>c.id===x.id))l.push({id:x.id,title:x.title||x.id,ready:true})}));
  return l;
}
const usable=q=>!q.void&&!q.fig;
/* any：官方公告多個答案都給分，選到其中一個就算對 */
const right=(q,p)=>q.any?p.length===1&&q.ans.includes(p[0]):p.length===q.ans.length&&p.every(x=>q.ans.includes(x));
const isMulti=q=>q.ans.length>1&&!q.any;
const find=async k=>{const [a,b]=k.split("/");return subject(a)?(await chapter(a,b)).all.find(q=>q.key===k):null};
/* 同一章只抓一次；warm 讓同一科的檔案同時下載，不要一個等一個 */
/* 每科只抓一個 all.json（tools/bundle.py 產生） */
const bags={},bag=sid=>bags[sid]||=get("data/"+sid+"/all.json",1).catch(e=>{delete bags[sid];throw e});
const chapter=(sid,cid)=>{const k=sid+"/"+cid;return cache[k]||=load(sid,cid).catch(e=>{delete cache[k];throw e})};
/* 首頁、學習頁、接著讀只問「有哪些步驟、幾節、多長」：用 data/brief.json 就夠，不用等整科下載。自己匯入的教材包不在裡面，照舊抓整章 */
let BR=null;const lite=async(sid,cid)=>{const k=sid+"/"+cid,b=packed(sid,cid).length?null:(await(BR||=get("data/brief.json",1).catch(()=>{BR=null;return null})))?.[k];
  return b?{lite:1,k,st:b.st,teach:b.tl||0,lead:b.lead,s:b.s||[],qs:{length:b.q}}:chapter(sid,cid)};
const warm=(s,l=chapters(s))=>Promise.all(l.filter(c=>c.ready).map(c=>chapter(s.id,c.id)));
async function load(sid,cid){
  const k=sid+"/"+cid;
  const c=subject(sid)?.chapters.find(c=>c.id===cid),B=c?.ready&&!c.nat?await bag(sid):{},part=n=>{if(!(n in B))throw Error("讀不到 "+n);return B[n]};let notes="",qs=[],figs=[],flow=null,teach="",map="";
  /* 各科的「一階國考題」和國考區共用同一批題目，紀錄也共用 */
  if(c?.nat){const all=[],hit=q=>(!c.tags||q.tags.some(t=>c.tags.includes(t)))&&(!c.not||!q.tags.some(t=>c.not.includes(t)));for(const n of await warm(subject("nat-1")))all.push(...n.all.filter(q=>q.b===sid&&hit(q)));return {notes:"",all,qs:all.filter(usable),figs:[],cards:[]}}
  if(c?.ready){
    if(c.notes!==false)notes=part(cid+".notes.txt");qs=part(cid+".questions.json");if(c.flow)flow=part(cid+".flow.json");if(c.teach){teach=part(cid+".teach.txt");map=part(cid+".map.txt")}
    for(const f of c.figures||[]){const j={...part(f+".figure.json"),id:f};if(j.image.endsWith(".svg"))j.svg=part(j.image);else j.image="data/"+sid+"/"+j.image;figs.push(j)}
  }
  const own=packed(sid,cid).filter(p=>p.notes);if(own.length)notes=own.map(p=>p.notes).join("\n\n---\n\n");
  for(const p of packed(sid,cid)){qs=qs.concat(p.questions||[]);figs=figs.concat(p.figures||[])}
  /* 沒有主題標籤的題目，用章節名當主題 */
  const own1=c?.title||cid;qs=qs.map(q=>{q={options:[],...q,tags:q.tags?.length?q.tags:[own1],key:k+"/"+q.id,ans:[].concat(q.answer??[])};return window.Crew?Crew.apply(q):q});
  const occ=occQs(B[cid+".occ.json"]||[],k);
  return {occ,upd:B["~upd"]?.[cid],nat:B["~nat"]?.[cid],notes,flow,teach,map,all:occ.length?qs.concat(occ):qs,qs:qs.filter(usable),figs,cards:cards(k,notes)};
}
/* 認圖題：data/<科目>/<章>.occ.json 放圖和標籤位置，同一張圖的其他標籤當選項。選項順序由題號決定，每次都一樣。
   題目和考古題分開算（不進 qs），但錯題本、收藏、複習都共用 */
const occQs=(F,k)=>F.flatMap(f=>{const all=f.L.flatMap(l=>l[4]).concat(f.m||[]);return f.L.filter(l=>l[5]).map(me=>{
  const id="o"+f.n+(f.v||"")+"-"+me[0],key=k+"/"+id;let s=0;for(const c of key)s=Math.imul(s,31)+c.charCodeAt(0)>>>0;const rnd=()=>(s=Math.imul(s^s>>>15,2246822507)+1013904223>>>0)/2**32;
  const o=f.L.filter(l=>l!==me).map(l=>[rnd(),l]).sort((a,b)=>a[0]-b[0]).slice(0,3).map(x=>x[1]),i=Math.floor(rnd()*(o.length+1));o.splice(i,0,me);
  return {id,key,image:`assets/ax/${f.n}.webp`,occ:{f,b:me[4],all},stem:f.t+"：標「？」的是哪個構造？",en:["Which structure is marked with “?”"],lk:"mx",options:o.map(l=>l[1]),ozh:o.map(l=>l[2]),answer:i,ans:[i],explain:`**${me[1]}**（${me[2]}）。${me[3]}`,why:o.map(l=>l===me?"":l[3]),tags:["認圖"],source:"本站認圖",r:f.r}})});
const allReady=()=>IX.subjects.flatMap(s=>chapters(s).filter(c=>c.ready&&!c.nat).map(c=>({s,c})));
/* 用 Tab 走到按鈕上才算「要按這顆」；滑鼠點過留下的焦點不算，Enter 一律是下一步 */
let TABBED=false;addEventListener("keydown",e=>{if(e.key==="Tab")TABBED=true},true);addEventListener("pointerdown",()=>TABBED=false,true);
const onCtl=e=>TABBED&&!!e.target.closest?.("a,button,summary");
/* 考完的學期：複習、錯題提醒、建議重讀都先收起來，紀錄不動。S.keep 是使用者說還要複習的學期 */
const termOf=id=>window.IXr?IX.terms.find(x=>x.id===id):null,endAt=t=>t?.end?+new Date(t.end+"T00:00"):1/0;
/* 讀過的學期考完了，更早的學期當然也考完了：從自己的紀錄推，不用另外問幾年級 */
const tix=id=>IX.terms.findIndex(x=>x.id===id),passed=id=>Date.now()>=endAt(termOf(id))||IX.terms.some((t,i)=>S.rolled?.[t.id]>1&&tix(id)>=0&&tix(id)<i);
const ended=id=>!!window.IXr&&passed(id)&&!S.keep?.[id];
const onNow=k=>{if(!window.IXr)return true;const id=k.split("/")[0];return !ended(subject(id)?.term)||S.exam[id]>Date.now()};
const due=all=>Object.keys(S.cards).filter(k=>S.cards[k].due<=today()&&(all||onNow(k)));
/* 學期結束後第一次打開：換到下學期，只做一次，之後使用者自己切回去不會再動 */
const before=(a,b,eq)=>!!a&&tix(a)>=0&&(tix(a)<tix(b)||eq&&a===b);
function roll(){
  S.rolled||={};let ch=0;const old=S.rollv!==2;S.rollv=2;for(const t of IX.terms){const of=id=>subject(id)?.term===t.id;if(!t.next||S.rolled[t.id]||Date.now()<endAt(t)||Object.entries(S.exam).some(([k,v])=>of(k)&&v>Date.now()))continue;
    S.rolled[t.id]=S.term===t.id||Object.keys(S.q).some(k=>of(k.split("/")[0]))?Date.now():1;ch=1;if(before(S.term,t.id,1))S.term=t.next;if(of(S.me?.sid))S.me.sid="";if(of(S.sp?.sid))delete S.sp.sid;if(S.focus?.startsWith("s:")&&of(S.focus.slice(2)))delete S.focus}
  /* v50 第一版只換「剛好停在那學期」的人，停在更早學期的在這裡補換一次 */
  if(old)for(const t of IX.terms)if(S.rolled[t.id]>1&&t.next&&before(S.term,t.id)&&!S.keep?.[t.id]){S.term=t.next;ch=1}
  if(old)for(const k of ["me","sp"])if(S[k]?.sid&&ended(subject(S[k].sid)?.term)){S[k].sid="";ch=1}
  if(ch)save();
}
/* 推估的考試：已經填確定日期的就不列。自己加的考試會蓋掉同科最近的那一場 */
const planAt=p=>+new Date(p.d+"T"+(p.h||"08:00"));
function planned(){
  const l=IX.terms.flatMap(t=>(t.plan||[]).map(p=>({...p,at:planAt(p),term:t.id}))).filter(p=>subject(p.sid)),off=new Set();
  for(const x of S.exams||[]){if(x.gone)continue;if(x.est){off.add(x.est);continue}for(const y of x.scope){const c=l.filter(p=>p.sid===y.sid&&Math.abs(p.at-x.at)<14*DAY).sort((a,b)=>Math.abs(a.at-x.at)-Math.abs(b.at-x.at))[0];if(c)off.add(c.id)}}
  return l.filter(p=>!off.has(p.id));
}
const mdw=t=>{const d=new Date(t);return `${d.getMonth()+1}/${d.getDate()}（${"日一二三四五六"[d.getDay()]}）`};
const planDay=p=>p.to?`${mdw(p.at).split("（")[0]}–${mdw(+new Date(p.to+"T08:00")).split("（")[0]} 那週`:mdw(p.at);
const dleft=at=>Math.round((midnight(at)-today())/DAY);
/* 下一場：確定的和推估的一起比，誰先考就是誰 */
function nextExam(){
  const n=today(),a=(S.exams||[]).filter(x=>!x.gone&&x.at>Date.now()&&x.scope.every(y=>subject(y.sid))).map(x=>({t:x.title,at:x.at,scope:x.scope,href:"#/exams"})),b=Object.entries(S.exam).filter(([k,v])=>v>Date.now()&&subject(k)&&!(S.exams||[]).some(x=>!x.gone&&x.scope.some(y=>y.sid===k)&&x.at===v)).map(([k,v])=>({t:subject(k).title,at:v,scope:[{sid:k}],href:"#/exams"}));
  const c=planned().filter(p=>midnight(p.at)>=n).map(p=>({t:p.t,at:p.at,est:p,href:"#/exams"}));return [...a,...b,...c].sort((x,y)=>x.at-y.at)[0];
}
function countdown(pc){
  const x=nextExam();if(!x)return null;const d=dleft(x.at),s=x.est&&termOf(x.est.term)?.start,sd=s?dleft(+new Date(s+"T08:00")):0;
  return el("a",{class:"cdn",href:x.href},el("span",{class:"cdk"},"下一場考試"),el("p",{},d?[el("b",{},(x.est?"約 ":"")+d)," 天"]:el("b",{},"今天")),el("span",{},x.t),el("small",{},(x.est?"推估 "+planDay(x.est):mdw(x.at))+(sd>0?`，${mdw(+new Date(s+"T08:00")).split("（")[0]} 開學`:"")),pc?.n?el("small",{class:"pace"},pc.per<=60?`範圍還有 ${pc.n} 章沒讀，每天約 ${pc.per} 分鐘就讀得完`:`範圍還有 ${pc.n} 章沒讀。時間不多，衝刺模式會先挑重點`):pc?el("small",{class:"pace"},"範圍的課文都讀過了"):null);
}
/* 平時不掛數字，想上來學新東西時才不會先看到欠債。想看可以在複習頁打開 */
function badge(){const e=$("#due");if(e)e.textContent=S.dueN?due().length||"":""}

/* 次方寫成上標（e^β₁、10^(a−b)）；表格裡短短的數字不要從中間斷行 */
const sup=h=>h.replace(/(\be|\d)\^(\((?:[^()<]|\([^()<]*\))*\)|[−-]?[\w.β₀-₉]+)/g,(m,a,b)=>`${a}<sup>${b[0]==="("?b.slice(1,-1):b}</sup>`).replace(/<td>((?:<strong>)?(?:&[lg]t; ?)?[−+\-]?\d[\d.,]*%?(?:<\/strong>)?)<\/td>/g,'<td class="nb">$1</td>');
const html=(h,svg)=>svg?DOMPurify.sanitize(h,{USE_PROFILES:{svg:true}}):sup(DOMPurify.sanitize(h));
function md(t){
  const d=el("div",{class:"md"});
  d.innerHTML=html(marked.parse(t.replace(/==(.+?)==/g,"<mark>$1</mark>")).replace(/【([^】\n]{2,6})】/g,(m,w)=>`<span class="k ${/必背|高頻/.test(w)?"r":/必懂|臨床/.test(w)?"b":""}">${w}</span>`));
  d.querySelectorAll("table").forEach(t=>{const w=el("div",{class:"tw",tabindex:"0",role:"region","aria-label":"表格，可左右捲動"});t.replaceWith(w);w.append(t);rows(t,w)});
  return d;
}
/* 手機上如果英文字會從中間斷開，表格改成一列一塊（欄名寫在前面） */
const RO=window.ResizeObserver&&new ResizeObserver(L=>L.forEach(({target:w})=>{const t=w.firstElementChild;if(!w.clientWidth||!t)return;t.classList.remove("rowt","probe");if(innerWidth>760)return;t.classList.add("probe");const o=t.offsetWidth>w.clientWidth+1;if(o){t.classList.remove("probe");t.classList.add("rowt")}}));
function rows(t,w){const h=[...t.querySelectorAll("thead th")].map(x=>x.textContent.trim());if(!RO||h.length<2)return;t.querySelectorAll("tbody tr").forEach(r=>[...r.cells].forEach((c,i)=>{if(i&&h[i])c.dataset.l=h[i]}));RO.observe(w)}

/* 記憶卡：重點裡標了【】又有 ==遮住的字== 的那一行，自動變成一張卡 */
const hash=t=>{let h=5381;for(const c of t)h=(h*33^c.codePointAt(0))>>>0;return h.toString(36)};
const cards=(k,notes)=>notes.split("\n").filter(l=>/【[^】]+】/.test(l)&&/==.+?==/.test(l)).map(l=>({key:k+"/#"+hash(l),text:l.replace(/^[\s>*-]+/,"")}));

/* 逐題快攻：立刻看答案，錯的隔幾題再出現，直到補對 2 次 */
/* ---------- 題組 ----------
   每一組都有自己的網址 #/run/<id>，存在 S.runs（只存這台裝置）。只記題號和作答狀態，不記內容。
   cur 是剛答完、還在看解析的那一題：離開、重新整理、按返回再回來，都會停在同一題，也不會重複記分 */
const runs=()=>{S.runs||=[];if(S.run){const R=S.run;delete S.run;S.runs.push({bad:[],...R,id:String(R.id),t:R.id})}return S.runs};
const lastRun=()=>runs().filter(x=>!x.done&&x.first.n&&(x.q.some(v=>onNow(v.k))||x.t>Math.max(0,...Object.values(S.rolled||{})))).sort((a,b)=>b.t-a.t)[0];
const keyOf=x=>x.q?x.q.key:x.card.key,runUnit=R=>R.q.concat(R.cur||[]).some(x=>x.k.includes("/#"))?"張":"題";
const runName=l=>{const s=[...new Set(l.map(x=>keyOf(x).split("/")[0]))],c=[...new Set(l.map(x=>keyOf(x).split("/").slice(0,2).join("/")))];return s.length>1?s.length+" 科綜合":subject(s[0]).title+"："+(c.length>1?c.length+" 章綜合":subject(s[0]).chapters.find(y=>y.id===c[0].split("/")[1])?.title||"練習")};
/* 開始做題時記下正在看哪一段：按鈕旁邊的段落（沒有就用畫面最上面的），和它離頂端多遠。回來時對準同一段，圖片晚載入也不會跑掉 */
let HERE=null,SPOT=null,TAP=null;addEventListener("click",e=>TAP=e.target,true);const PARA="h2,h3,p,li,figure,tr,summary",flat=h=>h.replace(/\/s\d+$/,"");
const paras=()=>[...main.querySelectorAll(PARA)].filter(e=>!e.closest("aside,nav,.secbar,.retbar,.chmeta"));
/* 做完題目後，課文裡的題目會多出 ✓ 這類記號，比對時不看 */
const plainT=e=>e.textContent.replace(/[✓✔✗✕×○●\s]/g,"").slice(0,60),folds=()=>[...main.querySelectorAll("details")].filter(e=>!e.closest("aside"));
function reading(){
  if(!HERE||/^#\/(run|go|power)?(\/|$)/.test(HERE))return null;const top=($("header")?.getBoundingClientRect().bottom||0)+4,l=paras(),ty=TAP&&main.contains(TAP)?TAP.getBoundingClientRect().top:0;let i=l.findIndex(e=>{const b=e.getBoundingClientRect();return b.height&&b.bottom>top});if(ty>top)l.forEach((e,j)=>{const b=e.getBoundingClientRect();if(b.height&&b.top<=ty)i=j});
  return{h:HERE,y:Math.round(scrollY),i,t:i<0?"":plainT(l[i]),o:i<0?0:Math.round(l[i].getBoundingClientRect().top),d:folds().flatMap((e,j)=>e.open?[j]:[])};
}
function land(p){
  /* 只展開他原本就展開的，收著的題目不能打開 */
  const F=folds();(p.d||[]).forEach(j=>{if(F[j])F[j].open=true});
  const l=paras(),e=p.t?l[p.i]&&plainT(l[p.i])===p.t?l[p.i]:l.find(x=>plainT(x)===p.t):null;if(!e){scrollTo(0,p.y);return}
  let off=false;const stop=()=>off=true,put=()=>{if(!off&&e.isConnected){const d=Math.round(e.getBoundingClientRect().top-p.o);if(d)scrollBy({top:d,behavior:"instant"})}},ev=["wheel","touchstart","pointerdown","keydown"];
  put();ev.forEach(x=>addEventListener(x,stop,{once:true,passive:true}));[60,160,400,900,1800].forEach(t=>setTimeout(put,t));setTimeout(()=>ev.forEach(x=>removeEventListener(x,stop)),1900);
}
/* 這組題目是從哪一頁開始的，而且要回的就是那一頁，才對準原本的位置 */
const origin=R=>R.at&&R.back&&flat(R.at.h)===flat(R.back[0])?R.at:null;
const backA=(R,cls,name)=>{const p=origin(R);return el("a",{class:(cls||"")+" backa",href:p?p.h:R.back?.[0]||"#/",onclick:()=>{SPOT=p}},name||(p&&/^回(這一節|教材)$/.test(R.back[1])?"回到剛才讀的地方":R.back?.[1]||"回首頁"))};
function newRun(items,o){
  const R={id:Date.now().toString(36)+Math.floor(Math.random()*1296).toString(36),title:o.title||runName(items),back:o.back||["#/","首頁"],note:o.note||"",after:o.after||null,at:reading(),more:o.more||null,total:items.length,fresh:items.filter(x=>x.q&&!S.q[x.q.key]).length,cleared:0,hit:0,miss:0,first:{ok:0,n:0},ms:0,t:Date.now(),bad:[],cur:null,q:items.map(x=>({k:keyOf(x),need:1,flip:x.flip}))};
  S.runs=[...runs().filter(x=>!x.done).sort((a,b)=>b.t-a.t).slice(0,7),R];save();return R.id;
}
/* 章節做題頁的題池：平時全部，衝刺只出考古（沒有考古才出本站練習）。做題頁和「再來一組」要用同一個 */
const chPool=d=>{const p=d.qs.filter(isPast);return S.mode==="calm"||!p.length?d.qs:p};
/* 做完可以原地再來一組：[網址, 幾題, 範圍裡還沒做過的題數] */
const again=(h,qs,n)=>[h,Math.min(n,qs.length),qs.filter(q=>!S.q[q.key]).length];
/* 按鈕用 goRun（會多一筆瀏覽紀錄）；整頁就是一組題目時用 openRun（把網址換成題組的） */
const goRun=(items,o)=>{delete S.ret;location.hash="#/run/"+newRun(items,o)};
const openRun=(items,o)=>{const id=newRun(items,o);history.replaceState(history.state,"","#/run/"+id);return V.run(id)};
/* 沒做過的先，再來答錯過的，最後是答對過的；同一類裡考古優先 */
const rank=q=>!S.q[q.key]?0:S.q[q.key].l===0?1:2,byNeed=l=>shuffle(l).sort((a,b)=>rank(a)-rank(b)||isPast(b)-isPast(a));
/* 每題都對到上課的某一節：r＝[科目/章/s節, 節名]。國考題是用文字比對的，不算進章節統計 */
/* 逐題讀過、確定課文有教的國考科目 */
const natSure=k=>/^nat-1\/(anat|embryo|histo|physio|biochem|path|pharm)\//.test(k);
const secKey=q=>q.r&&!q.key.startsWith("nat-1/")&&/\/s\d+$/.test(q.r[0])?q.r[0]:null;
function secStats(qs){
  const m={};for(const q of qs){const k=secKey(q);if(!k)continue;const x=m[k]||=({k,t:q.r[1],qs:[],past:0,done:0,good:0});x.qs.push(q);x.past+=isPast(q);const h=S.q[q.key];if(h){x.done++;x.good+=h.l}}
  return Object.values(m);
}
const told=x=>x.done?`現在會 ${x.good} / ${x.done}`:"未測";
let LEAVE=null,GOTO=null;
/* 逐題快攻：立刻看答案，錯的隔幾題再出現，直到補對 2 次。o.run 有給就會存檔 */
function drill(items,done,o={}){
  const R=o.run||{total:items.length,cleared:0,hit:0,miss:0,first:{ok:0,n:0},ms:0,bad:[]},box=el("section",{class:"drill"}),q=items.map(x=>({need:1,...x})),t0=Date.now()-(R.ms||0);let cur=o.cur||null;
  const snap=()=>{R.ms=Date.now()-t0;R.t=Date.now();if(!o.run)return;R.q=q.map(x=>({k:keyOf(x),need:x.need,seen:x.seen,flip:x.flip}));const i=runs().findIndex(x=>x.id===R.id);i<0?S.runs.push(R):S.runs[i]=R};
  const back=(it,ok)=>{
    if(it.seen==null){it.seen=ok;R.first.n++;R.first.ok+=ok}
    if(!ok){it.need=2;const k=keyOf(it);R.bad.includes(k)||R.bad.push(k)}else it.need--;
    if(it.need>0)q.splice(Math.min(ok?6:3,q.length),0,it);else R.cleared++;
  };
  let keys=()=>{};
  const onkey=e=>{if(!box.isConnected){removeEventListener("keydown",onkey);return}if(/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||e.metaKey||e.ctrlKey)return;keys(e)};
  addEventListener("keydown",onkey);
  function next(){
    const was=cur;cur=null;if(!was){R.cur=null;snap()}
    if(!was&&!q.length){removeEventListener("keydown",onkey);R.done=1;snap();save();if(o.run){runEnd(R).then(x=>{box.replaceChildren(...x);scrollTo(0,0)});return}
      box.replaceChildren(el("p",{class:"big"},`完成 ${R.total} 項，第一次就對 ${R.first.ok} 項。`),window.Cell?.score(R.first.ok/Math.max(1,R.first.n))||"");done?.(R.first);return}
    if(box.isConnected&&box.getBoundingClientRect().top<0)scrollTo(0,scrollY+box.getBoundingClientRect().top-70);
    const it=was||q.shift(),clock=el("span",{class:"mut"}),score=el("span",{},"");if(!was)save();
    const tick=()=>{const n=Math.floor((Date.now()-t0)/1e3);clock.textContent=Math.floor(n/60)+":"+String(n%60).padStart(2,"0");if(clock.isConnected)setTimeout(tick,1e3)};
    const tally=()=>score.replaceChildren(el("b",{class:"g","aria-label":"答對 "+R.hit},"✓ "+R.hit)," ",el("b",{class:"b","aria-label":"答錯 "+R.miss},"✗ "+R.miss));
    const bar=el("div",{class:"meter"},el("div",{class:"row"},el("span",{class:"mut"},`已過關 ${R.cleared} / ${R.total}`+(it.seen===false&&!was?"，再試一次":"")),el("span",{class:"row"},score,clock)),
      el("div",{class:"segs","aria-hidden":"true"},R.total<=40?Array.from({length:R.total},(_,i)=>el("i",{class:i<R.cleared?"on":i===R.cleared?"now":null})):el("i",{class:"on",style:`flex:0 0 ${R.cleared/R.total*100}%`})));
    tally();setTimeout(tick);
    const out=el("div",{"aria-live":"polite",class:"outp"});
    if(it.card){
      const face=h=>{const d=el("div",{class:"flash md"});d.innerHTML=html(marked.parseInline(Terms.fix(it.card.text,it.card.key).replace(/【([^】]+)】/g,"").replace(/==(.+?)==/g,h)));return d};
      const show=el("button",{class:"pri",onclick:open},"看答案",kbd("空白鍵"));
      box.replaceChildren(bar,face('<span class="hole">？</span>'),el("div",{class:"tabs"},show));
      keys=e=>{if(e.key===" "){e.preventDefault();open()}};
      function open(){
        const rate=ok=>{ok?R.hit++:R.miss++;if(it.seen==null)plan(it.card.key,ok);back(it,ok);next()};
        const g=el("button",{class:"pri",onclick:()=>rate(true)},"記得",kbd("2"));
        box.replaceChildren(bar,face("<mark>$1</mark>"),el("div",{class:"tabs"},el("button",{onclick:()=>rate(false)},"忘了",kbd("1")),g));g.focus();
        keys=e=>{if(e.key==="1")rate(false);if(e.key==="2")rate(true)};
      }
      return;
    }
    const x=it.q,multi=isMulti(x),sel=new Set();
    if(x.accept)return typed(it,x,bar);if(it.flip)return flip(it,x,bar);
    const opts=x.options.map((o,i)=>el("button",{class:"ans","aria-pressed":multi?"false":null,onclick:()=>{if(multi){sel.has(i)?sel.delete(i):sel.add(i);opts[i].setAttribute("aria-pressed",String(sel.has(i)))}else{sel.add(i);check()}}},el("span",{class:"ltr"},"ABCDEFGH"[i]),el("span",{},opt(x,i))));
    const conf=multi?el("button",{class:"pri",onclick:()=>sel.size&&check()},"確認"):null;
    const fav=favBtn(x);
    box.replaceChildren(bar,el("div",{class:"qcard"},el("div",{class:"meta"},x.source?el("span",{class:isPast(x)?"tagp":null},isNat(x)?x.source:isPast(x)?"考古":x.source):null,x.rep?.length?el("span",{class:"tagr"},x.slide?"114 期末考過":`出現 ${x.rep.length+1} 次`):null,(x.tags||[]).slice(0,1).map(t=>el("span",{},t)),fav,zhbtn(x)),
      el("p",{class:"stem"},stem(x)),x.image?PIC(x):"",...opts,conf||"",out));
    keys=e=>{const i=Math.max("1234567".indexOf(e.key),"abcdefg".indexOf(e.key.toLowerCase()));if(i>=0&&opts[i]){e.preventDefault();opts[i].click()}else if(e.key==="Enter"&&multi&&sel.size){e.preventDefault();check()}};
    function check(rest){
      const ok=right(x,[...sel]);
      opts.forEach((b,i)=>{b.disabled=true;b.removeAttribute("aria-pressed");if(x.ans.includes(i))b.classList.add("ok");else if(sel.has(i))b.classList.add("no")});conf?.remove();
      if(!rest){ok?R.hit++:R.miss++;tally();grade(x.key,ok,it.seen!=null);if(S.guess?.[x.key]){delete S.guess[x.key];last1("guess",x.key,0)}back(it,ok);R.cur={k:x.key,pick:[...sel],need:it.need,seen:it.seen};snap();save()}
      const n=el("button",{class:"pri",onclick:next},q.length?"下一題":"看結果",kbd("Enter"));
      out.replaceChildren(explain(x,ok,false,[...sel],0,it.need>0?(ok?"再答對一次就過關。":"隔幾題會再出現，補對兩次才過關。"):""),favbar(x,ok),el("div",{class:"qends"},Notes.line(x),report(x),Crowd.line(x)||""),rest?"":window.Cell?.side(ok,x.key)||"",el("div",{class:"nextbar"},n));keys=()=>{};
      if(o.run)LEAVE=()=>{if(box.isConnected&&R.cur){R.cur.y=Math.round(scrollY);snap();save()}};
      if(rest)return;n.focus({preventScroll:true});
      if(PADL.matches)return padTop(out.parentElement,out);
      if(LAND.matches){out.scrollTop=0;const c=out.parentElement.querySelector(".stem")||out;return scrollBy({top:c.getBoundingClientRect().top-10,behavior:"instant"})}
      const low=out.getBoundingClientRect().top-innerHeight*.52;if(low>0)scrollBy({top:low,behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"auto":"smooth"});
    }
    if(was){was.pick.forEach(i=>sel.add(i));check(1)}
  }
  /* 翻卡：自己判斷會不會 */
  function flip(it,x,bar){
    const card=(...c)=>el("div",{class:"qcard"},el("div",{class:"meta"},el("span",{class:isPast(x)?"tagp":null},isNat(x)?"國考":isPast(x)?"考古":x.source||"練習"),(x.tags||[]).map(t=>el("span",{},t)),zhbtn(x)),el("p",{class:"stem"},stem(x)),...c);
    const list=show=>el("ol",{class:"flat"},x.options.map((o,i)=>el("li",{class:show&&x.ans.includes(i)?"ok":null},el("span",{class:"ltr"},"ABCDEFGH"[i]),el("span",{},opt(x,i)))));
    const open=()=>{const rate=ok=>{ok?R.hit++:R.miss++;if(it.seen==null)plan(x.key,ok);back(it,ok);next()},g=el("button",{class:"pri",onclick:()=>rate(true)},"會",kbd("2"));
      box.replaceChildren(bar,card(list(true),explain(x,true,true)),el("div",{class:"tabs"},el("button",{onclick:()=>rate(false)},"不熟",kbd("1")),g));g.focus();keys=e=>{if(e.key==="1")rate(false);if(e.key==="2")rate(true)}};
    box.replaceChildren(bar,card(list(false)),el("div",{class:"tabs"},el("button",{class:"pri",onclick:open},"翻面",kbd("空白鍵"))));keys=e=>{if(e.key===" "){e.preventDefault();open()}};
  }
  /* 輸入答案：跑台、認圖用。不計大小寫、空白和標點 */
  function typed(it,x,bar){
    const nz=t=>t.toLowerCase().replace(/[\s.,()（）·・-]/g,""),inp=el("input",{type:"text",id:"ty",autocomplete:"off",spellcheck:"false"}),out=el("div",{"aria-live":"polite",class:"outp"});
    const end=ok=>{ok?R.hit++:R.miss++;grade(x.key,ok,it.seen!=null);back(it,ok);save()};
    box.replaceChildren(bar,el("div",{class:"qcard"},el("p",{class:"stem"},x.stem),x.image?PIC(x):"",el("form",{onsubmit(e){e.preventDefault();if(!inp.value.trim())return;const ok=x.accept.some(a=>nz(a)===nz(inp.value));inp.disabled=true;
      const n=el("button",{class:"pri",type:"button",onclick(){end(ok);next()}},"下一題");out.replaceChildren(el("div",{class:"ex"},inl("p",(ok?"答對。":"正確答案："+x.accept[0]+"。")+Terms.fix(x.explain||"",x.key)),...extra(x)),el("div",{class:"tabs"},n,ok?null:el("button",{type:"button",onclick(){end(true);next()}},"我其實答對了")));n.focus()}},el("label",{for:"ty"},"輸入名稱"),inp,el("button",{class:"pri"},"送出")),out));
    keys=()=>{};inp.focus();
  }
  next();return box;
}
/* 課文裡的考古題：點開題目，選了就對答案 */
function pastq(x){
  const multi=isMulti(x),sel=new Set(),out=el("div",{"aria-live":"polite",class:"outp"});
  const opts=x.options.map((o,i)=>el("button",{class:"ans",type:"button","aria-pressed":multi?"false":null,onclick(){if(!multi){sel.add(i);return check()}sel.has(i)?sel.delete(i):sel.add(i);this.setAttribute("aria-pressed",String(sel.has(i)))}},el("span",{class:"ltr"},"ABCDEFGH"[i]),el("span",{},opt(x,i))));
  const conf=multi?el("button",{class:"pri",type:"button",onclick:()=>sel.size&&check()},"確認"):null;
  const mark=el("small",{},(isPast(x)?"考古":x.source||"練習")+(S.q[x.key]?.l===1?" ✓":""));
  function check(){const ok=right(x,[...sel]);opts.forEach((b,i)=>{b.disabled=true;b.removeAttribute("aria-pressed");if(x.ans.includes(i))b.classList.add("ok");else if(sel.has(i))b.classList.add("no")});conf?.remove();grade(x.key,ok);save();out.replaceChildren(explain(x,ok,false,[...sel],1))}
  return el("details",{class:"unit pastq"},el("summary",{},mark,el("b",{},stem(x))),x.image?PIC(x):"",...opts,conf||"",out);
}
/* ---------- 題目語言 ----------
   每題最多三種版本：both 中英對照、en 全英文、mix 中文為主而專有名詞用英文。三種都放進畫面，用 html[data-ql] 決定顯示哪一種，
   所以做到一半換語言，題目、選項順序和作答都不會變。沒有的版本顯示原題並註明 */
const QL={both:"中英對照",en:"全英文",mix:"中文為主，名詞用英文"},QS={both:["中英","對照"],en:["英","文"],mix:["中","文"]};
/* 國考照原卷出，只有原題和詳解，不分語言版本 */
/* 國考和自己匯入的題目只出原文，不換語言、不加括號 */
const isMine=q=>/\/my-/.test(q.key||""),natQ=q=>/^nat-/.test(q.key||"")||isMine(q),hasQL=(q,l)=>natQ(q)?true:l==="en"?q.lk==="en"||!!q.en:l==="mix"?q.lk==="mx"||!!q.mx||!!q.zh:q.lk==="en"?!!q.zh:!!q.en;
const ql=()=>QL[S.ql]?S.ql:S.ql=S.nozh?"en":"both";
/* 原文已經寫了同樣的英文（例如「流感病毒（influenza virus）」）就不再重複一行 */
const plainEq=t=>t.toLowerCase().replace(/[^a-z0-9α-ω\u4e00-\u9fff]/g,""),said=(o,e)=>{const x=plainEq(e);return x.length>3&&plainEq(o).includes(x)};
/* i：0 是題幹，1 開始是選項 */
const ver=(q,i)=>{
  if(natQ(q))return [i?""+q.options[i-1]:q.stem];
  const o=i?""+q.options[i-1]:q.stem,z=i?q.ozh?.[i-1]:q.zh,e=q.lk==="en"?o:q.en?.[i],m=q.lk==="mx"?o:q.mx?.[i],sub0=q.lk==="en"||!e?z:e,sub=sub0&&said(o,sub0)?"":sub0,no=(l,t)=>!i&&!hasQL(q,l)?el("small",{class:"vno"},t):"";
  if((!e||e===o)&&(!m||m===o)&&(!sub||sub===o)&&(i||hasQL(q,"en")&&hasQL(q,"mix")))return [o];
  const mark=!i&&isMulti(q);
  return [el("span",{class:"vb"},o+(mark?"（複選）":""),sub&&sub!==o?el("span",{class:"zh"},sub):""),el("span",{class:"ve",lang:"en"},(e||o)+(mark?" (Select all that apply)":""),no("en","這題還沒有英文版，先顯示原題")),el("span",{class:"vm"},(m||(i?o:z)||o)+(mark?"（複選）":""),!i&&!m&&z&&q.options.some(x=>(""+x).split(" ").length>4)?el("small",{class:"vno"},"選項保留英文原文"):"",no("mix","這題還沒有中文版，先顯示原題"))];
};
const stem=q=>{const v=ver(q,0);return v.length===1?[v[0]+(isMulti(q)?"（複選）":"")]:v},opt=(q,i)=>ver(q,i+1);
const setQL=l=>{S.ql=l;save();document.documentElement.dataset.ql=l;document.querySelectorAll(".qlseg button").forEach(b=>b.setAttribute("aria-pressed",String(b.value===l)))};
const zhbtn=x=>natQ(x)||["en","mix","both"].filter(l=>hasQL(x,l)).length<2&&!x.zh?null:el("span",{class:"qlseg",role:"group","aria-label":"題目語言"},Object.entries(QS).map(([k,t])=>el("button",{type:"button",value:k,title:QL[k],"aria-label":QL[k],"aria-pressed":String(ql()===k),onclick:()=>setQL(k)},t[0],el("span",{class:"lg"},t[1]))));
document.documentElement.dataset.ql=ql();
/* 出題時選語言：選全英文或中文為主時，預設只出有這個版本的題目，並寫出少了幾題 */
const langPool=l=>ql()==="both"||S.qlall?l:l.filter(q=>hasQL(q,ql()));
const langPick=(pool,draw)=>{const l=ql(),n=pool.filter(q=>hasQL(q,l)).length;return el("div",{class:"fld",role:"group","aria-label":"題目語言"},el("span",{},"題目語言"),el("div",{class:"tabs"},Object.entries(QL).map(([k,t])=>el("button",{type:"button","aria-pressed":String(l===k),onclick(){setQL(k);draw()}},t))),
  l!=="both"&&n<pool.length?el("p",{class:"mut"},`這個範圍 ${pool.length} 題裡，${n} 題有這個版本。`,el("button",{type:"button",class:"lnk",onclick(){S.qlall=!S.qlall;save();draw()}},S.qlall?"只出有這個版本的":`另外 ${pool.length-n} 題也要出，顯示原題`)):null)};
/* 粗體先自己換：marked 遇到「）**字」會認不出結尾，把星號留在畫面上 */
const inl=(tag,t)=>{const e=el(tag,{});e.innerHTML=html(marked.parseInline(String(t).replace(/\*\*(?!\s)(.+?)\*\*/g,"<strong>$1</strong>")));return e};
const extra=x=>[x.note?el("p",{},el("b",{},isMine(x)?"出處　":"校對備註　"),inl("span",x.note)):null,x.rep?.length?el("p",{class:"rep2"},"也出現在："+x.rep.join("、")):null,x.source?el("p",{class:"mut"},`${x.source}${x.num?` 第 ${x.num} 題`:""}`):null,x.by?el("p",{class:"mut"},Guide.credit(x.by,x.lic,x.page)):null,Trust.q(x)];
const whys=(x,sel)=>x.why?el("ul",{class:"whys"},x.why.map((t,i)=>t?el("li",{class:x.ans.includes(i)?"ok":sel?.includes(i)?"no":null},el("span",{class:"ltr"},"ABCDEFGH"[i]),inl("span",Terms.fix(t,x.key))):null)):null;
/* 答完題回到教材的那一節；國考題是用文字比對找的，所以說「可能相關」 */
const backto=(x,ok,more)=>el("div",{class:"backto"},x.r?el("a",{href:"#/"+x.r[0]},el("small",{},x.r[2]?"這題考的在這一節":x.key.startsWith("nat-1/")?"可能相關的上課內容":ok?"上課在這一節":"回去讀這一節"),el("b",{},x.r[1])):null,ok&&!more?null:el("p",{class:"mut"},(ok?"":"已放進錯題本。")+(more||"")));
/* 順序固定：對錯和正解、為什麼、每個選項、回教材、出處 */
const explain=(x,ok,plain,sel,here,more)=>(x.occ&&occOpen(x.key),el("div",{class:"ex"},plain?inl("p","正解 "+letters(x)):el("p",{class:"verdict "+(ok?"ok":"no")},el("b",{},ok?"答對了":"答錯了"),ok?null:el("span",{},"正解 "+letters(x))),x.any?el("p",{},isNat(x)?"官方公告這些答案都給分。":"這幾個答案都算對。"):null,x.explain?inl("p","**為什麼**　"+Terms.fix(x.explain,x.key)):isNat(x)?el("p",{class:"mut"},"這題還沒有詳解"+(x.r?"，先看下面這一節。":"。")):null,whys(x,sel),plain||here?null:backto(x,ok,more),...extra(x)));
const letters=x=>x.ans.map(i=>"ABCDEFGH"[i]).join(x.any?" 或 ":"、");
const report=x=>window.Crew&&!isMine(x)?Crew.tools(x):"";
/* 收藏和不熟程度放在同一個值：1＝只收藏，2、3、4＝不熟程度 1、2、3。舊的收藏都是 1，不用轉換 */
const LV={1:"有點不熟",2:"不太熟",3:"完全不會"},lvOf=k=>Math.max(0,(S.fav[k]||0)-1);
const setFav=(k,v)=>{v?S.fav[k]=v:delete S.fav[k];last1("fav",k,v);save();dispatchEvent(new CustomEvent("fav",{detail:k}))};
/* 題目右上角的星號 */
const favBtn=x=>{const b=el("button",{type:"button",class:"fav",onclick:()=>setFav(x.key,S.fav[x.key]?0:1)}),d=()=>{const v=S.fav[x.key],l=lvOf(x.key);b.setAttribute("aria-pressed",String(!!v));b.setAttribute("aria-label",v?l?`不熟 ${l}，已收藏`:"已收藏":"收藏");b.replaceChildren(v?"★":"☆",el("span",{class:"lg"},v?l?` 不熟 ${l}`:" 已收藏":" 收藏"))};b.draw=d;d();return b};
/* 答完選不熟程度，就放進收藏。答對也不熟的，和猜對一樣看待（S.guess，和衝刺共用）；沒選的算有把握（S.conf[題]=3） */
const favbar=(x,ok)=>{
  const say=el("span",{class:"mut",role:"status"}),bs=[1,2,3].map(n=>el("button",{type:"button","data-lv":n,onclick(){
    const on=lvOf(x.key)!==n;S.guess||={};on?S.guess[x.key]=1:delete S.guess[x.key];last1("guess",x.key,on);setFav(x.key,on?n+1:0);say.textContent=on?"放進收藏了。":"從收藏拿掉了。"}},el("b",{},""+n),LV[n]));
  const box=el("div",{class:"cfb lvb",role:"group","aria-label":"不熟程度"},el("span",{},"不熟的話，收藏起來"),el("div",{class:"tabs"},bs),say);
  box.draw=()=>bs.forEach((b,i)=>b.setAttribute("aria-pressed",String(lvOf(x.key)===i+1)));box.draw();return box};
addEventListener("fav",()=>document.querySelectorAll(".fav,.lvb").forEach(e=>e.draw?.()));
const shaky=sid=>Object.keys(S.guess||{}).filter(k=>S.q[k]?.l===1&&(!sid||k.startsWith(sid+"/"))),sureWrong=sid=>wrongs(sid).filter(k=>S.conf?.[k]===3&&!S.guess?.[k]);

/* 選擇題：整組作答後一次批改 */
function quiz(qs,after,fin){
  qs=qs.filter(q=>!q.accept);
  const box=el("div"),msg=el("p",{class:"msg","aria-live":"polite"},"已作答 0 / "+qs.length);let done=false;
  const picked=i=>[...box.querySelectorAll(`input[name=q${i}]:checked`)].map(x=>+x.value);
  qs.forEach((q,i)=>{
    const multi=isMulti(q);
    box.append(el("fieldset",{},el("legend",{},`${i+1}. `,stem(q)),
      q.image?PIC(q):null,
      q.options.map((o,k)=>el("label",{class:"opt"},el("input",{type:multi?"checkbox":"radio",name:"q"+i,value:k}),el("span",{class:"ltr"},"ABCDEFGH"[k]),el("span",{},opt(q,k)))),
      el("div",{class:"ex",hidden:true})));
  });
  box.onchange=()=>{if(!done){msg.className="msg";msg.textContent=`已作答 ${qs.filter((_,i)=>picked(i).length).length} / ${qs.length}`}};
  const go=el("button",{class:"pri",onclick(){
    if(done){route();return}
    const miss=qs.map((_,i)=>i).filter(i=>!picked(i).length);
    if(miss.length){msg.className="msg err";msg.textContent="還沒作答：第 "+miss.map(i=>i+1).join("、")+" 題";box.children[miss[0]].scrollIntoView({block:"center"});return}
    done=true;let good=0;const weak={};
    qs.forEach((q,i)=>{
      const p=picked(i),ok=right(q,p),f=box.children[i],o=f.querySelectorAll(".opt");
      ok?good++:(q.tags||[]).forEach(t=>weak[t]=(weak[t]||0)+1);
      p.forEach(x=>{if(!q.ans.includes(x))o[x].classList.add("no")});q.ans.forEach(x=>o[x].classList.add("ok"));
      f.querySelectorAll("input").forEach(x=>x.disabled=true);
      const e=f.querySelector(".ex");e.hidden=false;e.replaceChildren(...explain(q,ok,false,p).childNodes);
      grade(q.key,ok);
    });
    const w=Object.entries(weak).sort((a,b)=>b[1]-a[1]).slice(0,3).map(x=>x[0]);
    msg.textContent=`答對 ${good} / ${qs.length}（${Math.round(good/qs.length*100)}%）`+(w.length?"。待補強："+w.join("、"):"");const qp=window.Cell?.score(good/qs.length);if(qp)f0(msg,qp);
    go.textContent=after?"下一步":"重新作答";save();fin?.();if(after)go.onclick=()=>after(good);
  }},"交卷批改");
  return [qs.length>9?el("details",{class:"unit qjump"},el("summary",{},el("b",{},"跳到第幾題")),el("div",{class:"grid2"},qs.map((_,i)=>el("button",{type:"button",onclick(){box.children[i].scrollIntoView({block:"start"})}},""+(i+1))))):"",box,el("div",{class:"stick"},go,msg)].filter(Boolean);
}

/* 章節的做題頁：先給短的，整份作答放在最後 */
function chQuiz(k,c,qs,nx){
  const w=el("div"),did=qs.filter(q=>S.q[q.key]).length,ok=qs.filter(q=>S.q[q.key]?.l===1).length,all=did===qs.length;if(all&&!S.step[k]?.quiz)mark(k,"quiz");
  const go=n=>goRun(byNeed(qs).slice(0,n).map(q=>({q})),{title:c.title,back:["#/"+k+"/quiz","回做題頁"],after:{k,step:"quiz"},more:again("#/more/"+k+"/"+Math.min(n,20),qs,Math.min(n,20))});
  w.append(el("section",{class:"start"},el("p",{},el("b",{},did?`做過 ${did} / ${qs.length} 題，目前答對 ${ok} 題`:`${qs.length} 題，還沒做過`)),el("span",{class:"track pg"},el("i",{style:`width:${did/qs.length*100}%`})),
    el("p",{class:"mut"},"一次一題，馬上看解析。先出沒做過的，再出答錯過的。"),
    el("div",{class:"tabs"},[5,10].filter(n=>n<qs.length).map((n,i)=>el("button",{class:i?null:"pri",onclick:()=>go(n)},n+" 題")),el("button",{class:qs.length>5?null:"pri",onclick:()=>go(qs.length)},`全部 ${qs.length} 題`)),
    el("p",{},el("button",{class:"lnk",onclick(){w.replaceChildren(...quiz(qs,null,()=>mark(k,"quiz")))}},"整份寫完再對答案")),
    all?el("p",{},"這章的題目都做過一次了。　",nx()):null));
  return [w];
}
/* 必背卡：可以先看一遍，再開始背 */
function cardPage(k,c,cs){
  const d=cs.filter(x=>S.cards[x.key]?.due<=today()).length,seen=cs.filter(x=>S.cards[x.key]).length,list=el("div");let on=false;
  return [el("section",{class:"start"},el("p",{},el("b",{},`${cs.length} 張`),seen?`，背過 ${seen} 張`+(d?`，今天有 ${d} 張到期`:""):"，還沒背過"),
      el("p",{class:"mut"},"先想答案再翻開。忘了的會再出現，直到記得兩次。"),
      el("div",{class:"tabs"},el("button",{class:"pri",onclick:()=>goRun(shuffle(cs).sort((a,b)=>(S.cards[a.key]?.due||0)-(S.cards[b.key]?.due||0)).map(card=>({card})),{title:c.title+"：必背卡",back:["#/"+k+"/cards","回必背卡"],after:{k,step:"cards"}})},"開始背"),
        el("button",{onclick(){on=!on;this.textContent=on?"收起來":"先看一遍";list.replaceChildren(...on?[md(cs.map(x=>"- "+Terms.fix(x.text,k)).join("\n"))]:[])}},"先看一遍"))),list];
}
/* 考點：這章的考古落在哪幾節。點一列就練那一節 */
function examPage(s,c,d,kn){
  const k=s.id+"/"+c.id,qs=d.qs.filter(q=>!isNat(q)||isPast(q)),P=qs.filter(isPast),st=secStats(qs).sort((a,b)=>b.past-a.past||b.qs.length-a.qs.length),mx=Math.max(1,...st.map(x=>x.past)),src={};
  P.forEach(q=>{const n=q.source.replace(/^考古[ （(]*/,"").replace(/[）)]$/,"")||"考古";src[n]=(src[n]||0)+1});const K={};P.forEach(q=>{const n=KIND[kind(q)]||"一般題";K[n]=(K[n]||0)+1});
  const list=o=>Object.entries(o).sort((a,b)=>b[1]-a[1]).map(([n,v])=>`${n} ${v}`).join("、"),rep=qs.filter(q=>q.rep?.length);
  const N=Object.entries(d.nat||{}).map(([k0,l])=>({k0,l,t:k0?plain(d.teach.split(/^## /m)[+k0.slice(1)]?.split("\n")[0].replace(/^\d+\. /,"")||"整章"):"整章"})).sort((a,b)=>b.l.length-a.l.length),nn=N.reduce((a,x)=>a+x.l.length,0),nm=Math.max(1,...N.map(x=>x.l.length));
  const natrun=(l,t)=>async()=>{const it=[];for(const x of l){const q=await find(x);q&&usable(q)&&it.push({q})}goRun(it.slice(0,20),{title:"國考："+t,back:["#/"+k+"/aim","回考點"],note:l.every(natSure)?"這幾題考的就是這一節。":"和這一節有關的國考題。"})};
  const nats=nn?el("section",{class:"exam1"},el("h2",{},"國考落在哪幾節"),el("p",{class:"mut"},(sn=>(sn?`近年一階國考考過這章 ${sn} 題`:"")+(nn>sn?`${sn?"，另有":"近年一階國考有"} ${nn-sn} 題可能相關`:"")+"。點一列就練。")(N.reduce((a,x)=>a+x.l.filter(natSure).length,0))),el("ol",{class:"exlist"},N.map(x=>el("li",{},el("button",{type:"button",class:"exgo",onclick:natrun(x.l,x.t)},el("b",{},x.t),el("span",{class:"exbar","aria-hidden":"true"},el("i",{style:`width:${x.l.length/nm*100}%`})),el("small",{},`國考 ${x.l.length} 題`)),x.k0?el("a",{class:"lnk",href:`#/${k}/${x.k0}`,"aria-label":"讀「"+x.t+"」"},"讀這節"):null))),el("p",{class:"mut"},"解剖、胚胎、組織、生理、生化是逐題對過課文的；其他科用文字比對，少數可能不準。")):null;
  return [P.length?el("section",{class:"exam1"},el("h2",{},"考古落在哪幾節"),el("p",{class:"mut"},`這章收錄考古 ${P.length} 題，另有練習題 ${qs.length-P.length} 題。點一列就練那一節。`),
      el("ol",{class:"exlist"},st.map(x=>el("li",{},el("a",{class:"exgo",href:`#/sec/${x.k}`},el("b",{},x.t),el("span",{class:"exbar","aria-hidden":"true"},el("i",{style:`width:${x.past/mx*100}%`})),el("small",{},`考古 ${x.past} 題，可練 ${x.qs.length} 題，${told(x)}`)),el("a",{class:"lnk",href:"#/"+x.k,"aria-label":"讀「"+x.t+"」"},"讀這節")))),
      el("p",{class:"mut"},"怎麼問：",list(K),"。題源：",list(src),"。題目是依內容自動歸到各節，少數可能放錯。只反映收錄的考古，不代表今年會考。"),
      rep.length?el("p",{},el("button",{class:"btn",onclick:()=>goRun(byNeed(rep).map(q=>({q})),{title:c.title+"：重複出現的考古",back:["#/"+k+"/aim","回考點"]})},`練歷屆重複出現的 ${rep.length} 題`)):null):el("p",{class:"mut"},"這章還沒有收錄考古題。"),
    nats,kn.length?el("section",{},el("h2",{},"考點卡"),el("p",{class:"mut"},"從考古題出發，寫清楚考什麼、為什麼、容易錯在哪。"),Guide.cards(s,kn)):null].filter(Boolean);
}
/* 教材版面：左邊目錄跟著標出目前段落，手機收成最上面一條 */
/* 捲到某一節。途中圖片載入會把位置推開，停下來後再對準一次；自己動手捲就不管 */
function toH(h,behavior){
  let stop=false,last=-1,n=0;const off=()=>{stop=true};for(const e of["touchstart","wheel","keydown"])addEventListener(e,off,{passive:true,once:true});
  h.scrollIntoView({behavior,block:"start"});
  const chk=()=>{if(stop||!h.isConnected||++n>30)return;if(scrollY!==last){last=scrollY;return setTimeout(chk,120)}const d=h.getBoundingClientRect().top-parseFloat(getComputedStyle(h).scrollMarginTop);if(Math.abs(d)>4&&n<30){h.scrollIntoView({behavior:"instant",block:"start"});last=-1;if(scrollY+innerHeight<document.documentElement.scrollHeight-4)setTimeout(chk,250)}};setTimeout(chk,250);
}
function reader(art,s,c,foot,k){
  const hs=[...art.querySelectorAll(":scope>h2")];if(hs.length<3)return [art,...foot];
  const smooth=()=>matchMedia("(prefers-reduced-motion:reduce)").matches?"auto":"smooth",wide=matchMedia("(min-width:1000px),(max-height:480px) and (min-width:660px) and (orientation:landscape)"),t=h=>h.textContent.replace(/^\d+\. /,"");
  const now=el("b",{class:"now"}),bar=el("i",{}),li=hs.map((h,i)=>el("li",{},el("button",{type:"button",onclick(){if(!wide.matches)toc.open=false;toH(h,smooth())}},t(h))));
  const toc=el("details",{class:"toc2",open:wide.matches&&!S.notoc||null,ontoggle(){if(!wide.matches)return;const c=!this.open;if(!!S.notoc!==c){S.notoc=c;save()}box.classList.toggle("notoc",c)}},el("summary",{},el("span",{},"目錄"),now),beside(s,c,"tocch"),el("ol",{},li));
  const box=el("div",{class:"reader"+(S.notoc?" notoc":"")},el("aside",{},toc,el("span",{class:"rdbar","aria-hidden":"true"},bar)),el("div",{class:"rdmain"},art,...foot));
  wide.onchange=()=>{if(!box.isConnected){wide.onchange=null;return}toc.open=wide.matches&&!S.notoc};
  let at=-1,busy=0;const paint=()=>{busy=0;if(!box.isConnected){removeEventListener("scroll",on);return}let i=0;hs.forEach((h,j)=>{if(h.getBoundingClientRect().top<innerHeight*.32)i=j});const r=art.getBoundingClientRect();bar.style.width=Math.max(0,Math.min(100,(innerHeight*.5-r.top)/r.height*100))+"%";
    if(i!==at){at=i;li.forEach((x,j)=>j===i?x.firstChild.setAttribute("aria-current","location"):x.firstChild.removeAttribute("aria-current"));now.textContent=`${i+1} / ${hs.length}　${t(hs[i])}`;if(wide.matches){const a=box.firstChild,x=li[i].getBoundingClientRect(),y=a.getBoundingClientRect();if(x.top<y.top+40)a.scrollTop+=x.top-y.top-60;else if(x.bottom>y.bottom)a.scrollTop+=x.bottom-y.bottom+30}}},on=()=>{if(!busy){busy=1;requestAnimationFrame(paint)}};
  addEventListener("scroll",on,{passive:true});setTimeout(()=>{paint();if(k)Read.track(art,hs,li,k)});return [box];
}
/* 上一章、下一章 */
function beside(s,c,cls="beside"){
  const l=chapters(s).filter(x=>x.ready&&!x.nat&&x.notes!==false),i=l.findIndex(x=>x.id===c.id),a=(x,t)=>x?el("a",{href:`#/${s.id}/${x.id}`},el("small",{},t),el("b",{},x.title)):el("span",{});
  return el("nav",{class:cls,"aria-label":cls==="beside"?"上下章":"目錄：上下章"},a(l[i-1],"上一章"),a(l[i+1],"下一章"));
}

/* 圖像標籤：逐一翻開，或四選一測驗 */
function figure(f,done){
  const wrap=el("div",{class:"fig"}),key=el("ol",{class:"key"}),msg=el("p",{class:"msg","aria-live":"polite"}),ask=el("div",{class:"tabs"});
  if(f.svg)wrap.innerHTML=html(f.svg,1);else wrap.append(el("img",{src:f.image,alt:f.title}));
  const dots=f.labels.map((l,i)=>el("button",{class:"lab",style:`left:${+l.x}%;top:${+l.y}%`,"aria-label":"標籤 "+(i+1),onclick:()=>show(i)},""+(i+1)));
  const names=f.labels.map((l,i)=>el("button",{onclick:()=>show(i)},"翻開"));
  wrap.append(...dots);key.append(...names.map((n,i)=>el("li",{},`${i+1}. `,n)));
  const show=i=>{names[i].replaceWith(el("span",{},f.labels[i].text));dots[i].classList.add("on")};
  let all=false;
  const reset=()=>{const n=figure(f,done);out.replaceWith(n)};
  function test(){
    const order=f.labels.map((_,i)=>i).sort(()=>Math.random()-.5);let n=0,good=0;key.hidden=true;bar.hidden=true;dots.forEach(d=>{d.className="lab";d.onclick=null});
    const next=()=>{
      ask.replaceChildren();
      if(n===order.length){done?.();msg.textContent=`答對 ${good} / ${order.length}。綠色為答對，紅色為答錯。`;ask.append(el("button",{onclick:reset},"再來一次"));return}
      const i=order[n];dots[i].classList.add("on");msg.textContent=`第 ${n+1} / ${order.length} 題：標籤 ${i+1} 是什麼？`;
      const o=[i,...order.filter(x=>x!==i).sort(()=>Math.random()-.5).slice(0,3)].sort(()=>Math.random()-.5);
      ask.append(...o.map(k=>el("button",{onclick(){
        const ok=k===i;good+=ok;dots[i].className="lab "+(ok?"good":"bad");n++;
        if(ok)next();else{ask.replaceChildren(el("button",{class:"pri",onclick:next},"下一題"));msg.textContent=`答錯。標籤 ${i+1} 是「${f.labels[i].text}」。`}
      }},f.labels[k].text)));
    };next();
  }
  const bar=el("div",{class:"tabs"},el("button",{onclick(){all?reset():f.labels.forEach((_,i)=>show(i));all=true;this.textContent="全部遮住"}},"全部翻開"),el("button",{class:"pri",onclick:test},"四選一測驗"));
  const out=el("section",{},el("h2",{},f.title),f.note?el("p",{class:"mut"},f.note):null,bar,el("div",{class:"figw",tabindex:"0",role:"region","aria-label":f.title+"，可左右捲動"},wrap),msg,ask,key);
  return out;
}

/* 實力表 */
const MIN=20;
const questions=async(s,raw)=>{const cs=raw?chapters(s):withNat(s,chapters(s));await warm(s,cs);const r=[];for(const c of cs)if(c.ready)r.push(...(await chapter(s.id,c.id)).qs);return r};
function score(qs){const h=qs.map(q=>S.q[q.key]).filter(Boolean),sum=k=>h.reduce((n,x)=>n+x[k],0);
  return {total:qs.length,done:h.length,first:h.length?Math.round(sum("f")/h.length*100):null,now:qs.length?Math.round(sum("l")/qs.length*100):null}}
const level=x=>!x.done?["","未測"]:x.done<MIN?["","題數不足"]:x.first>=80?["g","穩固"]:x.first>=60?["y","尚可"]:["r","待補"];
function table(name,rows,all){
  const cells=(x,rd)=>{const [c,w]=level(x);return [
    el("td",{},x.total?`${x.done} / ${x.total}`:"—"),el("td",{},x.first==null?"—":x.first+"%"),
    el("td",{class:"bar"},x.total?[el("span",{class:"track","aria-hidden":"true"},el("i",{style:`width:${x.now}%`})),x.now+"%"]:"—"),
    el("td",{},el("span",{class:"lv0 "+c},x.total?w:rd?"只有重點":"待加教材"))]};
  return el("div",{class:"tw"},el("table",{class:"power"},
    el("thead",{},el("tr",{},[name,"已做","首答正確率","最近答對占比","判讀"].map(h=>el("th",{scope:"col"},h)))),
    el("tbody",{},rows.map(r=>el("tr",{class:r[2].length||r[3]?null:"none"},el("th",{scope:"row"},el("a",{href:r[0]},r[1])),cells(score(r[2]),r[3])))),
    el("tfoot",{},el("tr",{},el("th",{scope:"row"},"合計"),cells(score(all))))));
}
function weakest(qs){
  const t={};qs.forEach(q=>{const h=S.q[q.key];if(h)(q.tags||[]).forEach(k=>{t[k]=t[k]||[0,0];t[k][0]+=h.l;t[k][1]++})});
  const l=Object.entries(t).filter(x=>x[1][0]<x[1][1]).sort((a,b)=>(b[1][1]-b[1][0])-(a[1][1]-a[1][0])||a[1][0]/a[1][1]-b[1][0]/b[1][1]).slice(0,5);
  return l.length?el("section",{},el("h2",{},"先補這些主題"),el("ol",{class:"weak"},l.map(([k,[g,n]])=>el("li",{},k,el("span",{class:"mut"},`目前答對 ${g} / ${n}`))))):null;
}
const legend=()=>el("details",{},el("summary",{},"這些數字怎麼算"),el("ul",{},
  el("li",{},"首答正確率：每題只算第一次作答。重做背到答案不會讓它變高，最接近真實考試表現。"),
  el("li",{},"最近答對占比：最近一次答對的題數 ÷ 全部題數。還沒做的題目也在分母裡，所以剛開始會很低。"),
  el("li",{},`判讀看首答正確率：80% 以上穩固、60–79% 尚可、低於 60% 待補。做滿 ${MIN} 題才判讀。門檻是本站自訂，不是學校的及格標準。`),
  el("li",{},"只計選擇題，圖像測驗不計分。")));

/* 雲端共筆來源：連結放在私人教材包，不放在公開網站 */
function sources(s){
  const l=packs.flatMap(p=>p.sources||[]).filter(x=>x.subject===s.id&&/^https:\/\/(drive|docs)\.google\.com\//.test(x.url));
  return l.length?el("section",{},el("h2",{},"雲端共筆"),el("ul",{class:"rows"},l.map(x=>el("li",{},el("a",{href:x.url,target:"_blank",rel:"noopener"},el("span",{},x.title),el("small",{},x.note||"")))))):null;
}

/* Spotify：播放器放在 main 外面，換頁不會中斷 */
const LIST=[["讀書音樂 心流模式","playlist/7HuoblfB8VvciXPsWr7O2k"],["治癒系讀書 BGM","playlist/1T7WUlnGIJMH9FKXFYa3ii"],["純音樂（讀書用）","playlist/1cTVbnbKtpTLGQl7htg3jD"],["流行鋼琴輕音樂","playlist/1GBY81SEdp1ZzFdh0OEsyz"]];
const spot=u=>{const m=/^\s*(?:https:\/\/open\.spotify\.com\/(?:intl-[\w-]+\/)?(?:embed\/)?|spotify:)(playlist|album|track|artist|show|episode)[/:]([A-Za-z0-9]{22})(?:[?#]\S*)?\s*$/.exec(u);return m&&m[1]+"/"+m[2]};
function music(){
  const box=$("#music"),btn=$("#mbtn");
  if(!box.childElementCount){
    const frame=el("div"),list=el("div",{class:"tabs"}),err=el("p",{class:"err","aria-live":"polite"});
    const inp=el("input",{type:"text",id:"mu",placeholder:"https://open.spotify.com/playlist/…",oninput(){err.textContent=""}});
    const items=()=>S.music||LIST;
    const play=x=>frame.replaceChildren(el("iframe",{title:"Spotify 播放器："+x[0],src:"https://open.spotify.com/embed/"+x[1],height:152,allow:"autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture",loading:"lazy"}));
    const draw=()=>list.replaceChildren(...items().map((x,i)=>el("span",{class:"chip"},el("button",{onclick:()=>play(x)},x[0]),el("button",{"aria-label":"移除 "+x[0],onclick(){S.music=items().filter((_,k)=>k!==i);save();draw()}},"×"))));
    const nm=el("input",{type:"text",id:"mn",placeholder:"例如：考前衝刺"});
    box.append(el("div",{class:"mh"},el("b",{},"Spotify"),el("button",{onclick:()=>toggle(false)},"收合")),frame,list,
      el("details",{},el("summary",{},"加入我的歌單"),el("form",{onsubmit(e){e.preventDefault();const u=spot(inp.value);if(!u){err.textContent="請貼上 Spotify 的歌單、專輯或歌曲連結（open.spotify.com 開頭）。";return}const x=[nm.value.trim()||"我的歌單",u];S.music=[...items(),x];save();draw();play(x);inp.value=nm.value=""}},
        el("label",{for:"mu"},"Spotify 連結"),inp,el("label",{for:"mn"},"顯示名稱"),nm,err,el("button",{class:"pri"},"加入並播放"))));
    draw();play(items()[0]||LIST[0]);
  }
  toggle(box.hidden);
  function toggle(on){box.hidden=!on;btn.setAttribute("aria-expanded",String(on));if(!on)btn.focus()}
}

/* 自己畫的線條圖示 */
const PATH={search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/>',"":'<path d="M4 11 12 4.500 20 11v8.500h-5.500V14h-5v5.500H4z"/>',learn:'<path d="M4 5.5c3-1 5.500-.5 8 1.500 2.500-2 5-2.500 8-1.500v13c-3-1-5.500-.5-8 1.500-2.500-2-5-2.500-8-1.500z"/><path d="M12 7v13"/>',practice:'<path d="m5 19 1-4L16.500 4.500l3 3L9 18z"/><path d="M13 20h7"/>',review:'<path d="M4.500 12a7.500 7.500 0 1 0 2.300-5.400"/><path d="M4 4v4h4"/><path d="M12 8v4.500l3 1.500"/>',exam:'<circle cx="12" cy="13.500" r="7"/><path d="M12 10v3.500l2.500 1.500M10 3h4"/>',power:'<path d="M5 20v-6M12 20V5M19 20v-9"/>',hot:'<path d="M12 3c1 4 5 5.500 5 10.500a5 5 0 0 1-10 0c0-2 1-3 2-4 .5 1.500 1.500 2 2 2 .5-3-.5-5 1-8.500z"/>',sun:'<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600 7 7M17 17l1.400 1.400M5.600 18.400 7 17M17 7l1.400-1.400"/>',moon:'<path d="M19 14.500A7.500 7.500 0 0 1 9.500 5a7.500 7.500 0 1 0 9.500 9.500z"/>',music:'<path d="M9 18V6l10-2v12"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="16.500" cy="16" r="2.500"/>'};
const ICON=n=>{const s=el("span",{class:"ic","aria-hidden":"true"});s.innerHTML=`<svg viewBox="0 0 24 24">${PATH[n]}</svg>`;return s};
/* 兩個模式：calm 平時（一章一章讀完整）、sprint 衝刺（只看考點） */
const NAV={calm:[["#/","首頁"],["#/learn","學習"],["#/practice","練習"],["#/review","複習"],["#/exam","模擬考"],["#/power","實力"]],sprint:[["#/","衝刺"],["#/hot","高頻"],["#/practice","練習"],["#/exam","模擬考"],["#/power","實力"]]};
const sysDark=matchMedia("(prefers-color-scheme:dark)");
const dark=()=>S.theme==="auto"?sysDark.matches:S.theme==="dark";
function mode(m){
  if(m){const was=S.mode;S.mode=m;save();if(was!==m){const c=document.documentElement.classList;c.remove("swap");void document.body.offsetWidth;c.add("swap");setTimeout(()=>c.remove("swap"),320)}}
  const D=document.documentElement.dataset;D.mode=S.mode;D.theme=dark()?"dark":"light";
  const th=$("#theme");th.hidden=S.mode==="sprint";th.replaceChildren(ICON(dark()?"sun":"moon"));th.title=dark()?"切換成淺色":"切換成深色";th.setAttribute("aria-label",th.title);
  $('meta[name=theme-color]')?.setAttribute("content",S.mode==="sprint"?"#101214":dark()?"#151a17":"#faf7ef");
  $("#links").replaceChildren(...NAV[S.mode].map(([h,t])=>el("a",{href:h},ICON(h.slice(2)),el("span",{class:"lb"},t),h==="#/review"?el("span",{id:"due"}):null)));
  document.querySelectorAll("#mode button").forEach(b=>b.setAttribute("aria-pressed",String(b.value===S.mode)));badge();
}

/* 平時模式：每章五步 */
const STEP=[["teach","上課",""],["read","讀重點",""],["flow","看圖解","/flow"],["cards","必背卡","/cards"],["fig","認圖","/fig"],["pics","真實圖","/pics"],["quiz","做題","/quiz"]];
/* 真實顯微圖：直接連到 CDC DPDx，沒有網路時看不到 */
const pics=d=>d.qs.filter(q=>q.photo),PIC=(q,a)=>q.occ?Occ(q):q.by&&!a?el("span",{class:"phw"},PIC(q,q.sub?"題目的配圖":"切片照片"),el("small",{},(q.sub?"配圖，不是原卷的圖。":"")+`圖：${q.by}，${q.lic}，Wikimedia Commons`)):q.own&&!a?el("span",{class:"phw"},PIC(q,"題目的示意圖"),el("small",{},"本站畫的示意圖，不是原卷的圖，也不是真實影像。")):el("img",{src:q.image,alt:a||"題目附圖",loading:"lazy",referrerpolicy:q.by?"no-referrer":null,class:q.photo?"ph":null,onerror(){this.replaceWith(el("p",{class:"mut"},"圖片載入失敗，需要網路。"))}});
/* 遮標籤的圖：b 是要考的位置，其他標籤也蓋住；作答後掀開。f.c 只露出圖的一部分 */
const occFrame=(f,kids,key)=>{const c=f.c||[0,0,100,100],box=el("div",{class:"occ","data-k":key||"",style:`--r:${(f.w*c[2]/(f.h*c[3])).toFixed(3)}`},el("div",{class:"occi",style:`width:${1e4/c[2]}%;left:${-1e2*c[0]/c[2]}%;top:${-1e2*c[1]/c[3]}%`},el("img",{src:`assets/ax/${f.n}.webp`,alt:f.t+"（標籤已遮住）",width:f.w,height:f.h,onerror(){this.replaceWith(el("p",{class:"mut"},"圖片載入失敗，需要網路。"))}}),kids)),
  sc=el("div",{class:"occs"},box),z=el("button",{type:"button",class:"lnk occz",onclick(){const on=sc.classList.toggle("big");z.textContent=on?"縮小":"放大看";const t=box.querySelector(".t");if(on&&t){const a=t.getBoundingClientRect(),b=sc.getBoundingClientRect();sc.scrollTo({left:sc.scrollLeft+a.left-b.left-b.width/2,top:sc.scrollTop+a.top-b.top-b.height/2})}}},"放大看");
  return el("div",{class:"occw"},sc,el("div",{class:"occb"},z,el("small",{},"圖：OpenStax，CC BY-NC-SA 4.0，標籤由本站遮住")))};
const at=b=>`left:${b[0]}%;top:${b[1]}%;width:${b[2]}%;height:${b[3]}%`,mid=b=>`left:${b[0]+b[2]/2}%;top:${b[1]+b[3]/2}%`;
const Occ=q=>{const {f,b,all}=q.occ;return occFrame(f,[...all.filter(x=>!b.includes(x)).map(x=>el("i",{class:"m",style:at(x)})),...b.flatMap(x=>[el("i",{class:"b",style:at(x)}),el("i",{class:"t",style:mid(x)},"？")])],q.key)};
const occOpen=k=>setTimeout(()=>document.querySelectorAll(".occ").forEach(e=>e.dataset.k===k&&e.classList.add("on")));
/* 認圖分頁：先自己想，點一下掀開 */
const occStudy=(f,test)=>{const L=f.L.filter(l=>l[4].length),bs=[],show=(i,on)=>{bs[i].forEach(x=>x.classList.toggle("open",on));li[i].classList.toggle("on",on);li[i].firstChild.setAttribute("aria-expanded",String(on))};
  L.forEach((l,i)=>bs.push(l[4].map(b=>el("button",{type:"button",class:"n",style:mid(b),"aria-label":`標籤 ${i+1}`,onclick:()=>show(i,!li[i].classList.contains("on"))},""+(i+1)))));
  const cov=L.flatMap((l,i)=>l[4].map(b=>{const e=el("i",{class:"m",style:at(b)});bs[i].push(e);return e})),
  li=L.map((l,i)=>el("li",{},el("button",{type:"button","aria-expanded":"false",onclick:()=>show(i,!li[i].classList.contains("on"))},el("b",{},i+1+""),el("span",{class:"q"},"點一下看答案"),el("span",{class:"a"},el("b",{},l[1]),"　"+l[2],el("small",{},l[3])))));
  let all=0;return el("section",{class:"occst",id:"occ-"+f.n+(f.v||"")},el("h2",{},f.t),occFrame(f,[...(f.m||[]).map(x=>el("i",{class:"m",style:at(x)})),...cov,...bs.flat().filter(x=>x.tagName==="BUTTON")]),el("div",{class:"tabs"},el("button",{type:"button",class:"pri",onclick:test},"考這張圖"),el("button",{type:"button",onclick(){all=!all;L.forEach((_,i)=>show(i,all));this.textContent=all?"全部遮住":"全部掀開"}},"全部掀開")),el("ol",{class:"occl"},li))};
/* 沒做過的先出，再來是錯的 */
const occRun=(l,n,title,back)=>{const w=q=>!S.q[q.key]?0:S.q[q.key].l===0?1:2,p=shuffle(l).sort((a,b)=>w(a)-w(b)).slice(0,n);p.length&&goRun(shuffle(p).map(q=>({q})),{title,back})};
/* 有「上課」的章節：第一頁是上課，重點移到 /read，圖解已經放在課文裡 */
const TSTEP=STEP.filter(x=>x[0]!=="flow").map(x=>x[0]==="read"?["read","讀重點","/read"]:x);
const stepsOf=d=>(d.teach?TSTEP:STEP).filter(([k])=>d.lite?d.st.includes(k):k==="teach"?d.teach:k==="read"?d.notes:k==="flow"?d.flow:k==="cards"?d.cards.length:k==="fig"?d.figs.length:k==="pics"?pics(d).length:d.qs.length);
/* 「先讀完再做題」：只有上課（沒有課文就是重點）擋在前面，題目和卡片先放著 */
const RD=()=>S.me?.order==="read";
const readMiss=(k,d)=>stepsOf(d).find(([i])=>(i==="teach"||i==="read"&&!d.teach)&&!S.step[k]?.[i]);
const mark=(k,step)=>{(S.step[k]||={})[step]=Date.now();save()};
const ticks=(k,d)=>el("ol",{class:"path"},stepsOf(d).map(([id,t,u])=>{const ok=S.step[k]?.[id];return el("li",{class:ok?"done":null},el("a",{href:"#/"+k+u},t,ok?el("span",{class:"sr"},"（已完成）"):null))}));

/* 最近 14 天做題量 */
function activity(){
  const d=Array.from({length:14},(_,i)=>{const t=midnight(today()-(13-i)*DAY+DAY/2),x=S.day[t]||[0,0];return{t,n:x[0]+x[1],g:x[0]}}),mx=Math.max(10,...d.map(x=>x.n)),sum=d.reduce((a,x)=>a+x.n,0);
  let run=0;for(let i=13;i>=0;i--){if(d[i].n)run++;else if(i<13)break}
  return sum?el("section",{},el("h2",{},"最近 14 天"),el("p",{class:"mut"},`共作答 ${sum} 次`+(run>1?`，連續 ${run} 天`:"")),el("ol",{class:"days"},d.map(x=>{const m=new Date(x.t);return el("li",{title:`${m.getMonth()+1}/${m.getDate()}：${x.n} 次，答對 ${x.g}`},el("i",{style:`height:${x.n?Math.max(8,x.n/mx*100):3}%`,class:x.n?"on":null}),el("small",{},""+m.getDate()),el("span",{class:"sr"},`${x.n} 次`))}))):null;
}
/* 科目頁的數字與捷徑 */
function stats(cs,qs){const x=score(qs),m=cs.filter(c=>!c.nat);return el("dl",{class:"nums"},[[qs.length,"題目"],[m.filter(c=>c.ready).length+" / "+m.length,"章節"],[x.done,"已做"],[x.first==null?"—":x.first+"%","首答正確率"]].map(([n,t])=>el("div",{},el("dt",{},t),el("dd",{},""+n))))}
async function shortcuts(s,qs,only){
  let next=null;for(const c of inPart(s,chapters(s)))if(c.ready&&!c.nat&&c.notes!==false){const k=s.id+"/"+c.id,m=stepsOf(await chapter(s.id,c.id)).find(([id])=>!S.step[k]?.[id]);if(m){next={c,k,m};break}}
  const top=topics(qs)[0],fav=qs.filter(q=>S.fav[q.key]).length+Object.keys(S.fav).filter(k=>k.startsWith(s.id+"/")&&/\/o[^/]+$/.test(k)).length,card=(cls,h,t,d,go)=>el("a",{class:"sc "+cls,href:h},el("small",{},t),el("b",{},d),el("span",{},go));
  if(only)return next?el("div",{class:"scs one"},card("main","#/"+next.k+next.m[2],"接著讀",next.c.title,"下一步："+next.m[1])):null;
  return el("div",{class:"scs"},
    qs.length?card("","#/mix/"+s.id,"暖身",`隨機 ${Math.min(20,qs.length)} 題`,"考古優先，各主題輪流"):null,
    top?card("","#/weak/"+s.id,"優先補強",top.k,`考古 ${top.past} 題，`+(top.done?`目前答對 ${top.good} / ${top.done}`:"還沒測過")):null,
    fav?card("","#/fav/"+s.id,"收藏",`${fav} 題`,"考前再看一次"):null);
}
/* 科目頁最上面：接著讀、暖身、該補哪一節 */
async function subjectTop(s,cs,all){
  let next=null;for(const c of cs)if(c.ready&&!c.nat&&c.notes!==false){const k=s.id+"/"+c.id,d=await chapter(s.id,c.id),f=RD()&&readMiss(k,d),m=f||stepsOf(d).find(([id])=>!S.step[k]?.[id]);if(m&&(!next||f)){next={c,k,d,m,go:!!Object.keys(S.step[k]||{}).length};if(f||!RD())break}}
  /* 讀到一半的章節優先，和首頁帶到同一個地方 */
  const rd=await Read.last(s.id,cs).catch(()=>null);
  if(rd)return el("section",{class:"subtop one"},el("div",{},el("p",{class:"kick"},"接著讀"),el("h2",{class:"head"},rd.ch.title),el("p",{class:"deck"},`讀到第 ${rd.i} 節「${rd.title}」，共 ${rd.N} 節。`),el("div",{class:"cta"},el("a",{class:"btn pri",href:`#/${rd.k}/s${rd.n}`},"接著讀"),el("span",{class:"mut"},`剩下約 ${rd.left} 分`))));
  if(!next&&!all.length)return null;
  return el("section",{class:"subtop one"},next?el("div",{},el("p",{class:"kick"},next.go?"接著讀":"從這裡開始"),el("h2",{class:"head"},next.c.title),el("div",{class:"cta"},el("a",{class:"btn pri",href:"#/"+next.k+next.m[2]},next.go?"繼續讀":"開始讀"),el("span",{class:"mut"},"下一步："+next.m[1]))):el("div",{},el("p",{class:"kick"},"這個範圍都讀完了"),el("h2",{class:"head"},"換題目考考自己"),el("div",{class:"cta"},el("a",{class:"btn pri",href:"#/exam/"+s.id},"出一份模擬考"))));
}
/* 一組做完：第一次就會的、還混淆的、下一件事 */
async function runEnd(R){
  const n=R.first.n||R.total,u=R.bad.some(k=>k.includes("/#"))||R.after?.step==="cards"?"張":"題",bad=[];for(const k of R.bad)if(!k.includes("/#")){const q=await find(k).catch(()=>null);if(q&&usable(q))bad.push(q)}
  let nx=null;if(R.after){const [a,b]=R.after.k.split("/"),d=await chapter(a,b).catch(()=>null);if(d){if(!S.step[R.after.k]?.[R.after.step]&&(R.after.step!=="quiz"||d.qs.every(q=>S.q[q.key])))mark(R.after.k,R.after.step);const m=stepsOf(d).find(([i])=>!S.step[R.after.k]?.[i]);if(m&&m[0]!==R.after.step)nx=["#/"+R.after.k+m[2],"下一步："+m[1]]}}
  const more=R.more,un=more?Math.max(0,more[2]-(R.fresh||0)):0;
  const g={};bad.forEach(q=>{const k=q.r?.[0]||"";(g[k]||=({k,t:q.r?.[1]||"其他",n:0})).n++});const l=Object.values(g).sort((a,b)=>b.n-a.n),first=l.find(x=>x.k);
  if(R.title==="收回一題"){const w=wrongsNow().length,k=R.bad.length;return [el("section",{class:"runend"},el("p",{class:"endn"},k?"這題補對了":"收回來了"),el("p",{},`第一次錯、現在會的，一共 ${wonBack()} 題。`+(k?"剛才又錯過一次，過幾天會再問你。":"隔天再答對一次，護照才會蓋章。")),el("div",{class:"cta"},w?el("a",{class:"btn pri",href:"#/win/"+Date.now()},"再收一題"):null,el("a",{class:w?"lnk":"btn pri",href:"#/"},"今天到這裡")))]}
  return [el("section",{class:"runend"},el("p",{class:"endn"},el("b",{},`${R.first.ok} / ${n}`),` ${u}第一次就答對`),
    bad.length?el("p",{},`錯過的 ${bad.length} 題後來都補對兩次，所以現在會 ${n} / ${n}。第一次的成績不會改，那才接近考場。`+(l.length>1?"這幾節還要再看：":"")):el("p",{},R.bad.length?"忘記的卡片後來都記得了，過幾天會再出現確認。":"這組沒有錯。過幾天會再出幾題，確認你還記得。"),
    l.length>1?el("ul",{class:"wrongs"},l.map(x=>el("li",{},el("div",{},el("b",{},x.t),el("small",{},`錯過 ${x.n} 題`)),x.k?el("a",{class:"lnk",href:"#/"+x.k},"讀這節"):null))):null,
    el("div",{class:"cta"},origin(R)&&/^回(這一節|教材)$/.test(R.back[1])?[backA(R,"btn pri"),first?el("a",{class:"lnk",href:"#/"+first.k},"從頭重讀「"+first.t+"」"):null]
      :[first?el("a",{class:"btn pri",href:"#/"+first.k},"回去讀「"+first.t+"」"):nx?el("a",{class:"btn pri",href:nx[0]},nx[1]):more?null:backA(R,"btn pri"),more?el("a",{class:first||nx?"btn":"btn pri",href:more[0],/* 取代這一頁：按上一頁會回到原本的做題頁，不是這張已經收掉的成績 */onclick(e){if(e.metaKey||e.ctrlKey||e.shiftKey)return;e.preventDefault();history.replaceState(history.state,"",more[0]);route();scrollTo(0,0)}},`再來 ${more[1]} 題`):null,!first&&!nx&&!more||first&&R.back?.[0]==="#/"+first.k?null:backA(R,"lnk")]),
    more&&un?el("p",{class:"mut"},`這個範圍還有 ${un} 題沒做過，會先出。`):null),window.Cell?.score(R.first.ok/Math.max(1,n))||""];
}
/* 錯題本：最近一次答錯的題目，答對就自動離開 */
const wrongsNow=()=>wrongs().filter(onNow);
const wrongs=sid=>Object.keys(S.q).filter(k=>S.q[k].l===0&&(!sid||k.startsWith(sid+"/")));
const wrongCard=sid=>{const n=wrongs(sid).length;return n?el("a",{class:"sc",href:"#/wrong"+(sid?"/"+sid:"")},el("small",{},"錯題本"),el("b",{},n+" 題"),el("span",{},"最近一次答對就離開")):null};
const SETS={slide:q=>q.slide,rep:q=>q.rep?.length&&!q.slide,f114:q=>/114 期末/.test(q.source||""),y114:q=>/今年期中/.test(q.source||""),y113:q=>/113 級期中/.test(q.source||""),em:q=>/114 (級|學年)期中考古/.test(q.source||""),ef:q=>/114 (級|學年)期末考古/.test(q.source||""),bm:q=>/^114-2 期中/.test(q.source||""),bf:q=>/^114-2 期末/.test(q.source||""),cm:q=>/^113-2 期中/.test(q.source||""),cf:q=>/^113-2 期末/.test(q.source||""),w114:q=>/114-1 隨堂考/.test(q.source||""),w113:q=>/113-1/.test(q.source||""),pm:q=>/^\d+ 期中/.test(q.source||""),pf:q=>/^\d+ 期末/.test(q.source||""),oc:q=>/^有機考古/.test(q.source||"")};
const sets=(s,qs,more)=>{const l=(s.sets||[]).map(t=>[t,qs.filter(SETS[t.key]||(()=>0))]).filter(x=>x[1].length),w=wrongCard(s.id);if(!l.length&&!w)return null;
  return el("section",{},el("h2",{},"考前先做這幾組"),el("div",{class:"scs"},l.map(([t,q])=>{const d=q.filter(x=>S.q[x.key]).length,g=q.filter(x=>S.q[x.key]?.l).length;return el("a",{class:"sc",href:`#/set/${s.id}/${t.key}`},el("small",{},t.title),el("b",{},`${q.length} 題`),el("span",{},t.note),el("span",{},d?`做過 ${d} 題，最近答對 ${g} 題`:"還沒做過"))}),w))};
/* 有認圖題的科目 */
const OCC=new Set(["intro-human","musculoskeletal","cardiopulmonary","neuroscience","digestive","renal-endo-repro"]);
const DBT=new Set(["cardiopulmonary","chem","digestive","epidemiology","micro-immuno","musculoskeletal","neuroscience","orgo","renal-endo-repro"]);
const tools=(s,has)=>el("div",{class:"tabs"},el("a",{class:"btn",href:"#/practice/"+s.id},"篩選練習"),el("a",{class:"btn",href:"#/papers/"+s.id},"歷屆考卷"),OCC.has(s.id)?el("a",{class:"btn",href:"#/occ/"+s.id},"認圖"):null,DBT.has(s.id)?el("a",{class:"btn",href:"#/doubt/"+s.id},"想問老師的題目"):null,el("a",{class:"btn",href:"#/analysis/"+s.id},"考題分析"),has?el("a",{class:"btn",href:"#/sheet/"+s.id},"速記表"):null,el("a",{class:"btn",href:"#/compare/"+s.id},"比較表"),OCC.has(s.id)||s.id==="parasitology"?el("a",{class:"btn",href:"#/station",onclick(){S.stf={...S.stf,sid:s.id};save()}},"跑台"):null,el("a",{class:"btn",href:"#/roots"},"字根表"),el("a",{class:"btn",href:"#/exam/"+s.id},"模擬考"));
/* 有圖解課的科目，在最前面放兩個入口 */
const guides=s=>{const tile=(h,a,b,c)=>el("a",{class:"sc",href:h},el("small",{},a),el("b",{},b),el("span",{},c)),mid=partOf(s)==="期中";
  if(s.guide&&!mid)return el("section",{},el("div",{class:"scs"},tile("#/guide/"+s.id,"圖解課","12 課連貫讀","一步一步亮起來的圖，最後考自己講一次"),tile("#/aim/"+s.id,"出題整理","期末怎麼考","各單元配分和 39 張考點卡")));
  return s.know?el("section",{},el("div",{class:"scs"},tile("#/aim/"+s.id,"出題整理","考點卡","考古和共筆反覆出現的重點，一張一個"))):null};
/* 科目頁停在哪一頁，這次打開網站期間記得 */
const STAB={};
const SORT={order:"課程順序",count:"題目數",weak:"待加強"};
const sorter=()=>el("div",{class:"tabs terms",role:"group","aria-label":"章節排序"},Object.entries(SORT).map(([k,t])=>el("button",{"aria-pressed":String(S.sort===k),onclick(){S.sort=k;save();route()}},t)));

/* 衝刺模式的重點：只留標了【】的行，加上比較表 */
function condense(notes){
  const pick=[],lines=notes.split("\n");let head="",tbl=[];
  const flush=()=>{if(tbl.length>2)pick.push("### "+head+"\n\n"+tbl.join("\n"));tbl=[]};
  for(const l of lines){if(/^#+ /.test(l)){flush();head=l.replace(/^#+ /,"")}else if(/^\|/.test(l))tbl.push(l);else{flush();if(/^\s*(?:[-*>]\s*)?【/.test(l))pick.push(l.replace(/^[\s>*-]+/,""))}}
  flush();const o=l=>/^【必背/.test(l)?0:/^【高頻/.test(l)?1:/^【必懂/.test(l)?2:/^【易錯/.test(l)?3:/^###/.test(l)?5:4;
  return pick.map((l,i)=>[o(l),i,l]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]).map(x=>x[2]).join("\n\n");
}

/* 衝刺：摸底 → 必背 → 弱點 → 模擬 */
const isNat=q=>/國考/.test(q.source||""),isPast=q=>/考古|記題|國考|歷屆/.test(q.source||"");
const shuffle=a=>a.map(x=>[Math.random(),x]).sort((x,y)=>x[0]-y[0]).map(x=>x[1]);
const clamp=(n,a,b)=>Math.max(a,Math.min(b,Math.round(n)));
function topics(qs){
  const t={};qs.forEach(q=>(q.tags||[]).forEach(k=>{const x=t[k]||=({k,past:0,n:0,good:0,done:0});x.n++;x.past+=isPast(q);const h=S.q[q.key];if(h){x.done++;x.good+=h.l}}));
  const l=Object.values(t);l.forEach(x=>x.score=(x.past+.5)*(1-(x.good+1)/(x.done+2)));
  return l.sort((a,b)=>(a.k==="綜合")-(b.k==="綜合")||b.score-a.score);
}
async function bank(sid,part="all",raw){const s=subject(sid),qs=[],cs=[],ch=inPart(s,raw?chapters(s):withNat(s,chapters(s)),part);await warm(s,ch);for(const c of ch)if(c.ready){const d=await chapter(sid,c.id);qs.push(...d.qs);cs.push(...d.cards)}return{s,qs,cs}}
/* 每個主題輪流抽，避免整組都考同一塊；考古優先 */
function spread(qs,n){
  const g={};shuffle(qs).sort((a,b)=>isPast(b)-isPast(a)||(b.rep?.length||0)-(a.rep?.length||0)).forEach(q=>(g[q.tags?.[0]||"其他"]||=[]).push(q));
  const l=shuffle(Object.values(g)),out=[];while(out.length<n&&l.some(x=>x.length))for(const x of l)if(x.length&&out.length<n)out.push(x.shift());return shuffle(out);
}
/* 自己出題：各章輪流抽，題數比章數少時先輪到做得少的章；章內先沒做過、再答錯過、最後做對過 */
const chOf=q=>q.key.split("/")[1];
function evenly(qs,n){
  const g={},rk=q=>!S.q[q.key]?0:S.q[q.key].l===0?1:2;for(const q of spread(qs,qs.length))(g[chOf(q)]||=[]).push(q);
  const l=shuffle(Object.values(g)).map(x=>({x:x.sort((a,b)=>rk(a)-rk(b)),d:x.filter(q=>S.q[q.key]).length/x.length})).sort((a,b)=>a.d-b.d).map(o=>o.x),out=[];
  while(out.length<n&&l.some(x=>x.length))for(const x of l)if(x.length&&out.length<n)out.push(x.shift());return shuffle(out);
}
const share=(qs,n)=>{const c=new Set(qs.map(chOf)).size;if(c<2||!n)return "";return n<c?`選了 ${c} 章但只有 ${n} 題，這次會有 ${c-n} 章抽不到，先抽你做得少的章。想每章都練到，要選 ${c} 題以上或少選幾章。`:n>=qs.length?"":`${c} 章平均分，每章約 ${Math.floor(n/c)}${n%c?" 到 "+Math.ceil(n/c):""} 題，先出沒做過和答錯過的。`};
const left=ms=>{const m=Math.max(0,Math.ceil(ms/6e4)),d=Math.floor(m/1440),h=Math.floor(m%1440/60);return (d?d+" 天 ":"")+(h?h+" 小時 ":"")+(d?"":m%60+" 分")};
/* 公告範圍：衝刺和模擬考共用 mocks 的 sections */
const mocksOf=sid=>packs.flatMap(p=>p.mocks||[]).concat(IX.mocks||[]).filter(m=>m.subject===sid);
const inSec=(sid,x)=>q=>(!x.chapters||x.chapters.some(c=>c==="nat"?isNat(q):q.key.startsWith(sid+"/"+c+"/")))&&(!x.tags||x.tags.some(t=>(q.tags||[]).includes(t)));
const STAGE=[["摸底",.15],["必背",.35],["弱點",.35],["模擬",.15]];
/* 衝刺的題庫範圍：首頁和四個步驟共用 */
async function cramPool(sid,sco){
  const sm=sco&&mocksOf(sid).find(m=>m.title===sco),part=sm?.part||(/^期[中末]$/.test(sco)?sco:"all"),{s,qs:all,cs}=await bank(sid,part);
  const qs=sm&&!sm.part?all.filter(q=>sm.sections.some(x=>inSec(sid,x)(q))):all;
  const tg=sm&&!sm.part&&sm.sections.every(x=>x.tags)?new Set(sm.sections.flatMap(x=>x.tags)):null;
  return {s,qs,cs,part,topicsIn:l=>topics(l).filter(t=>!tg||tg.has(t.k))};
}
/* 四步的分鐘數：用累計取整，加起來剛好等於總時間 */
const stageMin=T=>{let a=0,b=0;return STAGE.map(([,p])=>{a+=T*p;const m=Math.round(a)-b;b+=m;return m})};
async function cram(){
  const c=S.cram;if(!c||!subject(c.sid)){location.replace("#/");return [el("p",{},"回到首頁…")]}
  const {s,qs,cs,part,topicsIn}=await cramPool(c.sid,c.scope),out=el("div"),ex=S.exam[c.sid],T=c.mins;
  const go=n=>{c.stage=n;save();route().then(()=>scrollTo(0,0))};
  const pc=(g,n)=>Math.round(g/n*100)+"%";
  const nav=el("ol",{class:"steps"},STAGE.map(([n,p],i)=>el("li",{class:i<c.stage?"past":null,"aria-current":i===c.stage?"step":null},n,el("small",{},`約 ${stageMin(T)[i]} 分`))));
  const head=[el("h1",{},s.title+"衝刺"),el("p",{class:"mut"},`已用 ${Math.floor((Date.now()-c.start)/6e4)} / ${T} 分`+(ex>Date.now()?`，離考試還有 ${left(ex-Date.now())}`:"")+(c.scope?`。範圍：${c.scope}，題庫 ${qs.length} 題`:"")),nav];
  if(c.stage===0){
    const set=spread(qs,Math.min(qs.length,clamp(T*.15,5,15)));
    out.append(el("p",{},"先不要翻書，直接做。這一步只是找出你最需要補的地方。"),...quiz(set,g=>{c.pre=[g,set.length];c.used=set.map(q=>q.key);go(1)}));
  }else if(c.stage===1){
    const top=topicsIn(qs).slice(0,6),set=cs.length?[...cs].map(x=>[x,Math.random()]).sort((a,b)=>(S.cards[a[0].key]?.f.stability||0)-(S.cards[b[0].key]?.f.stability||0)||a[1]-b[1]).map(x=>x[0]).slice(0,clamp(T*.35*2,8,80)):[];
    const fast=el("details",{open:true},el("summary",{},"考點速讀"));for(const x of inPart(s,chapters(s),part).filter(x=>x.ready).sort((a,b)=>(b.points||0)-(a.points||0))){const k=condense((await chapter(s.id,x.id)).notes);if(k)fast.append(el("details",{class:"unit"},el("summary",{},el("b",{},x.title),x.points?el("small",{},x.points+" 分"):""),md(k)))}
    if(fast.childElementCount<2)fast.replaceChildren(el("p",{class:"mut"},"這一科還沒有整理重點，先靠題目找弱點。"));
    out.append(el("h2",{},"先補這些，最划算"),el("div",{class:"tw"},el("table",{class:"power"},el("thead",{},el("tr",{},["主題","考古題數","目前答對"].map(h=>el("th",{scope:"col"},h)))),el("tbody",{},top.map(t=>el("tr",{},el("th",{scope:"row"},t.k),el("td",{},""+t.past),el("td",{},t.done?`${t.good} / ${t.done}`:"未測")))))),
      el("p",{class:"mut"},"依「考古出現次數 × 你答錯的比例」排序。考古題數只算這個網站收錄的題目。"),
      fast,
      el("h2",{},"必背卡"),set.length?drill(set.map(card=>({card})),()=>out.append(el("button",{class:"pri",onclick:()=>go(2)},"下一步：打弱點"))):el("p",{},"這一科還沒有必背卡。"),
      el("p",{style:"margin-top:32px"},el("button",{onclick:()=>go(2)},"跳過，直接打弱點")));
  }else if(c.stage===2){
    const rank={};topicsIn(qs).forEach((t,i)=>rank[t.k]=i);const key=q=>{const h=S.q[q.key];return (h?h.l?2:0:1)*1000+Math.min(...(q.tags||[]).map(k=>rank[k]??999),999)};
    const pool=[...qs].filter(q=>S.q[q.key]?.l!==1).sort((a,b)=>key(a)-key(b)).slice(0,clamp(T*.35,8,60));
    if(!pool.length)out.append(el("p",{class:"big"},"所有題目最近一次都答對了，直接模擬。"),el("button",{class:"pri",onclick:()=>go(3)},"下一步：模擬考"));
    else out.append(el("p",{class:"mut"},"先出你錯過的，再出高頻主題。答錯的題目隔幾題會再出現，補對兩次才算過關。可以按數字鍵作答。"),
      drill(pool.map(q=>({q})),()=>{c.used=[...new Set([...(c.used||[]),...pool.map(q=>q.key)])];out.append(el("button",{class:"pri",onclick:()=>go(3)},"下一步：模擬考"))}),
      el("p",{style:"margin-top:32px"},el("button",{onclick:()=>go(3)},"跳過，直接模擬")));
  }else if(!c.post){
    const u=new Set(c.used),fresh=qs.filter(q=>!u.has(q.key)&&!S.q[q.key]),n=Math.min(qs.length,clamp(T*.15,5,30));let set=spread(fresh,n);const nf=set.length;
    if(set.length<n)set=shuffle([...set,...spread(qs.filter(q=>!set.includes(q)),n-set.length)]);
    out.append(el("p",{},`共 ${set.length} 題，其中 ${nf} 題沒做過。`+(nf<set.length?"做過的題目會讓分數偏高。":"")),...quiz(set,g=>{c.post=[g,set.length,nf];save();route()}));
  }else{
    const weak=topicsIn(qs).filter(t=>t.done>t.good).slice(0,5);
    out.append(el("p",{class:"big"},(c.pre?`摸底 ${pc(...c.pre)} → `:"")+`模擬 ${pc(c.post[0],c.post[1])}`),
      c.post[2]<c.post[1]?el("p",{class:"mut"},`模擬有 ${c.post[1]-c.post[2]} 題是做過的，進步幅度可能高估。`):"",
      weak.length?el("section",{},el("h2",{},"進考場前最後看這些"),el("ol",{class:"weak"},weak.map(t=>el("li",{},t.k,el("span",{class:"mut"},`目前答對 ${t.good} / ${t.done}`))))):"",
      el("div",{class:"tabs"},el("button",{class:"pri",onclick(){S.cram={...c,start:Date.now(),stage:0,used:[],pre:null,post:null};go(0)}},"再衝一輪"),el("button",{onclick(){S.cram=null;save();location.hash="#/"}},"結束")));
  }
  return [...head,out,c.post?"":el("p",{style:"margin-top:40px"},el("button",{onclick(){S.cram=null;save();location.hash="#/"}},"放棄這次衝刺"))];
}

/* 把上課內容變成心智圖的樹：每一節一枝，段落、流程、對照、想一想都往下長。所以課文補了什麼，圖就有什麼 */
function teachTree(src,sts,base){
  /* 粗體跨過切點時，兩邊各補一半 */
  const bal=l=>{let on=false;return l.map(x=>{let y=(on?"**":"")+x;if((y.split("**").length-1)%2){y+="**";on=true}else on=false;return y.replace(/\*\*\s*\*\*/g,"")}).filter(x=>x.trim())};
  const out=[],T=t=>t.replace(/\[\[[^\]]*\]\]/g,"").trim(),N=(t,ch=[])=>({t:T(t),ch});let cur=null;
  const colon=t=>{const m=/^((?:[^：。（]|（[^）]*）){1,22})：(.+)$/.exec(t);return m&&(m[1].split("**").length%2)?[m[1],m[2]]:null};
  const leaf=t=>{const c=colon(t);if(!c)return N(t);const p=bal(c[1].split("；").map(x=>x.trim()).filter(Boolean));return N(c[0],p.map(x=>N(x)))};
  const sent=t=>{const o=[];let b="",q=0;for(const x of t){b+=x;if(x==="（")q++;if(x==="）")q--;if(x==="。"&&!q){o.push(b.slice(0,-1));b=""}}if(b.trim())o.push(b);return bal(o.map(x=>x.trim()).filter(Boolean))};let head=null;
  for(const l of src.split("\n")){
    const m=/^::(\w+) ?(.*)$/.exec(l);
    if(l.startsWith("## ")){const i=out.length+1,x=sts["s"+i],h=l.slice(3).replace(/^\d+\. /,"");cur=N("");cur.sec=i;cur.h=h;cur.past=x?.past||0;cur.url=base+"/s"+i;out.push(cur);continue}
    if(!cur||!l.trim()||l.startsWith("> "))continue;
    if(/^\|/.test(l)){const c=l.split("|").slice(1,-1).map(x=>x.trim());if(c.every(x=>/^:?-+:?$/.test(x)))continue;if(!head){head=c;continue}cur.ch.push(N(c[0]||head[0],c.slice(1).map((x,i)=>x&&N(head[i+1]?`${head[i+1]}：${x}`:x)).filter(Boolean)));continue}head=null;
    if(!m){const a=sent(l.replace(/^- /,""));if(!a.length)continue;let n=leaf(a[0]);cur.ch.push(n);a.slice(1).forEach(x=>{/* 另起一個名詞的句子和前一句同層，補充說明才往下掛 */if(/^\*\*[^*]{1,24}\*\*[^：。]{0,10}：/.test(x))cur.ch.push(n=leaf(x));else n.ch.push(leaf(x))});continue}
    const [,k,x]=m,cut=(t,c)=>{const i=t.indexOf(c);return i<0?[t.trim(),""]:[t.slice(0,i).trim(),t.slice(i+c.length).trim()]};
    if(k==="vs")cur.ch.push(Object.assign(N("比一比"),{tag:"vs",ch:x.split("||").map(p=>{const [a,b]=cut(p,"|");return N(a,b.split(";").filter(y=>y.trim()).map(y=>leaf(y)))})}));
    else if(k==="flow")cur.ch.push(Object.assign(N("逐一看"),{tag:"flow",ch:x.split(" > ").map((p,i)=>{const [a,b]=cut(p,"|");return N(`${i+1}. ${a}`,b?bal(b.split("；")).map(y=>N(y)):[])})}));
    else if(k==="case"){const p=x.split("||").map(y=>y.trim());cur.ch.push(Object.assign(N(p[1]),{tag:"ask",ch:[...p[2].split(" > "),p[3]].map(y=>N(y))}))}
    else if(k==="vary")cur.ch.push(N("兩種說法",x.split("||").map(p=>cut(p,"|")).filter(p=>p[0]!=="來源"&&p[1]).map(p=>N(`${p[0]}：${p[1]}`))));
    else if(k==="ask"){const [q,a]=cut(x,"||");cur.ch.push(Object.assign(N(q),{tag:"ask",ch:sent(a).map(y=>N(y))}))}
  }
  const ord=/^::order ([\d,]+)$/m.exec(src)?.[1].split(",").map(Number);if(ord&&ord.length===out.length)out.sort((a,b)=>ord.indexOf(a.sec)-ord.indexOf(b.sec));
  return out;
}
/* 心智圖（markmap）。有上課內容就用上課內容長，另外留一張精簡版 */
async function mindmap(title,d,k){
  const root={content:title,children:[]},st=[[0,root]],txt=t=>html(marked.parseInline(t.replace(/==(.+?)==/g,"$1").replace(/【[^】]+】/g,""))),big=!!(d.map||d.teach);
  const cut=t=>t.length>46?t.slice(0,45).replace(/[*`]+$/,"")+"…":t;
  const paint=(n,c)=>{n.payload={c};n.children.forEach(x=>paint(x,c))};
  const full=()=>{const R={content:txt(title),children:[]},sts=Object.fromEntries(secStats(d.qs).map(x=>[x.k.split("/").pop(),x]));
    const conv=n=>({content:n.sec?`<a class="mh" href="${n.url}">${txt(n.h)}</a>${n.past?`<small class="mt">考過 ${n.past} 題</small>`:""}`:(n.tag==="ask"?'<small class="mt">想一想</small>':"")+(n.tag==="vs"||n.tag==="flow"?`<span class="mk">${n.t}</span>`:txt(n.t)),children:n.ch.map(conv)});
    R.children=teachTree(d.teach,sts,"#/"+k).map(conv);R.children.forEach((n,i)=>paint(n,i));return R};
  const brief=()=>{const R={content:"",children:[]},l=d.map.split("\n").filter(x=>x.trim());R.content=txt(l[0].trim());const q=[[0,R]];for(const x of l.slice(1)){const p=x.search(/\S/),n={content:txt(x.trim()),children:[]};while(q[q.length-1][0]>=p)q.pop();q[q.length-1][1].children.push(n);q.push([p,n])}R.children.forEach((n,i)=>paint(n,i));return R};
  if(!big)for(const k of marked.lexer(d.notes)){
    const top=()=>st[st.length-1][1];
    if(k.type==="heading"){while(st[st.length-1][0]>=k.depth)st.pop();const n={content:txt(k.text),children:[]};top().children.push(n);st.push([k.depth,n])}
    else if(k.type==="list")k.items.forEach(i=>top().children.push({content:txt(cut(i.text.split("\n")[0].replace(/\*\*/g,""))),children:[]}));
    else if(k.type==="paragraph")k.text.split("\n").forEach(l=>{const m=/^(?:【[^】]+】\s*)?\*\*(.+?)\*\*/.exec(l);const t=/^【/.test(l)?l.replace(/\*\*/g,""):m&&m[1];if(t)top().children.push({content:txt(cut(t.replace(/==/g,""))),children:[]})});
    else if(k.type==="table")k.rows.forEach(r=>top().children.push({content:txt(cut(r[0].text.replace(/\*\*/g,""))),children:[]}));
  }
  const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");svg.setAttribute("class","mm");svg.setAttribute("aria-label",title+"心智圖");
  const w=el("div",{class:"mmw"+(big?" big":"")},svg);
  await lib("assets/vendor/d3.min.js");await lib("assets/vendor/markmap-view.js");
  const css=getComputedStyle(document.documentElement),pal=big?dark()||S.mode==="sprint"?["#6fd3a6","#8dbaff","#ffbe6b","#ff8a80","#c9a7ff","#7fd6e0"]:["#1a6b4d","#1c5fa8","#9a5b00","#b3261e","#6b3fa0","#0f7480"]:["--art","--vein","--ok","--mut"].map(v=>css.getPropertyValue(v).trim());
  const small=innerWidth<700;let kind=d.teach?"full":"brief",lv=1,m,only=null,tree=null;
  const deep=n=>1+Math.max(0,...n.children.map(deep)),count=n=>1+n.children.reduce((a,x)=>a+count(x),0);
  const load=()=>big?kind==="full"?full():brief():root;
  /* fold：0 展開、1 收合。lv 是展開到第幾層；單看一枝時全部展開 */
  const draw=async()=>{if(!m)return;const R=structuredClone(tree),t=only==null?R:R.children[only];const f=(n,k)=>{n.payload={...n.payload,fold:n.children.length&&k>=(only==null?lv:9)?1:0};n.children.forEach(x=>f(x,k+1))};f(t,0);await m.setData(t);await new Promise(r=>setTimeout(r,60));await see();bar()};
  /* 對齊畫面。整張太大時不縮到看不清楚，停在讀得到的大小，從最上面開始 */
  const see=async(all)=>{await m.fit();const k=d3.zoomTransform(svg).k,K=small?.72:.8;if(all||k>=K*.8)return;const b=svg.querySelector("g").getBBox();d3.select(svg).call(m.zoom.transform,d3.zoomIdentity.translate(18-b.x*K,18-b.y*K).scale(K))};
  const tools=el("div",{class:"mmt"}),note=el("p",{class:"mut mmn"}),B=(t,on,press,dis)=>el("button",{type:"button","aria-pressed":press==null?null:String(press),disabled:dis||null,onclick:on},t);
  const bar=()=>{const D=deep(tree)-1;tools.replaceChildren(...[
    d.teach&&d.map?el("div",{class:"seg3"},B("細項",()=>{kind="full";only=null;lv=1;tree=load();draw()},kind==="full"),B("精簡",()=>{kind="brief";only=null;lv=9;tree=load();draw()},kind==="brief")):null,
    big?el("div",{class:"tabs"},B("收一層",()=>{lv=Math.max(1,Math.min(lv,D)-1);draw()},null,only!=null||lv<=1),B("展開一層",()=>{lv=Math.min(D,lv+1);draw()},null,only!=null||lv>=D),B("看全圖",()=>see(1)),B(w.classList.contains("max")?"縮回去":"放大",()=>{const on=w.parentElement.classList.toggle("mmax");w.classList.toggle("max",on);document.documentElement.classList.toggle("nomove",on);setTimeout(()=>{see();bar()},60)})):null,
    kind==="full"&&big?el("label",{class:"mmo"},"只看",el("select",{onchange(){only=this.value===""?null:+this.value;draw()}},el("option",{value:"",selected:only==null},"整章"),tree.children.map((n,i)=>el("option",{value:i,selected:only===i},`${i+1}. ${plainH(n.content)}`))),B("下一節",()=>{only=only==null?0:(only+1)%tree.children.length;draw()})):null].filter(Boolean));
    note.textContent=kind==="full"&&big?`共 ${count(tree)-1} 個重點，從上課內容長出來。點圓點開合，點標題回到那一節。`:"點圓點展開或收合，拖曳可移動，滾輪或雙指縮放。"};
  const plainH=h=>{const x=el("span");x.innerHTML=h;x.querySelectorAll(".mt").forEach(y=>y.remove());return x.textContent};
  tree=load();if(kind==="brief")lv=9;bar();
  const wrap=el("div",{class:"mmb"},tools,w);
  setTimeout(()=>{m=markmap.Markmap.create(svg,{duration:0,maxWidth:small?230:300,initialExpandLevel:-1,spacingVertical:big?7:5,spacingHorizontal:small?50:70,color:n=>pal[n.payload?.c!=null?n.payload.c%pal.length:(+(n.state?.path||"").split(".")[1]||0)%pal.length]});draw()});
  LEAVE=()=>document.documentElement.classList.remove("nomove");
  return [wrap,note];
}

/* ---------- 練習區：篩選 ---------- */
const KIND={all:"全部",neg:"否定題",combo:"組合題",case:"情境題",img:"圖片題",multi:"複選題"};
const HOW={one:"逐題看答案",set:"整組批改",flip:"翻卡"};
const kind=q=>/①/.test(q.stem)?"combo":/錯誤|不正確|不是|不屬|無關|不適當|不恰當|不可能|不會|不包括|不包含|最不|最無|EXCEPT|NOT |FALSE|WRONG|wrong|false/.test(q.stem)?"neg":/\d+\s*歲|病人|患者|year-old|patient/.test(q.stem)?"case":"plain";
const seg=(name,opts,val,on)=>el("div",{class:"fld",role:"group","aria-label":name},el("span",{},name),el("div",{class:"tabs"},Object.entries(opts).map(([k,t])=>el("button",{type:"button","aria-pressed":String(k===String(val)),onclick:()=>on(k)},t))));
/* 下拉選單 */
const pickOne=(id,name,opts,val,on)=>el("div",{class:"fld"},el("label",{for:id},name),el("select",{id,onchange(){on(this.value)}},opts.map(([v,t,sub])=>sub?el("optgroup",{label:t},sub.map(([a,b])=>el("option",{value:a,selected:a===val},b))):el("option",{value:v,selected:v===val},t))));
let PFO=false,PFC;
async function practice(sid,only){
  const s=subject(sid),cs=(only?chapters(s):inPart(s,withNat(s,chapters(s)))).filter(c=>c.ready),pool=[];for(const c of cs)for(const q of (await chapter(sid,c.id)).qs)pool.push({q,c:c.id});
  const papers=[...new Set(pool.filter(x=>isPast(x.q)).map(x=>x.q.source))].sort((a,b)=>a.localeCompare(b,"zh-Hant",{numeric:true})),f=S.pf[sid]={paper:"",ch:[],src:"all",st:"all",lv:"",kind:"all",kw:"",n:"20",how:"one",...S.pf[sid]};if(only&&cs.some(c=>c.id===only)&&f.last!==only){f.ch=[only];f.last=only}
  f.ch=f.ch.filter(x=>cs.some(c=>c.id===x));if(!papers.includes(f.paper))f.paper="";if(f.st==="sure"){f.st="bad";f.lv="sure"}if(f.st==="low"){f.st="fav";f.lv="low"}/* v61 以前的選項 */
  const ST={sure:q=>S.conf?.[q.key]===3&&!S.guess?.[q.key],low:q=>S.q[q.key]?.l===1&&S.guess?.[q.key]},stOk=q=>f.st==="all"||(f.st==="new"?!S.q[q.key]:f.st==="bad"?S.q[q.key]?.l===0&&(f.lv!=="sure"||ST.sure(q)):f.lv==="low"?ST.low(q):S.fav[q.key]&&(!f.lv||lvOf(q.key)===+f.lv));await Trust.load().catch(()=>{});
  const all=()=>{const w=f.kw.trim().toLowerCase();return pool.filter(({q,c})=>(!f.ch.length||f.ch.includes(c))&&(f.src==="all"||(f.src==="nat"?isNat(q):f.src==="past"?isPast(q)&&!isNat(q):f.src==="rep"?q.rep?.length:f.src==="dbt"?Trust.doubt(q.key):!isPast(q)))&&(!f.paper||q.source===f.paper)
    &&stOk(q)&&(f.kind==="all"||(f.kind==="img"?q.image||q.fig:f.kind==="multi"?isMulti(q):kind(q)===f.kind))&&(!w||(q.stem+q.options.join(" ")+(q.tags||[]).join(" ")+(q.explain||"")+(q.zh||"")+(q.ozh||[]).join(" ")+q.source).toLowerCase().includes(w))).map(x=>x.q)},hits=()=>langPool(all());
  const out=el("div"),body=el("div",{class:"filter"});
  const draw=()=>{save();const h=hits(),n=f.n==="all"?h.length:Math.min(+f.n,h.length),set=k=>v=>{f[k]=v;draw()};
    const chs=cs.length>1?el("div",{class:"tabs"},cs.map(c=>el("button",{type:"button","aria-pressed":String(f.ch.includes(c.id)),onclick(){f.ch=f.ch.includes(c.id)?f.ch.filter(x=>x!==c.id):[...f.ch,c.id];draw()}},c.title))):null,
      src=[["all","全部"],["past","學校考古",x=>isPast(x)&&!isNat(x)],["rep","重複考過的",x=>x.rep?.length],["new","練習題",x=>!isPast(x)],["nat","國考",isNat],["dbt","答案有爭議",x=>Trust.doubt(x.key)]].filter(([k,,t])=>!t||f.src===k||pool.some(x=>t(x.q))),
      sub=f.st==="bad"&&pool.some(x=>S.q[x.q.key]?.l===0&&ST.sure(x.q))?{"":"全部答錯的",sure:"有把握卻答錯"}:f.st==="fav"?Object.fromEntries([["","全部收藏"],...[3,2,1].filter(n=>f.lv===""+n||pool.some(x=>lvOf(x.q.key)===n)).map(n=>[n+" ",`不熟 ${n}`]),...(f.lv==="low"||pool.some(x=>ST.low(x.q))?[["low","答對但不熟"]]:[])]):null,
      more=[f.kw.trim()&&`「${f.kw.trim()}」`,f.paper||(f.src!=="all"&&src.find(x=>x[0]===f.src)?.[1]),f.kind!=="all"&&KIND[f.kind],natOn(s)&&both(s)&&"含國考",f.how!=="one"&&HOW[f.how]].filter(Boolean),
      sum=el("summary",{},el("b",{},"更多設定"),el("small",{},more.join("．")||"關鍵字、考卷、題型、語言"));
    /* toggle 事件會慢一拍，重畫前直接看畫面上是開還是關 */
    const od=body.querySelector(".opts"),cd=body.querySelector(".chs");if(od)PFO=od.open;if(cd)PFC=cd.open;const wasP=PFO,wasC=PFC;
    body.replaceChildren(
      seg("練哪些",{all:"全部",new:"沒做過",bad:"答錯過",fav:"收藏"},f.st,v=>{f.st=v;f.lv="";draw()}),
      sub&&Object.keys(sub).length>1?seg("其中",sub,f.lv&&f.lv!=="sure"&&f.lv!=="low"?f.lv+" ":f.lv,v=>{f.lv=v.trim();draw()}):"",
      chs?el("details",{class:"unit chs",open:(wasC??(innerWidth>760&&cs.length<=6&&!LAND.matches))||null,ontoggle(){PFC=this.open}},el("summary",{},el("b",{},"章節"),el("small",{},!f.ch.length?`全部 ${cs.length} 章`:f.ch.length<3?cs.filter(c=>f.ch.includes(c.id)).map(c=>c.title).join("、"):`選了 ${f.ch.length} 章`)),el("p",{class:"mut"},"可以選好幾章，不選就是全部。"),chs):"",
      seg("題數",{5:"5",10:"10",20:"20",30:"30",50:"50",all:"全部"},f.n,set("n")),
      share(h,n)?el("p",{class:"mut"},share(h,n)):"",
      el("div",{class:"tabs"},h.length?el("button",{class:"pri go",onclick(){const l=evenly(h,n);if(f.how!=="set")return goRun(l.map(q=>({q,flip:f.how==="flip"||undefined})),{back:[only?`#/practice/${sid}/${only}`:"#/practice/"+sid,"回篩選"]});panel.replaceWith(out);out.replaceChildren(el("p",{},el("button",{onclick:route},"回到篩選")),...quiz(l));scrollTo(0,0)}},`開始，${n} 題`):null,el("span",{class:"mut","aria-live":"polite",style:"align-self:center"},h.length?`符合 ${h.length} 題`:"沒有符合的題目，放寬條件試試。")),
      el("details",{class:"unit opts",open:wasP||null,ontoggle(){PFO=this.open}},sum,
        el("div",{class:"fld"},el("label",{for:"pk2"},"關鍵字"),kw),
        pickOne("pp","出處",[...src.map(([k,n])=>["@"+k,n]),...(papers.length>1?[[0,"只看一份考卷",papers.map(p=>[p,p])]]:[])],f.paper||"@"+f.src,v=>{v[0]==="@"?(f.src=v.slice(1),f.paper=""):(f.src="all",f.paper=v);draw()}),
        pickOne("pt","題型",Object.entries(KIND),f.kind,set("kind")),
        langPick(all(),draw),seg("作答方式",HOW,f.how,set("how")),both(s)&&!only?natSwitch():null,
        more.length?el("p",{},el("button",{type:"button",class:"lnk",onclick(){Object.assign(f,{paper:"",src:"all",kind:"all",kw:"",how:"one"});kw.value="";const n=S.natq;S.natq=false;save();n&&both(s)&&!only?route():draw()}},"清掉這些設定")):null))};
  const kw=el("input",{type:"search",id:"pk2",value:f.kw,placeholder:"例如：等容收縮、IgA、112-1",onchange(){if(f.kw!==kw.value){f.kw=kw.value;draw()}},onkeydown(e){if(e.key==="Enter"){e.preventDefault();if(f.kw!==kw.value){f.kw=kw.value;draw();kw.focus()}}}});
  const panel=el("section",{class:"filter pfl"},body);draw();
  return [el("p",{class:"mut"},el("a",{href:"#/"+sid},s.title)),el("h1",{},"練習"),only?null:parts(s),panel];
}

/* ---------- 模擬考：國考真卷、比例抽題、照配分出題 ---------- */
const NATN={1:{anat:31,embryo:5,histo:10,physio:27,biochem:27},2:{micro:28,para:7,ph:15,pharm:25,path:25}};
const MED={1:"醫學（一）",2:"醫學（二）"};
async function startExam(o){S.ex={ans:{},flag:{},at:0,start:Date.now(),...o};save();if(location.hash==="#/exam/run")route();else location.hash="#/exam/run"}
async function natPaper(id){await warm(subject("nat-1"));const w=+id.slice(-1),l=[];for(const c of Object.keys(NATN[w]))l.push(...(await chapter("nat-1",c)).all.filter(q=>q.id.startsWith(id+"-")));l.sort((a,b)=>a.num-b.num);return startExam({title:`${id.slice(0,-2)} 國考 ${MED[w]}`,keys:l.map(q=>q.key),min:120})}
async function natMix(w){await warm(subject("nat-1"));const l=[];for(const [c,n] of Object.entries(NATN[w]))l.push(...spread((await chapter("nat-1",c)).qs,n));return startExam({title:"國考隨機卷 "+MED[w],keys:l.map(q=>q.key),min:120})}
async function mockPaper(sid,m){
  const {qs}=await bank(sid,"all",1),used=new Set(qs.filter(q=>isMulti(q)||q.accept).map(q=>q.key)),keys=[],pts=[];
  for(const x of m.sections){const [a]=[x.chapters||[]],p=qs.filter(q=>!used.has(q.key)&&(!a.length||a.some(c=>c==="nat"?isNat(q):q.key.startsWith(sid+"/"+c+"/")))&&(!x.tags||(q.tags||[]).some(t=>x.tags.includes(t))));for(const q of spread(p,x.n)){used.add(q.key);keys.push(q.key);pts.push(x.points/x.n)}}
  return startExam({title:m.title,keys,pts,min:m.minutes});
}
/* 自己出一份：科目 → 期中／期末 → 章節 → 來源 → 題數 */
let MKO=false;
async function maker(ready,id){
  const m=S.mk={sid:"",ch:{},src:"all",n:"20",...S.mk};if(id&&ready.some(([s])=>s.id===id))m.sid=id;
  if(!ready.some(([s])=>s.id===m.sid)){const T=S.term||IX.now;m.sid=(ready.find(([s])=>s.term===T)||ready[0])[0].id}
  const box=el("div",{class:"start filter"});
  const draw=async()=>{const sid=m.sid,s=subject(sid),{qs}=await bank(sid,partOf(s));if(sid!==m.sid)return;save();
    const pool0=qs.filter(q=>!isMulti(q)&&!q.accept),pool=langPool(pool0),has=new Set(pool.map(chOf)),cs=inPart(s,withNat(s,chapters(s))).filter(c=>has.has(c.id)),ch=(m.ch[sid]||[]).filter(x=>has.has(x));
    const h=pool.filter(q=>(!ch.length||ch.includes(chOf(q)))&&(m.src==="all"||(m.src==="past"?isPast(q)&&!isNat(q):S.q[q.key]?.l!==1))),n=Math.min(+m.n,h.length),e=[...new Set(s.chapters.map(c=>c.exam).filter(Boolean))].sort(byPart);
    const set=k=>v=>{m[k]=v;draw()},pt=partOf(s),name=ch.length===1?cs.find(c=>c.id===ch[0]).title:(pt==="all"?"":pt)+(ch.length?`自選 ${ch.length} 章`:"模擬考");
    const od=box.querySelector(".opts");if(od)MKO=od.open;box.replaceChildren(
      el("div",{class:"fld"},el("label",{for:"ms"},"科目"),el("select",{id:"ms",onchange(){m.sid=this.value;draw()}},ready.map(([x])=>el("option",{value:x.id,selected:x.id===sid},x.title)))),
      e.length?el("div",{class:"fld",role:"group","aria-label":"考試範圍"},el("span",{},"考試範圍"),el("div",{class:"seg3"},[...e,"all"].map(p=>el("button",{type:"button","aria-pressed":String(pt===p),onclick(){S.part[sid]=p;m.ch[sid]=[];draw()}},p==="all"?"全部":p)))):"",
      seg("題數（每題約 48 秒）",{5:"5",10:"10",20:"20",30:"30",50:"50",80:"80",100:"100"},m.n,set("n")),
      el("div",{class:"tabs"},h.length?el("button",{class:"pri go",type:"button",onclick(){const l=evenly(h,n);startExam({title:`${s.title}：${name}`,keys:l.map(q=>q.key),pts:l.map(()=>100/l.length),min:Math.max(3,Math.round(l.length*.8))})}},`開始，${n} 題`):null,el("span",{class:"mut","aria-live":"polite",style:"align-self:center"},h.length?`範圍內有 ${h.length} 題`:"這個範圍沒有符合的題目，換個條件試試。")),
      share(h,n)?el("p",{class:"mut"},share(h,n)):"",
      el("details",{class:"unit opts",open:MKO||null,ontoggle(){MKO=this.open}},el("summary",{},el("b",{},"更多設定"),el("small",{},[ch.length?`自選 ${ch.length} 章`:"全部章節",{all:"全部題目",past:"只要考古",todo:"沒做過和答錯過"}[m.src],natOn(s)?"含國考":null].filter(Boolean).join("．"))),
      cs.length>1?el("div",{class:"fld",role:"group","aria-label":"章節"},el("span",{},"章節（可複選，不選就是上面的整個範圍）"),el("div",{class:"tabs"},cs.map(c=>el("button",{type:"button","aria-pressed":String(ch.includes(c.id)),onclick(){m.ch[sid]=ch.includes(c.id)?ch.filter(x=>x!==c.id):[...ch,c.id];draw()}},c.title)),ch.length?el("button",{type:"button",class:"moreq",onclick(){m.ch[sid]=[];draw()}},"清除"):null)):"",
      langPick(pool0.filter(q=>!ch.length||ch.includes(chOf(q))),draw),
      seg("題目",{all:"全部",past:"只要學校考古",todo:"沒做過和答錯過"},m.src,set("src")),both(s)?natSwitch(draw):""))};
  await draw();return box;
}
async function examRun(){
  const e=S.ex;if(!e)return [el("h1",{},"沒有進行中的考卷"),el("a",{class:"btn",href:"#/exam"},"選一份考卷")];
  const qs=[];for(const k of e.keys)qs.push(await find(k));const end=e.start+e.min*6e4;
  const clock=el("strong",{class:"timer"}),grid=el("div",{class:"grid2",role:"group","aria-label":"題號"}),view=el("div"),done=()=>Object.keys(e.ans).length;let over=false;
  const finish=()=>{if(over)return;over=true;const used=Math.min(e.min,Math.round((Date.now()-e.start)/6e4)),by={};let sc=0,full=0;
    qs.forEach((q,i)=>{const w=e.pts?.[i]??1,p=e.ans[i]==null?[]:[e.ans[i]],ok=q.void||right(q,p);full+=w;if(ok)sc+=w;const n=subject(q.key.split("/")[0]).chapters.find(c=>c.id===q.key.split("/")[1])?.title||"其他";(by[n]||=[0,0])[1]++;by[n][0]+=ok?1:0;if(p.length&&!q.void)grade(q.key,ok)});
    const bad=qs.filter((q,i)=>!q.void&&!right(q,e.ans[i]==null?[]:[e.ans[i]])).map(q=>q.key);
    S.exh.unshift({t:Date.now(),title:e.title,sc:Math.round(sc*10)/10,full:Math.round(full*10)/10,used,by,bad});S.exh.length=Math.min(S.exh.length,40);S.ex=null;save();location.hash="#/exam/result"};
  const tick=()=>{if(!clock.isConnected||over)return;const s=Math.max(0,Math.round((end-Date.now())/1e3));clock.textContent=`${Math.floor(s/60)}:${String(s%60).padStart(2,"0")}`;clock.classList.toggle("low",s<600);if(!s){finish();return}setTimeout(tick,1e3)};
  const btns=qs.map((q,i)=>el("button",{onclick(){e.at=i;moved=true;show()}},""+(i+1)));grid.append(...btns);
  const paint=()=>btns.forEach((b,i)=>{b.className=(e.ans[i]!=null?"did ":"")+(e.flag[i]?"flag ":"");i===e.at?b.setAttribute("aria-current","true"):b.removeAttribute("aria-current");b.setAttribute("aria-label",`第 ${i+1} 題${e.ans[i]!=null?"，已作答":""}${e.flag[i]?"，待檢查":""}`)});
  let armed=false;const sub=el("button",{class:"pri",onclick(){const left=qs.length-done();if(left&&!armed){armed=true;this.textContent=`還有 ${left} 題沒寫，再按一次交卷`;return}finish()}},"交卷");
  let moved=false;function show(){const i=e.at,q=qs[i];save();paint();const go=n=>{e.at=Math.max(0,Math.min(qs.length-1,n));moved=true;show()};
    view.replaceChildren(el("div",{class:"qcard"},el("div",{class:"meta"},el("span",{},`第 ${i+1} / ${qs.length} 題`),el("button",{class:"fav","aria-pressed":String(!!e.flag[i]),onclick(){e.flag[i]?delete e.flag[i]:e.flag[i]=1;show()}},e.flag[i]?"取消待檢查":"標記待檢查"),zhbtn(q)),el("p",{class:"stem"},stem(q)),
      q.fig?el("p",{class:"mut"},"這題原卷有附圖，本站沒有收錄。可到 ",el("a",{href:"https://wwwq.moex.gov.tw/exam/wFrmExamQandASearch.aspx",target:"_blank",rel:"noopener"},"考選部試題查詢")," 看原圖。"):null,q.image?PIC(q):null,
      q.options.map((o,k)=>el("button",{class:"ans","aria-pressed":String(e.ans[i]===k),onclick(){e.ans[i]===k?delete e.ans[i]:e.ans[i]=k;show()}},el("span",{class:"ltr"},"ABCDEF"[k]),el("span",{},opt(q,k))))),
      el("div",{class:"tabs exnav"},el("button",{disabled:i?null:true,onclick:()=>go(i-1)},"上一題"),i<qs.length-1?el("button",{class:"pri",onclick:()=>go(i+1)},"下一題")
        :el("button",{class:"pri",onclick(){sub.scrollIntoView({block:"center",behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"auto":"smooth"});sub.focus({preventScroll:true})}},"寫完了，去交卷")));
    /* 題目長短不一，換題後把題幹帶回畫面上 */
    if(moved&&view.isConnected){const y=view.getBoundingClientRect().top;if(y<0)scrollTo({top:scrollY+y-70,behavior:"instant"})}moved=false}
  const key=ev=>{if(!view.isConnected){removeEventListener("keydown",key);return}if(ev.ctrlKey||ev.metaKey||/INPUT/.test(ev.target.tagName)||ev.key==="Enter"&&ev.target===sub)return;if(ev.key==="Enter"&&!onCtl(ev)&&e.at===qs.length-1){ev.preventDefault();view.querySelector(".exnav .pri").click();return}const k=Math.max("1234".indexOf(ev.key),"abcd".indexOf(ev.key.toLowerCase()));if(k>=0){e.ans[e.at]=k;show()}else if(ev.key==="ArrowRight"||ev.key==="Enter"&&!onCtl(ev)){ev.preventDefault();e.at=Math.min(qs.length-1,e.at+1);show()}else if(ev.key==="ArrowLeft"){e.at=Math.max(0,e.at-1);show()}else if(ev.key.toLowerCase()==="f"){e.flag[e.at]?delete e.flag[e.at]:e.flag[e.at]=1;show()}};addEventListener("keydown",key);
  show();setTimeout(tick);
  return [el("div",{class:"exhead"},el("h1",{},e.title),clock),el("div",{class:"exam"},view,el("aside",{},el("p",{class:"mut"},"題號。實心是已作答，有框是待檢查。"),grid,el("div",{class:"tabs"},sub,el("button",{onclick(){if(this.dataset.a){over=true;S.ex=null;save();location.hash="#/exam"}else{this.dataset.a=1;this.textContent="再按一次放棄"}}},"放棄"))))];
}

/* ---------- 遮住答案 ---------- */
function masker(root){
  const cells=[...root.querySelectorAll("mark,td:not(:first-child)")].filter(c=>!c.closest("td mark")||c.tagName==="TD");let on=false;
  const hide=(c,h)=>{c.classList.toggle("cov",h);h?(c.tabIndex=0,c.setAttribute("role","button"),c.setAttribute("aria-label","已遮住，按一下翻開")):(c.removeAttribute("tabindex"),c.removeAttribute("role"),c.removeAttribute("aria-label"))};
  const flip=e=>{const c=e.target.closest(".cov");if(c&&(e.type==="click"||e.key==="Enter"||e.key===" ")){e.preventDefault();hide(c,false)}};root.addEventListener("click",flip);root.addEventListener("keydown",flip);
  return el("div",{class:"tabs noprint"},el("button",{"aria-pressed":"false",onclick(){on=!on;cells.forEach(c=>hide(c,on));this.setAttribute("aria-pressed",String(on));this.textContent=on?"全部翻開":"遮住答案"}},"遮住答案"),el("button",{onclick:()=>print()},"列印"));
}
const bars=(l,link)=>{const mx=Math.max(1,...l.map(x=>x[1]));return el("ol",{class:"hotlist"},l.map(([k,n,t])=>el("li",{},el("span",{},link?el("a",{href:link(k)},k):k),el("i",{style:`width:${n/mx*100}%`,"aria-hidden":"true"}),el("small",{},t||n+" 題"))))};
/* 記憶曲線與學習曲線：用逐次作答紀錄算 */
function curves(){
  const by={};S.log.forEach(([k,t,ok])=>(by[k]||=[]).push([t,ok]));const G=["一天內","1–3 天","3–7 天","7–14 天","14–30 天","30 天以上"],E=[1,3,7,14,30,1e9],g=G.map(()=>[0,0]),n=[[0,0],[0,0],[0,0],[0,0]];let rep=0;
  Object.values(by).forEach(l=>l.forEach(([t,ok],i)=>{const m=n[Math.min(i,3)];m[1]++;m[0]+=ok;if(i){rep++;const d=(t-l[i-1][0])/DAY,x=g[E.findIndex(e=>d<e)];x[1]++;x[0]+=ok}}));
  if(rep<10)return el("section",{},el("h2",{},"記憶曲線"),el("p",{class:"mut"},`重做過的題目累積到 10 次就會出現，目前 ${rep} 次。`));
  const tb=(h,L,v)=>el("div",{class:"tw"},el("table",{class:"power"},el("thead",{},el("tr",{},[h,"答對率","次數"].map(x=>el("th",{scope:"col"},x)))),el("tbody",{},L.map((x,i)=>v[i][1]?el("tr",{},el("th",{scope:"row"},x),el("td",{class:"bar"},el("span",{class:"track"},el("i",{style:`width:${v[i][0]/v[i][1]*100}%`})),Math.round(v[i][0]/v[i][1]*100)+"%"),el("td",{},""+v[i][1])):null))));
  return el("section",{},el("h2",{},"記憶曲線"),el("p",{class:"mut"},"同一題隔多久再做，還答對多少。"),tb("間隔",G,g),el("h2",{},"學習曲線"),el("p",{class:"mut"},"同一題做到第幾次，答對多少。"),tb("第幾次",["第 1 次","第 2 次","第 3 次","第 4 次以上"],n));
}

const terms=t=>{const has=x=>x.id===t||IX.subjects.some(s=>s.term===x.id&&chapters(s).some(c=>c.ready)),B=x=>el("button",{"aria-pressed":String(x.id===t),onclick(){S.term=x.id;save();route()}},x.title),no=IX.terms.filter(x=>!has(x)),box=el("div",{class:"tabs terms",role:"group","aria-label":"選擇學期"},IX.terms.filter(has).map(B));if(no.length)box.append(el("button",{type:"button",class:"moreq","aria-label":"還沒有教材的學期",onclick(){this.replaceWith(...no.map(B))}},"其他"));return box};
/* 小紅血球的臉 */
const FACE=[["M34 54q5 5 10 0M56 54q5 5 10 0","M42 66q8 8 16 0"],["M35 50v6M61 50v6","M44 66q6 5 12 0"],["M34 52h10M56 52h10","M46 68q4-4 8 0"],["M34 50l8 4-8 4M66 50l-8 4 8 4","M42 65q8 10 16 0z"],["M28 40l16 9M72 40l-16 9M38 56v3M62 56v3","M40 74q10-11 20 0"],["M28 40l16 9M72 40l-16 9M38 56v3M62 56v3","M39 66h22v10h-22zM46 66v10M54 66v10"]];
/* 紅血球的圖，第 i 種表情。平時是正常的雙凹圓盤，衝刺（4 以後）是長刺的棘狀紅血球 */
const SPIKE="M50.0 12.2L59.0 21.7L72.1 17.0L75.1 29.1L89.1 30.2L85.3 42.2L97.1 49.0L87.5 58.0L94.4 68.8L81.1 72.9L81.5 85.3L67.6 83.5L61.4 94.6L50.0 87.3L38.6 94.6L32.4 83.5L18.5 85.3L18.9 72.9L5.6 68.8L12.5 58.0L2.9 49.0L14.7 42.2L10.9 30.2L24.9 29.1L27.9 17.0L41.0 21.7z";
/* 0–3 平時；4、5 衝刺，綁頭帶；6、7 連錯或考砸，長刺的棘狀紅血球 */
const BAND=`<path class="hb" d="M13 40 2 27 17 31 21 38zM12 42-3 45 12 52 20 44z"/><path class="hb" d="M10 40Q28 21 52 21T91 37L94 47Q74 31 52 31T7 51z"/>`;
const rbcs=(i,d)=>{const k=i>5?i-2:i;return `<svg viewBox="0 0 100 100">${i>5?`<path d="${SPIKE}" class="c1 sp"/>`:`<ellipse cx="50" cy="54" rx="44" ry="38" class="c1"/>`}<ellipse cx="50" cy="55" rx="31" ry="25" class="c2"/>${i>3&&i<6?BAND:""}<circle cx="28" cy="64" r="5" class="ck"/><circle cx="72" cy="64" r="5" class="ck"/><path d="${FACE[k][0]}" class="ey"/><path d="${FACE[k][1]}" class="mo"/>${i<4&&window.Dress?.small(d)||""}</svg>`};
/* 衝刺首頁的大圖：綁頭帶往右衝 */
const RUNNER=`<svg class="runner" viewBox="0 0 460 300" aria-hidden="true"><g transform="rotate(-9 250 150)"><g class="lines"><path d="M-30 92h150M30 150h70M-60 196h190M10 240h120"/><path class="thin" d="M300 18h110M396 96h84M400 214h64"/></g><path class="leg" d="M206 224q-26 22-54 16M296 226q20 24 48 16"/><path class="shoe" d="M160 226l-30 2q-16 10-6 24l36 2q10-14 0-28zM338 226l18 0 28 12q10 10 0 18l-46 2q-10-16 0-32z"/><path class="hb" d="M166 104q-40-42-98-32l40 16-36 14q54 16 94 16zM164 116q-38 2-68 34l38-6-16 24q36-10 56-38z"/><ellipse class="c1" cx="254" cy="146" rx="108" ry="88"/><path class="hi" d="M192 88q36-26 84-24"/><ellipse class="c2" cx="262" cy="158" rx="77" ry="55"/><path class="hb" d="M147 127Q192 79 258 79T358 117L363 140Q318 103 258 103T147 156z"/><path class="ey" d="M222 141l30 13M320 135l-28 16"/><circle class="eye" cx="242" cy="170" r="7"/><circle class="eye" cx="304" cy="166" r="7"/><path class="mo2" d="M252 195q20-12 40-2"/><circle class="ck" cx="212" cy="184" r="10"/><circle class="ck" cx="332" cy="178" r="10"/></g></svg>`;
const rbc=(i,d)=>{const f=el("span",{class:"cell","aria-hidden":"true"});f.innerHTML=rbcs(i,d);return f};
const f0=(m,q)=>{m.nextElementSibling?.classList.contains("quip")&&m.nextElementSibling.remove();m.after(q)};
/* 首頁：封面和今天的進度。分鐘數是估的：一題約 0.7 分，讀課文每分鐘約 200 字 */
let EDIT=false;
const STEPMIN={teach:10,read:5,flow:4,cards:4,fig:4,pics:4,quiz:0};
/* 首頁文案開始 */
function setup(){
  const me={min:30,sid:"",...S.me};let term=S.term||IX.now,more=false;const typed={},box=el("section",{class:"cover setup"});
  const draw=()=>{const l=IX.subjects.filter(s=>s.term===term&&chapters(s).some(c=>c.ready));if(!l.some(s=>s.id===me.sid))me.sid="";const ex=S.exam[me.sid],d=ex>Date.now()?new Date(ex):0,pad=n=>String(n).padStart(2,"0");
    const day=el("input",{type:"date",id:"sd",onchange(){typed[me.sid]=this.value},value:me.sid in typed?typed[me.sid]:d?`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`:""});
    const pick=(name,o,v,f)=>el("div",{class:"fld",role:"group","aria-label":name},el("span",{},name),el("div",{class:"tabs"},o.map(([k,t])=>el("button",{type:"button","aria-pressed":String(k===v),onclick(){f(k);draw()}},t))));
    box.replaceChildren(el("p",{class:"kick"},EDIT?"調整計畫":"第一次來"),EDIT?"":el("p",{class:"deck intro"},"北醫大一上到大四下的課文、考古題和錯題複習，不用註冊就能用。",el("a",{href:"#/start"},"先看怎麼用")),el("h2",{class:"head"},"你正在準備什麼？"),
      pick("學期或考試",IX.terms.filter(x=>IX.subjects.some(s=>s.term===x.id&&chapters(s).some(c=>c.ready))).map(x=>[x.id,x.title]),term,v=>term=v),
      l.length>1?pick("先讀哪一科",[["","都可以"],...l.map(s=>[s.id,s.title])],me.sid,v=>me.sid=v):"",
      ...(x=>EDIT?x:x.reverse())([el("details",{class:"opt2",open:more||EDIT||null,ontoggle(){more=this.open}},el("summary",{},"考試日期和每天時間（可不填）"),
        me.sid?el("div",{class:"fld"},el("label",{for:"sd"},"考試日期"),day):el("p",{class:"mut"},"先選一科，就能填考試日期。"),
        pick("讀書順序",[["","讀一章，做一章"],["read","先讀完，再做題"]],me.order||"",v=>me.order=v),
        pick("每天大概讀多久",[[15,"15 分"],[30,"30 分"],[60,"1 小時"],[120,"2 小時"]],me.min,v=>me.min=v)),
      el("div",{class:"cta"},el("button",{class:"pri go",type:"button",onclick(){if(!S.me)S.tour||=1;S.term=term;S.me=me;if(me.sid&&day.isConnected){const v=+new Date(day.value+"T09:00");if(day.value&&v>Date.now()){S.exam[me.sid]=v;last1("exam",me.sid,1)}else if(!day.value&&S.exam[me.sid]){delete S.exam[me.sid];last1("exam",me.sid,0)}}EDIT=false;save();route()}},EDIT?"存好了":"開始讀"),el("button",{type:"button",class:"lnk",onclick(){if(!S.me)S.tour||=1;S.me||={min:30,sid:""};const go=!EDIT;EDIT=false;save();if(go)location.hash="#/learn";else route()}},EDIT?"取消":"先自己逛"))]))};
  draw();return box;
}
/* 封面：現在最該做的那一件事。順序是做到一半的練習、下一章、國考、讀完了 */
/* 一行一個入口：名稱和一句說明 */
const acts=(l,h)=>{l=l.filter(Boolean);return l.length?el("section",{},h?el("h2",{},h):null,el("ul",{class:"acts"},l.map(([u,b,d,f])=>el("li",{},el("a",{href:u,onclick:f||null},el("b",{},b),el("span",{},d)))))):null};
/* 手機橫放（和 land.css 同一個條件） */
const LAND=matchMedia("(max-height:480px) and (min-width:560px) and (orientation:landscape)"),PADL=matchMedia("(pointer:coarse) and (min-height:481px) and (min-width:900px) and (orientation:landscape)");
/* 平板橫放：題目在左頁不動，詳解出現在右頁；題目已經捲過頭才拉回來 */
const padTop=(box,o)=>{o.scrollTop=0;const c=box.querySelector(".stem,.fxq")||o,y=c.getBoundingClientRect().top;if(y<70)scrollBy({top:y-90,behavior:"instant"});o.style.maxHeight=Math.max(320,innerHeight-Math.max(12,o.getBoundingClientRect().top)-14)+"px"};
/* 轉向後字會重排，回到轉之前畫面最上面的那一段（只剩一小條的不算）。做題、心智圖這種一頁就看得完的不用管 */
{let top1=null,h1="",tm;const mark=()=>{const m=document.querySelector(".rdmain,.teach,.md");top1=null;h1=location.hash;if(!m||scrollY<120)return;const x=m.getBoundingClientRect().left+24;const t0=LAND.matches?14:70;for(let y=t0;y<innerHeight*.7&&!top1;y+=22)top1=document.elementsFromPoint(x,y).find(e=>m.contains(e)&&e.matches("p,li,h2,h3,tr,figure,dd,dt,summary")&&e.getBoundingClientRect().bottom>t0+42)||null};
addEventListener("scroll",()=>{clearTimeout(tm);tm=setTimeout(mark,140)},{passive:true});
matchMedia("(orientation:landscape)").addEventListener("change",()=>{const e=top1;clearTimeout(tm);if(!e?.isConnected||h1!==location.hash)return;const go=()=>{if(e.isConnected)scrollBy({top:e.getBoundingClientRect().top-(LAND.matches?14:64),behavior:"instant"})};requestAnimationFrame(()=>requestAnimationFrame(go));setTimeout(go,320)})}
const plain=t=>t.replace(/\*\*|==/g,"");
function cover(next,t,rd){
  let R=lastRun();if(rd&&R&&rd.t>(R.t||0))R=null;const pack=(kick,title,deck,meta,href,go,more)=>el("section",{class:"cover"},el("p",{class:"kick"},kick),el("h2",{class:"head"},title),deck?el("p",{class:"deck"},deck):null,el("div",{class:"cta"},el("a",{class:"btn pri",href},go),meta?el("span",{class:"mut"},meta):null),more||null);
  if(R){const [a,b]=R.title.split("：");return pack("繼續上次的練習"+(b?"．"+a:""),b||a,`過關 ${R.cleared} / ${R.total} ${runUnit(R)}。答對 ${R.hit} 次，答錯 ${R.miss} 次。`,null,"#/run/"+R.id,"接著做",el("span",{class:"track pg"},el("i",{style:`width:${R.cleared/R.total*100}%`})))}
  if(rd)return pack("接著讀．"+rd.sub.title,rd.ch.title,`讀到第 ${rd.i} 節「${rd.title}」，共 ${rd.N} 節。`,`剩下約 ${rd.left} 分`,`#/${rd.k}/s${rd.n}`,"接著讀",el("span",{class:"track pg",role:"img","aria-label":`讀完 ${rd.done} / ${rd.N} 節`},el("i",{style:`width:${rd.done/rd.N*100}%`})));
  if(t==="nat")return pack("一階國考","今天先做 20 題","各學科輪流抽，做完一題就看答案。","約 14 分","#/mix/nat-1/20","開始練習");
  if(next){const lead=next.d.lite?next.d.lead:/^> (.+)$/m.exec(next.d.teach||"")?.[1],m=next.miss[0],min=m==="teach"?Math.max(6,Math.round((next.d.lite?next.d.teach:next.d.teach.length)/200)):m==="quiz"?7:STEPMIN[m]||5;
    return pack((next.go?"接著讀．":"今天的主文．")+next.s.title,next.c.title,lead?plain(lead):null,`${next.miss[1]}，約 ${min} 分`,"#/"+next.k+next.miss[2],next.go?"繼續讀":"開始讀",ticks(next.k,next.d))}
  const any=IX.subjects.some(s=>s.term===t&&chapters(s).some(c=>c.ready));
  return pack(IX.terms.find(x=>x.id===t)?.title||"",any?"這學期都讀完了":"這學期還沒有教材",any?"可以去練習，或換一個學期。":"先看其他學期，或匯入自己的教材包。",null,any?"#/practice":"#/data",any?"去練習":"匯入教材包");
}
const minutesToday=()=>{const d=S.day[today()]||[0,0];let m=(d[0]+d[1])*.7;const rt=Read.time();for(const o of Object.values(S.step))for(const [k,v] of Object.entries(o))if(v>=today()&&!(k==="teach"&&rt))m+=STEPMIN[k]??10;return Math.round(m+(rt||0)/60)};
/* 上課那一步用真的讀課文的時間（S.rt，只在看課文、有在動的時候才計），其他步驟是估的 */
/* 今天多會了幾題：今天之前不會（沒做過或最後一次答錯），今天最後一次答對。只看作答紀錄 */
function gained(){
  const t0=today(),b={},a={};for(const [k,t,ok] of S.log)(t<t0?b:a)[k]=ok;return Object.keys(a).filter(k=>a[k]&&!b[k]).length;
}
/* 第一次錯、現在會的題數 */
const wonBack=()=>Object.values(S.q).filter(h=>!h.f&&h.l).length;
function todaySide(n,next,t,rest=[],rd=null,pc=null){
  const goal=S.me?.min||30,m=minutesToday(),w=wrongsNow().length,l=[],row=(b,x,href)=>l.push(el("li",{},el("a",{href},el("b",{},b),el("span",{},x))));
  if(S.ex)row(S.ex.title,`考到一半，已作答 ${Object.keys(S.ex.ans).length} / ${S.ex.keys.length}，計時沒有停`,"#/exam/run");
  if(rd&&lastRun()){if(lastRun().t>rd.t)row("接著讀："+rd.ch.title,`第 ${rd.i} 節「${rd.title}」，剩約 ${rd.left} 分`,`#/${rd.k}/s${rd.n}`);else row("接著做練習",lastRun().title,"#/run/"+lastRun().id)}
  else if(lastRun()&&next)row(next.c.title,`${next.s.title}，下一步：${next.miss[1]}`,"#/"+next.k+next.miss[2]);
  if(t!=="nat")row("隨便學一點新的","抽一節沒讀過的，約 3 分","#/surprise");
  if(w)row("收回一題","以前錯的挑一題，約 1 分","#/win");
  if(rest.length>1)row("讀過的，試 3 題",`有 ${rest.length} 章讀完還沒做題，隔一陣子再做反而記得牢`,"#/taste");
  if(n)row("想複習的話","挑 5 題就好，今天不做也沒關係","#/review");
  if(t==="nat")row("一份完整考卷","歷屆真卷或隨機卷，120 分","#/exam/nat-1");
  return el("aside",{class:"side","aria-label":"今天"},countdown(pc),el("div",{class:"goal"},el("p",{},el("b",{},""+m),` / ${goal} 分鐘`,el("span",{class:"mut"},m>=goal?"今天達標了":"今天大約讀了",(g=>g?`，多會了 ${g} 題`:"")(gained()))),el("span",{class:"track pg",role:"progressbar","aria-valuenow":Math.min(m,goal),"aria-valuemin":0,"aria-valuemax":goal,"aria-label":"今天的進度"},el("i",{style:`width:${Math.min(100,m/goal*100)}%`})),el("button",{type:"button",class:"lnk",onclick(){EDIT=true;route().then(()=>scrollTo(0,0))}},"調整計畫")),l.length&&!tourOn()?el("ul",{class:"todo2"},l.slice(0,3)):null);
}
/* 學期剛換過時說一聲，按掉就不再出現 */
function termNote(){
  const t=IX.terms.find(x=>S.rolled?.[x.id]>1&&!S.seenTerm?.[x.id]);if(!t)return null;const bye=()=>{(S.seenTerm||={})[t.id]=1;save();route()};
  return el("p",{class:"tnote"},el("span",{},`${t.title}考完了，現在看${termOf(t.next)?.title||"下學期"}。上學期的錯題和複習先收起來，紀錄都在。`),el("button",{type:"button",class:"lnk",onclick(){(S.keep||={})[t.id]=1;bye()}},"還要複習上學期"),el("button",{type:"button",class:"lnk",onclick:bye},"知道了"));
}
/* 複習頁：收起來的學期可以隨時拿出來 */
function shelf(){
  const n=due(1).length-due().length,back=IX.terms.filter(t=>S.keep?.[t.id]&&passed(t.id)),old=IX.terms.filter(t=>ended(t.id)&&due(1).some(k=>subject(k.split("/")[0])?.term===t.id));
  return el("div",{},old.map(t=>el("p",{class:"mut"},`${t.title}考完了，它的到期題先收起來。`,el("button",{type:"button",class:"lnk",onclick(){(S.keep||={})[t.id]=1;save();route()}},"拿出來一起複習"))),back.map(t=>el("p",{class:"mut"},`${t.title}也在複習範圍裡。`,el("button",{type:"button",class:"lnk",onclick(){delete S.keep[t.id];save();route()}},"收起來"))));
}
/* 首頁文案結束 */
/* 做過 5 題以上、最近答對不到七成五的章節 */
function weakCh(){
  const g={};for(const [k,v] of Object.entries(S.q)){const [a,b]=k.split("/");if(a==="nat-1"||!onNow(k))continue;const x=(g[a+"/"+b]||=[0,0]);x[0]+=v.l;x[1]++}
  const l=Object.entries(g).map(([k,[a,n]])=>{const [s,c]=k.split("/"),S1=subject(s);return{k,n,p:a/n,s:S1,c:S1?.chapters.find(x=>x.id===c)}}).filter(x=>x.c&&x.n>=5&&x.p<.75).sort((a,b)=>a.p-b.p).slice(0,3);
  return l.length?el("section",{class:"again"},el("h2",{},"建議重讀的章節"),el("ul",{class:"rows"},l.map(x=>el("li",{},el("a",{href:"#/"+x.k},el("b",{},x.c.title),el("small",{},`${x.s.title}，做過 ${x.n} 題，目前答對 ${Math.round(x.p*100)}%`)))))):null;
}
/* 這學期各科讀到哪、下一步讀哪一章。首頁和學習頁共用 */
async function today1(){
  const t=S.term||IX.now,soon=s=>S.exam[s.id]>Date.now()?S.exam[s.id]:1/0,list=IX.subjects.filter(s=>s.term===t),n=due().length;let next=null;const rest=[],rows=[],over=s=>{const l=termOf(s.term)?.plan?.filter(p=>p.sid===s.id)||[];return +(l.length>0&&l.every(p=>midnight(planAt(p))<today()&&!planned().some(q=>q.id===p.id&&midnight(q.at)>=today()))&&!(soon(s)<1/0))};
  const did=new Set(Object.keys(S.q).filter(k=>!/^o\d/.test(k.split("/")[2]||"")).map(k=>k.split("/").slice(0,2).join("/")));
  const pri=[...list].sort((a,b)=>(soon(a)<1/0||soon(b)<1/0)&&soon(a)!==soon(b)?soon(a)-soon(b):over(a)-over(b)||(b.id===S.me?.sid)-(a.id===S.me?.sid));
  for(const s of pri){const cs=chapters(s),pt=partOf(s);let done=0,ready=0;for(const c of cs)if(c.ready&&!c.nat&&c.notes!==false){ready++;const k=s.id+"/"+c.id,d=await lite(s.id,c.id),st=stepsOf(d),rm=RD()&&readMiss(k,d),miss=rm||st.find(([id])=>!S.step[k]?.[id]);if((S.step[k]?.teach||!d.teach&&S.step[k]?.read)&&d.qs.length&&!did.has(k))rest.push(k);if(miss){const x={s,c,k,d,miss,rm:!!rm,in:pt==="all"||!c.exam||c.exam===pt,go:!!Object.keys(S.step[k]||{}).length};if(!next||(RD()&&x.rm!==next.rm?x.rm:x.in&&!next.in||x.in===next.in&&x.s===next.s&&x.go&&!next.go))next=x}else done++}const nat=cs.some(c=>c.nat)||s.id==="nat-1";rows[list.indexOf(s)]=[s,cs.length,ready,done,nat]}
  return {t,n,next,rest,rows};
}
const SAYN=()=>acts([["#/say","自己說一遍","不用做題，講得出來就是會"],Notes.n?["#/notes","我的筆記",`${Notes.n} 個重點和筆記`]:null],"換個方式複習");
const V={
  cram,
  async notes(a,b){return Notes.page(a,b)},
  async say(a,b,n){return Say.page(a,b,n)},
  async home(){
    if(S.mode==="sprint")return [el("h1",{class:"sr"},"衝刺"),lostNote(),...await Sprint.home()];
    const {t,n,next,rest}=await today1(),rd=await Read.last().catch(()=>null),pc=await Read.pace().catch(()=>null);
    const old=Object.keys(S.q).length>=30&&Date.now()-(S.saved||0)>14*DAY,fresh=!S.me&&!Object.keys(S.q).length&&!Object.keys(S.step).length;
    const now=new Date();
    return [el("h1",{class:"sr"},"今天讀什麼"),
      el("div",{class:"mast"},el("span",{},`${now.getMonth()+1} 月 ${now.getDate()} 日　星期${"日一二三四五六"[now.getDay()]}`),(x=>x&&(fresh||EDIT)?el("a",{href:x.href},x.t,"　",el("b",{},(d=>d?`${x.est?"約":"還有"} ${d} 天`:"今天考")(dleft(x.at)))):null)(nextExam())),
      lostNote(),termNote(),
      el("div",{class:"front"+(fresh||EDIT?" one":"")},fresh||EDIT?setup():cover(next,t,rd),window.Cell?.L?Cell.scene({sid:lastRun()?.q[0]?.k.split("/")[0]||next?.s.id,done:minutesToday()>=(S.me?.min||30)}):null),
      fresh||EDIT?null:tourBox(next),
      fresh||EDIT?null:todaySide(n,next,t,rest,rd,pc),
      old?el("p",{class:"mut"},S.saved?"超過兩週沒有備份了。":"還沒有備份過學習紀錄。",el("a",{href:"#/data"},"下載備份")):null];
  },
  /* 學習：只放學期和科目，今天要做什麼留在首頁 */
  async learn(){
    const {t,rows}=await today1();
    return [el("div",{class:"tochd one"},el("h1",{},"學習"),terms(t)),
      el("ul",{class:"toc"},rows.map(([s,all,ready,done,nat])=>el("li",{class:ready||nat?null:"empty",style:`--sub:${Art.color(s.id)}`},el("a",{href:"#/"+s.id},Art.sub(s.id)||el("span",{class:"sart"}),el("b",{},s.title),el("span",{},ready?(done?`讀完 ${done} / ${ready} 章`:`${ready} 章，${Object.keys(S.step).some(k=>k.startsWith(s.id+"/")&&Object.keys(S.step[k]).length)||Object.entries(S.rd||{}).some(([k,r])=>k.startsWith(s.id+"/")&&(r.i>1||Object.keys(r.s||{}).length))?"讀到一半":"還沒開始"}`):nat?"國考題庫":"待加教材"),ready&&done?el("i",{class:"track pg","aria-hidden":"true"},el("i",{style:`width:${done/ready*100}%`})):null)))),
      weakCh(),acts([["#/maps","知識地圖","一個病，從解剖串到治療"],["#/mine","我的講義","匯入 PDF，對到章節、抓出題目"],["#/notes","我的筆記",Notes.n?`${Notes.n} 個重點和筆記`:"在課文選字，就能畫重點、寫筆記"]])];
  },
  async resume(){const R=lastRun();if(!R)return [el("h1",{},"沒有做到一半的練習"),el("a",{class:"btn",href:"#/practice"},"去練習")];history.replaceState(history.state,"","#/run/"+R.id);return V.run(R.id)},
  async run(id){
    const R=runs().find(x=>x.id===id);if(!R)return [el("h1",{},"這組題目已經收掉了"),el("p",{},"做過的紀錄都還在，錯題在錯題本裡。"),el("p",{},el("a",{class:"btn pri",href:"#/practice"},"去練習"))];
    const get1=async x=>{const [a,b]=x.k.split("/");if(!subject(a))return null;const d=await chapter(a,b).catch(()=>null);if(!d)return null;const more={need:x.need,...(x.seen==null?{}:{seen:x.seen}),flip:x.flip};if(x.k.includes("/#")){const card=d.cards.find(c=>c.key===x.k);return card?{card,...more}:null}const q=d.all.find(q=>q.key===x.k);return q&&usable(q)?{q,...more}:null};
    const head=[el("p",{class:"mut"},backA(R)),el("h1",{class:"runh"},...(R.back?.[1]&&R.title.startsWith(R.back[1]+"：")?[el("span",{class:"lg"},R.back[1]+"："),R.title.slice(R.back[1].length+1)]:[R.title])),R.note?el("p",{class:"mut"},R.note):null].filter(Boolean);
    if(R.done)return [...head,...await runEnd(R)];R.open=(R.open||0)+1;
    const l=(await Promise.all(R.q.map(get1))).filter(Boolean);let cur=null;if(R.cur){cur=await get1(R.cur);if(cur?.q){cur.pick=R.cur.pick;const i=l.findIndex(x=>keyOf(x)===R.cur.k);if(i>=0){cur=l[i];cur.pick=R.cur.pick}if(GOTO==null)GOTO=R.cur.y}else cur=null}
    if(!l.length&&!cur)return [...head,el("p",{},"這組題目已經不在題庫裡了。")];
    return [...head,drill(l,null,{run:R,cur})];
  },
  /* 只練某一節 */
  async sec(id,cid,n){
    const s=subject(id),c=chapters(s).find(x=>x.id===cid),k=`${id}/${cid}/${n}`;if(!c?.ready)return V.none();const l=(await chapter(id,cid)).qs.filter(q=>secKey(q)===k);if(!l.length)return V.none();
    return openRun(byNeed(l).slice(0,10).map(q=>({q})),{title:l[0].r[1],back:["#/"+k,"回這一節"],note:c.title});
  },
  async power(k){
    if(k!=="score")return Pass.page();
    const t=S.term||IX.now,rows=[],all=[];
    for(const s of IX.subjects.filter(s=>s.term===t)){const qs=await questions(s,1);all.push(...qs);rows.push(["#/"+s.id,s.title,qs,chapters(s).some(c=>c.ready)])}
    return [el("h1",{},"我的實力"),Pass.tabs("score"),terms(t),table("科目",rows,all),activity(),weakest(all),curves(),legend()];
  },
  async hot(){
    const out=[el("h1",{},"高頻考點"),terms(S.term||IX.now),IX.subjects.some(s=>s.term===(S.term||IX.now)&&both(s))?natSwitch():null];let any=0;
    for(const s of IX.subjects.filter(s=>s.term===(S.term||IX.now))){const l=topics(await questions(s)).filter(t=>t.past&&t.k!=="綜合").sort((a,b)=>b.past-a.past).slice(0,12);if(!l.length)continue;any=1;const mx=l[0].past;
      out.push(el("section",{class:"visas",style:`--sub:${Art.color(s.id)}`},el("div",{class:"vhd"},Art.sub(s.id)||"",el("h2",{},el("a",{href:"#/"+s.id},s.title))),el("ol",{class:"hotlist"},l.map(t=>el("li",{},el("span",{},el("a",{href:`#/topic/${s.id}/${encodeURIComponent(t.k)}`},t.k)),el("i",{style:`width:${t.past/mx*100}%`,"aria-hidden":"true"}),el("small",{},`${natOn(s)?"考古與國考":"考古"} ${t.past} 題，`+(t.done?`現在會 ${t.good} / ${t.done}`:"未測")))))))}
    out.push(el("p",{class:"mut"},any?"只統計這個網站收錄的考古題，收得越多越準。":"還沒有考古題。"),any?null:el("a",{class:"btn",href:"#/data"},"匯入教材包"));return out;
  },
  async subject(s){
    const rows=[],on=c=>c.ready&&(!c.nat||natOn(s));await warm(s,inPart(s,chapters(s)).filter(on));for(const c of inPart(s,chapters(s)))rows.push([`#/${s.id}/${c.id}`,c.title,on(c)?(await chapter(s.id,c.id)).qs:[],c.ready]);
    const cs=inPart(s,chapters(s)),skip=new Set(cs.filter(c=>c.nat&&!natOn(s)).map(c=>c.title)),all=rows.filter(r=>!skip.has(r[1])).flatMap(r=>r[2]),calm=S.mode==="calm",path=[];
    if(calm){
      const info=[];for(const c of cs){const d=on(c)?await chapter(s.id,c.id):null;info.push({c,d,n:d?d.qs.length:-1,now:d?score(d.qs).now??101:102})}
      if(S.sort==="count")info.sort((a,b)=>b.n-a.n);if(S.sort==="weak")info.sort((a,b)=>a.now-b.now);
      for(const {c,d} of info){const k=s.id+"/"+c.id,x=d&&score(d.qs);const st=d&&!c.nat&&c.notes!==false?stepsOf(d):[],dn=st.filter(([i])=>S.step[k]?.[i]).length,p=d?d.qs.filter(isPast).length:0;
        path.push(el("li",{class:c.ready?null:"empty"},el("a",{href:c.nat||c.notes===false?"#/practice/"+s.id+"/"+c.id:"#/"+k},el("b",{},c.title),
          el("small",{},!d?(c.nat&&c.ready?"沒有加進練習":"待加教材"):[c.points?c.points+" 分":null,c.nat?`${x.total} 題`:p?`考古 ${p} 題`:x.total?`${x.total} 題`:"只有重點",st.length&&dn===st.length?"讀完了":d?.teach&&Read.where(k,d)?(r=>`讀到第 ${r.i} / ${r.N} 節`)(Read.where(k,d)):st.length&&dn?`讀到第 ${dn} / ${st.length} 步`:null].filter(Boolean).join("．")),
          el("span",{class:"chres"+(x?.done?"":" none")},!d||skip.has(c.title)?"":x.done?`${d.qs.filter(q=>S.q[q.key]?.l).length} / ${x.done}`:"未測",x?.done?el("i",{},"現在會"):null))))}
    }
    const top=[el("div",{class:"subhead"},el("div",{},el("p",{class:"mut"},S.mode==="sprint"?el("a",{href:"#/"},"首頁"):el("a",{href:"#/learn"},"學習")),el("h1",{},el("span",{class:"ul"},s.title)),scope(s)),Art.sub(s.id)||"")];
    if(!rows.length)return [...top,el("p",{},"這一科還沒有章節。匯入教材包後，章節會自動出現。")];
    if(!cs.some(c=>c.ready))return [...top,calm?el("ol",{class:"chaps"},path):table("章節",rows,all)];
    /* 讀、練、考三頁：一次只看到一件事要用的東西 */
    const has=cs.some(c=>c.ready&&!c.nat&&c.notes!==false),R=el("div",{}),seen=STAB[s.id]||(calm?"讀":"練");
    const V3={
      讀:async()=>[calm?await subjectTop(s,cs,all):null,calm?el("div",{class:"tochd"},el("h2",{},"章節"),all.length?sorter():null):null,calm?el("ol",{class:"chaps"},path):table("章節",rows.filter(r=>!skip.has(r[1])),all),
        acts([s.guide&&partOf(s)!=="期中"?["#/guide/"+s.id,"圖解課","12 課，從頭連貫讀一遍"]:null,s.know||s.guide?["#/aim/"+s.id,"考點卡","反覆考的重點，一張一個"]:null,has?["#/compare/"+s.id,"比較表","容易搞混的放在一起，可以遮住考自己"]:null,has?["#/sheet/"+s.id,"速記表","全科必背和易錯，一頁看完"]:null,["#/roots","字根表","看到英文名詞能猜出意思"]],"整理好的"),sources(s)],
      練:async()=>{const go=runs().filter(x=>!x.done&&x.first.n&&x.q.concat(x.cur||[]).every(y=>y.k.startsWith(s.id+"/"))).sort((a,b)=>b.t-a.t)[0],st=secStats(all),low=st.filter(x=>x.done>=3&&x.good/x.done<.75).sort((a,b)=>a.good/a.done-b.good/b.done||b.past-a.past)[0],hot=st.filter(x=>!x.done&&x.past).sort((a,b)=>b.past-a.past)[0],bad=wrongs(s.id).length,fav=Object.keys(S.fav).filter(k=>k.startsWith(s.id+"/")).length,cn=has?(await caseList(s)).length:0;
        return [acts([go?["#/run/"+go.id,"接著做："+go.title,`過關 ${go.cleared} / ${go.total}`]:null,all.length?["#/mix/"+s.id,`隨機 ${Math.min(10,all.length)} 題`,"不知道做什麼就按這個，先出沒做過的"]:null,low?["#/"+low.k,"需要補強："+low.t,told(low)]:null,hot?["#/sec/"+hot.k,"常考還沒測："+hot.t,`考古 ${hot.past} 題`]:null,bad?["#/wrong/"+s.id,`錯題本 ${bad} 題`,"最近一次答對就離開"]:null],"直接開始"),
          acts([cn?["#/cases/"+s.id,`臨床案例 ${cn} 個`,"先想再看推理，把課本接到病人身上"]:null,OCC.has(s.id)?["#/occ/"+s.id,"認圖","遮住標籤，認構造"]:null,all.length?["#/practice/"+s.id,"自己挑題目","選章節、題型、哪一份考古"]:null,...(s.sets||[]).map(t=>[t,all.filter(SETS[t.key]||(()=>0))]).filter(x=>x[1].length).map(([t,q])=>[`#/set/${s.id}/${t.key}`,t.title,`${q.length} 題，${t.note}`]),fav?["#/fav/"+s.id,"收藏",`${fav} 題`]:null],"挑一種練法")]},
      考:async()=>[acts([all.length?["#/exam/"+s.id,"模擬考","抽題、計時、算分"]:null,all.some(q=>isPast(q)&&!isNat(q))?["#/papers/"+s.id,"歷屆考卷","一份一份做，或計時考"]:null,OCC.has(s.id)||s.id==="parasitology"?["#/station","跑台","一站一張圖，時間到就換",()=>{S.stf={...S.stf,sid:s.id};save()}]:null],"像考試一樣做"),
        acts([all.length?["#/analysis/"+s.id,"考題分析","哪幾節最常考、大家最常錯哪題"]:null,DBT.has(s.id)?["#/doubt/"+s.id,"答案有爭議的題目","整理好，可以直接拿去問老師"]:null],"先知道會考什麼"),all.length?el("section",{},el("h2",{},"你的成績"),stats(cs,all)):null,weakest(all),calm?null:legend()]};
    const nav=el("div",{class:"tri",role:"group","aria-label":"讀、練、考"},Object.keys(V3).map(k=>el("button",{type:"button","aria-pressed":"false",onclick:()=>show(k)},k)));let tk=0;
    const show=async k=>{const me=++tk;STAB[s.id]=k;[...nav.children].forEach(b=>b.setAttribute("aria-pressed",String(b.textContent===k)));const l=await V3[k]();if(me===tk)R.replaceChildren(...l.filter(Boolean))};
    await show(seen);return [...top,nav,R];
  },
  /* 考古答案和課本對不上的題目：整理好可以直接拿去問老師 */
  async doubt(id){
    const L=await get("data/doubt.json",1),D=[];for(const d of L){const [a]=d.k.split("/");if(id&&a!==id)continue;const q=await find(d.k);q&&D.push({...d,s:subject(a),x:q})}
    const txt=d=>`【${d.s.title}】${d.x.stem}\n${d.x.options.map((o,i)=>"ABCDEFGH"[i]+". "+o).join("\n")}\n標準答案：${letters(d.x)}\n疑問：${d.w}\n想請問：${d.q}`,
      cp=(b,s)=>navigator.clipboard.writeText(s).then(()=>{const o=b.textContent;b.textContent="已複製";setTimeout(()=>b.textContent=o,1600)}).catch(()=>{b.textContent="這個瀏覽器不能複製"});
    const by=[...new Set(D.map(d=>d.s))];
    return [el("h1",{},"想問老師的題目"),el("p",{class:"mut"},`${D.length} 題的官方答案和課本對不上，網站照官方答案計分。學校的考古是同學回憶的，有錯的已經直接修正，不在這裡。`),
      D.length?el("p",{},el("button",{type:"button",class:"pri",onclick(){cp(this,D.map(txt).join("\n\n----\n\n"))}},"全部複製")):null,
      ...by.flatMap(s=>[el("h2",{},s.title),...D.filter(d=>d.s===s).map(d=>el("section",{class:"dbt"},el("p",{class:"stem"},...[].concat(stem(d.x))),el("ol",{type:"A"},d.x.options.map((o,i)=>el("li",{class:d.x.ans.includes(i)?"ok":null},...[].concat(opt(d.x,i))))),
        el("p",{},el("b",{},"考古答案 "+letters(d.x)),"　",d.w),el("p",{},el("b",{},"想請問　"),d.q),el("div",{class:"tabs"},el("button",{type:"button",onclick(){cp(this,txt(d))}},"複製這題"),d.x.r?el("a",{class:"btn",href:"#/"+d.x.r[0]},"看課文"):null)))])]},
  async occ(id){
    const s=subject(id),D=[];for(const c of chapters(s).filter(c=>c.ready&&!c.nat)){const d=await chapter(id,c.id);d.occ?.length&&D.push([c,d.occ])}
    const all=D.flatMap(x=>x[1]),done=l=>l.filter(q=>S.q[q.key]).length,bk=["#/occ/"+id,"回認圖"];
    return [el("p",{class:"crumb"},el("a",{href:"#/"+id},s.title)),el("h1",{},"認圖"),all.length?el("p",{class:"mut"},`${all.length} 題，做過 ${done(all)} 題。圖上的名稱都遮住，考你標「？」的是什麼。沒做過的先出。`):el("p",{},"這科還沒有認圖題。"),
      all.length?el("p",{},el("button",{class:"pri go",onclick:()=>occRun(all,15,s.title+"：認圖",bk)},"考 15 題，約 5 分")):null,
      el("ul",{class:"occch"},D.map(([c,l])=>el("li",{},el("a",{href:`#/${id}/${c.id}/fig`},el("b",{},c.title),el("small",{},`${new Set(l.map(q=>q.occ.f)).size} 張圖　做過 ${done(l)}／${l.length}`)))))]},
  async practice(id,ch){
    if(id&&subject(id))return practice(id,ch);
    const l=[];for(const s of IX.subjects){const qs=await questions(s,1);if(qs.length)l.push([s,score(qs)])}
    const T=S.term||IX.now,R=lastRun(),nw=wrongsNow().length,list=k=>el("ul",{class:"toc"},k.map(([s,x])=>el("li",{style:`--sub:${Art.color(s.id)}`},el("a",{href:"#/practice/"+s.id},Art.sub(s.id)||el("span",{class:"sart"}),el("b",{},s.title),el("span",{},x.done?`${x.total} 題，做過 ${x.done}`:`${x.total} 題`),x.done?el("i",{class:"track pg","aria-hidden":"true"},el("i",{style:`width:${x.done/x.total*100}%`})):null)))),by=IX.terms.map(t=>[t,l.filter(([s])=>s.term===t.id)]).filter(x=>x[1].length),cur=by.find(x=>x[0].id===T);
    return [el("h1",{},"練習"),
      acts([R?["#/resume","接著上次的",`${R.title}，還有 ${R.total-R.cleared} ${runUnit(R)}`]:null,cur?["#/quick","隨機 10 題",`${cur[0].title}各科混著出，先出沒做過的`]:null,nw?["#/wrong","練錯過的","最近答錯的在這裡，可以一題一題補"]:null,Object.keys(S.fav).length?["#/fav","練收藏的",`${Object.keys(S.fav).length} 題，不熟的先出`]:null]),
      el("h2",{},"挑一科"),el("p",{class:"mut"},"選好科目，可以再挑章節、題型和哪一份考古。"),...by.sort((a,b)=>(b[0].id===T)-(a[0].id===T)).map(([t,k])=>t.id===T||!cur?el("section",{},el("h3",{class:"termh"},t.title),list(k)):el("details",{class:"unit"},el("summary",{},el("b",{},t.title),el("small",{},`${k.length} 科`)),list(k)))];
  },
  async exam(id){
    if(id==="run")return examRun();
    if(id==="result"){const h=S.exh[0];if(!h)return V.exam();const pc=Math.round(h.sc/h.full*100);
      const bad=[];for(const k of h.bad||[]){const q=await find(k);if(q&&usable(q))bad.push(q)}
      return [el("p",{class:"mut"},el("a",{href:"#/exam"},"模擬考")),el("h1",{},h.title),el("p",{class:"big"},`${h.sc} / ${h.full} 分（${pc}%），用時 ${h.used} 分鐘`),
        el("div",{class:"tw"},el("table",{class:"power"},el("thead",{},el("tr",{},["學科或章節","答對","答對率"].map(x=>el("th",{scope:"col"},x)))),el("tbody",{},Object.entries(h.by).sort((a,b)=>a[1][0]/a[1][1]-b[1][0]/b[1][1]).map(([k,[g,n]])=>el("tr",{},el("th",{scope:"row"},k),el("td",{},`${g} / ${n}`),el("td",{},Math.round(g/n*100)+"%")))))),
        bad.length?el("section",{},el("p",{},el("button",{class:"pri",onclick:()=>goRun(bad.map(q=>({q})),{title:"檢討："+h.title,back:["#/exam/result","回成績"]})},`檢討錯題 ${bad.length} 題`))):el("p",{},"全對，沒有要檢討的題目。")]}
    const ms=packs.flatMap(p=>p.mocks||[]).concat(IX.mocks||[]).filter(m=>!subject(id)||m.subject===id),ys=[];for(let y=115;y>=110;y--)for(const t of [2,1])ys.push([y,t]);
    const ready=[];for(const s of IX.subjects)if(!subject(id)||s.id===id){const n=(await questions(s)).length;if(n>=10&&s.id!=="nat-1")ready.push([s,n])}
    return [el("h1",{},"模擬考"),S.ex?el("p",{},el("a",{class:"btn hot",href:"#/exam/run"},"繼續："+S.ex.title)):null,
      ready.length?el("section",{},el("h2",{},"自己出一份"),await maker(ready,id)):null,
      ms.length?el("details",{class:"unit",open:ms.some(m=>subject(m.subject)?.term===(S.term||IX.now))||null},el("summary",{},el("b",{},"照學校公告配分"),el("small",{},`${ms.length} 份`)),el("ul",{class:"rows"},ms.map(m=>el("li",{},el("div",{class:"stick",style:"position:static;border:0"},el("b",{},m.title),el("span",{class:"mut"},`${m.sections.reduce((a,x)=>a+x.n,0)} 題，${m.minutes} 分鐘，滿分 ${m.sections.reduce((a,x)=>a+x.points,0)}`),el("button",{class:"pri",onclick:()=>mockPaper(m.subject,m)},"開始")))))):null,
      !subject(id)||id==="nat-1"?el("details",{class:"unit",open:id==="nat-1"||(S.term||IX.now)===subject("nat-1")?.term||null},el("summary",{},el("b",{},"一階國考"),el("small",{},`${ys.length} 次真卷和隨機卷`)),el("p",{class:"mut"},"每份 100 題、120 分鐘，時間到自動交卷。真卷的答案採用考選部公告，含更正答案。隨機卷依各學科的實際題數比例抽題。"),
        el("div",{class:"tabs"},[1,2].map(w=>el("button",{class:"pri",onclick:()=>natMix(w)},"隨機卷 "+MED[w]))),
        el("div",{class:"tw"},el("table",{class:"power"},el("thead",{},el("tr",{},["考卷",MED[1],MED[2]].map(x=>el("th",{scope:"col"},x)))),el("tbody",{},ys.map(([y,t])=>el("tr",{},el("th",{scope:"row"},`${y} 年第${t===1?"一":"二"}次`),[1,2].map(w=>el("td",{},el("button",{onclick:()=>natPaper(`${y}-${t}-${w}`)},"開始"))))))))):null,
      S.exh.length?el("section",{},el("h2",{},"歷次成績"),el("div",{class:"tw"},el("table",{class:"power"},el("thead",{},el("tr",{},["考卷","日期","得分","用時"].map(x=>el("th",{scope:"col"},x)))),el("tbody",{},S.exh.map(h=>el("tr",{},el("th",{scope:"row"},h.title),el("td",{},new Date(h.t).toLocaleDateString("zh-TW")),el("td",{},`${h.sc} / ${h.full}`),el("td",{},h.used+" 分"))))))):null];
  },
  async sheet(id){
    const s=subject(id),body=el("div");for(const c of inPart(s,chapters(s)))if(c.ready&&!c.nat&&c.notes!==false){const k=condense((await chapter(id,c.id)).notes);if(k)body.append(el("h2",{},c.title),md(Terms.lesson(k,id+"/"+c.id)))}
    return [el("p",{class:"mut noprint"},el("a",{href:"#/"+id},s.title)),el("h1",{},s.title+"速記表"),parts(s),...(body.childElementCount?[el("p",{class:"mut noprint"},"自動收集各章的必背、易錯和比較表。遮住答案後，點一格翻開一格。"),masker(body),body]:[el("p",{},"還沒有整理好的重點。匯入教材包後會自動產生。")])];
  },
  async roots(){
    const l=await get("data/roots.json",1),body=el("div");l.forEach(g=>body.append(el("h2",{},g.title),el("div",{class:"tw md"},el("table",{},el("thead",{},el("tr",{},["字根","意思","例字"].map(x=>el("th",{scope:"col"},x)))),el("tbody",{},g.rows.map(x=>el("tr",{},el("td",{},el("b",{},x[0])),el("td",{},x[1]),el("td",{},x[2]))))))));
    return [el("h1",{},"醫學字根表"),el("p",{class:"mut noprint"},"拆開字根，看到生字也能猜出意思。"),masker(body),body];
  },
  async analysis(id){
    const s=subject(id),qs=(await questions(s)).filter(isPast),ch=[];for(const c of withNat(s,chapters(s)))if(c.ready){const n=(await chapter(id,c.id)).qs.filter(isPast).length;if(n)ch.push([c.title,n])}
    if(!qs.length)return [el("p",{class:"mut"},el("a",{href:"#/"+id},s.title)),el("h1",{},"考題分析"),el("p",{},"還沒有考古或國考題可以分析。")];
    const k={neg:0,combo:0,case:0,plain:0};qs.forEach(q=>k[kind(q)]++);const en=qs.filter(q=>!/[\u4e00-\u9fff]/.test(q.stem)).length,pc=n=>Math.round(n/qs.length*100)+"%";
    return [el("p",{class:"mut"},el("a",{href:"#/"+id},s.title)),el("h1",{},"考題分析"),el("dl",{class:"nums"},[[qs.length,"考古與國考"],[pc(k.neg),"問「何者錯誤」"],[pc(k.combo),"①②③ 組合題"],[pc(en),"英文題幹"]].map(([n,t])=>el("div",{},el("dt",{},t),el("dd",{},""+n)))),
      await Crowd.hard(s),
      ...(()=>{const st=secStats(qs).filter(x=>x.past).sort((a,b)=>b.past-a.past),mx=st[0]?.past||1,nm=k=>chapters(s).find(c=>c.id===k.split("/")[1])?.title||"";
        return st.length?[el("h2",{},"最常考的 15 節"),el("p",{class:"mut"},"點一列就練那一節。題目依內容自動歸到上課的各節，少數可能放錯。國考題不算在這裡。"),el("ol",{class:"exlist"},st.slice(0,15).map(x=>el("li",{},el("a",{class:"exgo",href:"#/sec/"+x.k},el("b",{},x.t),el("span",{class:"exbar","aria-hidden":"true"},el("i",{style:`width:${x.past/mx*100}%`})),el("small",{},`${nm(x.k)}．考古 ${x.past} 題，${told(x)}`)),el("a",{class:"lnk",href:"#/"+x.k,"aria-label":"讀「"+x.t+"」"},"讀這節"))))]
          :[el("h2",{},"最常考的 15 個主題"),el("p",{class:"mut"},"點主題直接練。主題用關鍵字自動分類，會有少數放錯。"),bars(topics(qs).filter(t=>t.k!=="綜合").sort((a,b)=>b.past-a.past).slice(0,15).map(t=>[t.k,t.past,`${t.past} 題，`+(t.done?`答對 ${t.good} / ${t.done}`:"未測")]),x=>`#/topic/${id}/${encodeURIComponent(x)}`)]})(),
      ch.length>1?el("h2",{},"各章題數"):null,ch.length>1?bars(ch.sort((a,b)=>b[1]-a[1])):null,
      el("h2",{},"題型"),bars([["一般選正確",k.plain],["否定題",k.neg],["情境題",k.case],["組合題",k.combo]].map(([a,n])=>[a,n,`${n} 題，${pc(n)}`]))];
  },
  async topic(id,t){const k=decodeURIComponent(t||""),{s,qs}=await bank(id),l=byNeed(qs.filter(q=>(q.tags||[]).includes(k))).slice(0,20);return l.length?openRun(l.map(q=>({q})),{title:k,back:["#/analysis/"+id,s.title+"考題分析"]}):[el("h1",{},k),el("p",{},"沒有這個主題的題目。")]},
  async set(id,k){const {s,qs}=await bank(id,partOf(subject(id))),t=(s.sets||[]).find(x=>x.key===k),l=t&&SETS[k]?qs.filter(SETS[k]):[];if(k==="rep")l.sort((a,b)=>b.rep.length-a.rep.length);
    return l.length?openRun(l.map(q=>({q})),{title:t.title,note:t.note,back:["#/"+id,s.title]}):[el("p",{class:"mut"},el("a",{href:"#/"+id},s.title)),el("h1",{},t?t.title:"找不到這組題目"),el("p",{},"目前選的範圍沒有這組題目。")]},
  async wrong(id){
    if(S.tour===1&&!S.tourw){S.tourw=1;save()}
    const s=subject(id),by={};for(const k of wrongs())(by[k.split("/")[0]]||=[]).push(k);const last={};S.log.forEach(([k,t])=>last[k]=t);
    const l=[];for(const k of wrongs(s?.id).sort((a,b)=>(last[b]||0)-(last[a]||0)).slice(0,120)){try{const q=await find(k);if(q&&usable(q))l.push(q)}catch{}}
    const ids=Object.keys(by).filter(k=>subject(k)),g={};for(const q of l){const k=secKey(q)||q.key.split("/").slice(0,2).join("/"),[a,b]=k.split("/"),c=subject(a).chapters.find(x=>x.id===b);(g[k]||=({k,t:secKey(q)?q.r[1]:c?.title||"其他",c:subject(a).title+(secKey(q)&&c?"．"+c.title:""),read:!!secKey(q),qs:[]})).qs.push(q)}
    const here="#/wrong"+(s?"/"+s.id:""),run=(qs,t)=>goRun(qs.map(q=>({q})),{title:t,back:[here,"回錯題本"]});
    const won=wonBack(),shy=shaky(s?.id),sure=sureWrong(s?.id),grab=async(ks,t)=>{const q=[];for(const k of ks.slice(0,20)){const x=await find(k).catch(()=>null);x&&usable(x)&&q.push(x)}q.length&&run(q,t)};
    return [el("h1",{},"錯題本"),won?el("p",{class:"endn"},el("b",{},""+won)," 題第一次錯，現在會了"):null,
      l.length?el("p",{},el("a",{class:"btn pri",href:"#/win"},"收回一題，約 1 分")," ",el("button",{onclick:()=>run(l.slice(0,10),"補錯題")},l.length>10?"補最近錯的 10 題":`補這 ${l.length} 題`)):el("p",{},"目前沒有錯題。",el("a",{href:"#/practice"},"去練習")),
      l.length?el("section",{},el("h2",{},"最近答錯的"),el("ul",{class:"wrongs rec"},l.slice(0,5).map(q=>el("li",{},el("div",{},el("b",{},(x=>x.length>58?x.slice(0,58)+"…":x)(plain(q.zh||q.stem))),el("small",{},secKey(q)?q.r[1]:subject(q.key.split("/")[0]).title)),el("span",{},el("button",{class:"btn",onclick:()=>run([q],"補一題")},"練這題")))))):null,
      l.length||shy.length||ids.length>1?el("details",{class:"unit",open:s||S.wopen?true:null,ontoggle(){if(!s&&!!S.wopen!==this.open){S.wopen=this.open?1:0;save()}}},el("summary",{},el("b",{},"全部，照觀念看"),sure.length+shy.length?el("small",{},"也分出有把握卻答錯、答對但不熟的"):null),shy.length||sure.length?el("ul",{class:"wrongs cfl"},sure.length?el("li",{},el("div",{},el("b",{},"有把握卻答錯"),el("small",{},`${sure.length} 題，觀念可能記反了，先補這些`)),el("button",{class:"btn",onclick:()=>grab(sure,"有把握卻答錯")},`補 ${Math.min(20,sure.length)} 題`)):null,shy.length?el("li",{},el("div",{},el("b",{},"答對但不熟"),el("small",{},`${shy.length} 題，重做一次還是對才算會`)),el("button",{class:"btn",onclick:()=>grab(shy,"答對但不熟")},`重做 ${Math.min(20,shy.length)} 題`)):null):null,
        l.length?el("p",{class:"mut"},"先回去讀那一節再補題。"):null,ids.length>1?el("div",{class:"tabs sbtabs"},el("a",{class:"btn",href:"#/wrong","aria-current":s?null:"page"},"全部 "+wrongs().length),ids.map(k=>el("a",{class:"btn",href:"#/wrong/"+k,"aria-current":s?.id===k?"page":null},subject(k).title+" "+by[k].length))):null,
      l.length?el("p",{class:"rule"},el("b",{},"什麼時候離開錯題本"),"　最近一次答對就離開。",el("b",{},"補題的時候"),"　答錯的要在同一組裡補對兩次才過關，衝刺也一樣，免得只是猜中。"):null,
      l.length?el("ul",{class:"wrongs arty"},Object.values(g).sort((a,b)=>b.qs.length-a.qs.length).map(x=>el("li",{style:`--sub:${Art.color(x.k.split("/")[0])}`},Art.sub(x.k.split("/")[0])||"",el("div",{},el("b",{},x.t),el("small",{},`${x.c}，錯 ${x.qs.length} 題`)),el("span",{},x.read?el("a",{class:"lnk",href:"#/"+x.k},"讀這節"):null,el("button",{class:"btn",onclick:()=>run(x.qs,x.t)},`補 ${x.qs.length} 題`))))):null):null];
  },
  /* 這學期各科混著出 10 題，沒做過的先 */
  async quick(){
    const T=S.term||IX.now,all=[];for(const s of IX.subjects.filter(s=>s.term===T))all.push(...(await bank(s.id,partOf(s))).qs);
    const w=q=>{const h=S.q[q.key];return !h?0:h.l?2:1},l=shuffle(all).sort((a,b)=>w(a)-w(b)).slice(0,10);
    return l.length?openRun(l.map(q=>({q})),{title:"隨機 10 題",back:["#/practice","回練習"],more:again("#/quick",all,10)}):V.none();
  },
  /* 做完一組，同一章再來一組 */
  async more(id,cid,n){
    const s=subject(id),c=s&&chapters(s).find(x=>x.id===cid),k=id+"/"+cid;if(!c?.ready)return V.none();const qs=chPool(await chapter(id,cid)),m=Math.max(1,Math.min(50,+n||10));if(!qs.length)return V.none();
    return openRun(byNeed(qs).slice(0,m).map(q=>({q})),{title:c.title,back:["#/"+k+"/quiz","回做題頁"],after:{k,step:"quiz"},more:again("#/more/"+k+"/"+m,qs,m)});
  },
  async mix(id,n){const {s,qs}=await bank(id,partOf(subject(id)));return qs.length?openRun(evenly(qs,+n||10).map(q=>({q})),{title:s.title+"：暖身",back:["#/"+id,s.title],more:again(`#/mix/${id}/${+n||10}`,qs,+n||10)}):V.none()},
  async weak(id){
    const {s,qs}=await bank(id,partOf(subject(id))),t=topics(qs).slice(0,3).map(x=>x.k),l=shuffle(qs.filter(q=>(q.tags||[]).some(k=>t.includes(k)))).sort((a,b)=>(S.q[a.key]?.l??-1)-(S.q[b.key]?.l??-1)).slice(0,20);
    return l.length?openRun(l.map(q=>({q})),{title:"優先補強",note:"主題："+t.join("、"),back:["#/"+id,s.title]}):V.none();
  },
  /* 收藏：#/fav 全部科目，#/fav/科 一科，再加 /1～3 是不熟程度，/0 是沒標的，/all 是全部 */
  async fav(id,lv){
    const s=subject(id),ks=Object.keys(S.fav).filter(k=>subject(k.split("/")[0])&&(!s||k.startsWith(s.id+"/"))),L=[];
    for(const k of ks){const q=await find(k).catch(()=>null);if(q&&(q.occ||usable(q)))L.push(q)}
    const base="#/fav/"+(s?s.id:"all"),by=n=>L.filter(q=>lvOf(q.key)===n),name=n=>n?`不熟 ${n}：${LV[n]}`:"還沒標程度",
      play=(l,t,back)=>openRun(shuffle(l).sort((a,b)=>lvOf(b.key)-lvOf(a.key)).slice(0,30).map(q=>({q})),{title:t,back:back||[s?"#/fav/"+s.id:"#/fav","回收藏"]});
    if(lv){const l=lv==="all"?L:by(+lv);if(l.length)return play(l,lv==="all"?"收藏的題目":"收藏，"+name(+lv))}
    if(s&&L.length&&!L.some(q=>lvOf(q.key)))return play(L,"收藏的題目",["#/"+s.id,s.title]);/* 都沒標程度就直接開始，和以前一樣 */
    const has=[3,2,1,0].map(n=>[n,by(n).length]).filter(x=>x[1]),per={};for(const q of L){const k=q.key.split("/")[0];per[k]=(per[k]||0)+1}
    return [el("p",{class:"mut"},s?el("a",{href:"#/"+s.id},s.title):el("a",{href:"#/practice"},"練習")),el("h1",{},"收藏的題目"),
      L.length?acts([[base+"/all","全部一起練",`${L.length} 題，不熟的先出`+(L.length>30?"，一次 30 題":"")],...(has.length>1||has[0][0]?has.map(([n,c])=>[`${base}/${n}`,name(n),`${c} 題`]):[])]):el("p",{},"還沒有收藏。做題時按「收藏」，或答完選不熟程度，題目就會放在這裡。"),
      s?Object.keys(S.fav).length>ks.length?el("p",{},el("a",{href:"#/fav"},"看所有科目的收藏")):null:Object.keys(per).length>1?acts(Object.entries(per).sort((a,b)=>b[1]-a[1]).map(([k,n])=>["#/fav/"+k,subject(k).title,`${n} 題`]),"照科目"):null];
  },
  async chapter(s,cid,tab){
    const c=chapters(s).find(x=>x.id===cid);if(!c)return V.none();
    const d=await chapter(s.id,cid),k=s.id+"/"+cid,base="#/"+k,calm=S.mode==="calm",sec=/^s\d+$/.test(tab||"")?+tab.slice(1):0;if(sec)tab="";
    const head=[el("div",{class:"chhead"},el("div",{},el("p",{class:"mut"},el("a",{href:"#/"+s.id},s.title)),el("h1",{},c.title)),Art.sub(s.id)||"")];
    if(!c.ready)return [...head,el("p",{},"這一章還沒有教材。拿到講義後，做成教材包從「教材」頁匯入，這裡就會出現內容。"),el("a",{class:"btn",href:"#/data"},"前往教材頁")];
    if(c.nat||c.notes===false){location.replace("#/practice/"+k);return head}
    const past0=d.qs.filter(isPast);const g=await Guide.load(s),kn=g?g.know.filter(x=>x.ch.includes(cid)):[],les=g?g.lessons.map((l,i)=>[l,i]).filter(([l])=>l.ch.includes(cid)):[],aim=["aim","考點",kn.length||d.teach&&past0];
    const past=past0,qs=chPool(d),short=calm?"":condense(d.notes);
    const tabs=(calm?[...(d.teach?[["","上課",1],["read","重點",d.notes]]:[["","重點",d.notes],["flow","圖解",d.flow]]),aim,["map","心智圖",d.notes],["cards",`必背卡 ${d.cards.length}`,d.cards.length],["fig",`認圖 ${d.figs.length+new Set(d.occ?.map(q=>q.occ.f)).size}`,d.figs.length+(d.occ?.length||0)],["pics",`真實圖 ${pics(d).length}`,pics(d).length],["quiz",`做題 ${d.qs.length}`,d.qs.length]]
      :[["","考點速讀",d.notes],["flow","圖解",d.flow],aim,["cards",`必背卡 ${d.cards.length}`,d.cards.length],["fig",`認圖 ${new Set(d.occ?.map(q=>q.occ.f)).size}`,d.occ?.length],["pics",`真實圖 ${pics(d).length}`,pics(d).length],["quiz",past.length?`考古題 ${past.length}`:`選擇題 ${qs.length}`,qs.length]]).filter(t=>t[2]);
    /* 分成讀、背、練三組，只攤開正在用的那組 */
    const GP=[["讀",["","read","map","flow"]],["背",["cards","aim"]],["練",["quiz","fig","pics"]]].map(([n,o])=>[n,o.map(x=>tabs.find(y=>y[0]===x)).filter(Boolean)]).filter(x=>x[1].length),now=tab||"",cg=GP.find(x=>x[1].some(y=>y[0]===now))||GP[0],lk=y=>base+(y[0]&&"/"+y[0]);
    const nav=el("nav",{class:"chnav","aria-label":"這一章"},el("div",{class:"tri"},GP.map(x=>el("a",{href:lk(x[1][0]),"aria-current":x===cg?"true":null},x[0]))),cg[1].length>1?el("div",{class:"tabs chtabs"},cg[1].map(y=>el("a",{class:"btn",href:lk(y),"aria-current":now===y[0]?"page":null},y[1]))):null);
    const nextCh=(l=>l[l.findIndex(x=>x.id===cid)+1])(inPart(s,chapters(s)).filter(x=>x.ready&&!x.nat&&x.notes!==false));
    const step=stepsOf(d),nx=id=>{const a=nx1(id);if(id!=="teach"&&!(id==="read"&&!d.teach)||!nextCh||a.getAttribute("href")==="#/")return a;
      const b=el("a",{class:"btn",href:`#/${s.id}/${nextCh.id}`},"先讀下一章："+nextCh.title);if(RD()){b.className="btn pri";a.className="btn"}return el("span",{class:"nx2"},RD()?[b,a]:[a,b])},nx1=id=>{const i=step.findIndex(x=>x[0]===id),n=step[i+1];return n?el("a",{class:"btn pri",href:base+n[2]},"下一步："+n[1]):el("a",{class:"btn pri",href:"#/"},"這章讀完了，回首頁")};
    let body;
    if(tab==="map")body=await mindmap(c.title,d,k);
    else if(tab==="flow"&&d.flow){await lib("assets/flow.js");const w=el("div");w.append(el("button",{class:"pri",onclick(){mark(k,"flow");w.replaceChildren(nx("flow"))}},"看懂了"));body=[flowFigure(d.flow,el),...les.flatMap(([l,i])=>[el("h2",{},"圖解課："+l.t),...l.f.map(Guide.fig),el("p",{},el("a",{class:"btn",href:`#/guide/${s.id}/${i+1}`},`從第 ${i+1} 課連貫讀`))]),calm?w:null]}
    else if(tab==="aim")body=d.teach?examPage(s,c,d,kn):[Guide.cards(s,kn)];
    else if(tab==="cards")body=cardPage(k,c,d.cards);
    else if(tab==="fig"){const w=el("div"),O=d.occ||[],F=[...new Set(O.map(q=>q.occ.f))],bk=["#/"+k+"/fig","回認圖"];body=[O.length?el("div",{class:"occhd"},el("p",{},`這章有 ${F.length} 張圖、${O.length} 題。先看圖自己想，點數字掀開；想好了再考。`),el("button",{type:"button",class:"pri",onclick:()=>occRun(O,12,c.title+"：認圖",bk)},`考 ${Math.min(12,O.length)} 題`)):null,...F.map(f=>occStudy(f,()=>occRun(O.filter(q=>q.occ.f===f),99,f.t,bk))),...d.figs.map(f=>figure(f,()=>{mark(k,"fig");w.replaceChildren(nx("fig"))})),w]}
    else if(tab==="pics"){const w=el("div"),l=pics(d),show=()=>w.replaceChildren(el("div",{class:"tabs"},el("button",{class:"pri",onclick:test},"考考自己"),),Guide.photos(l)),test=()=>w.replaceChildren(el("p",{},el("button",{onclick:show},"回圖鑑")),drill(shuffle(l).map(q=>({q})),()=>mark(k,"pics")));show();body=[w,l.some(q=>q.by)?el("p",{class:"mut"},"都是真的切片照片，作者和授權寫在每張下面。顏色和倍率會因染色、拍攝而不同，認形狀比認顏色可靠。"):el("p",{class:"mut"},"圖片來源：",el("a",{href:"https://www.cdc.gov/dpdx/",target:"_blank",rel:"noopener"},"CDC DPDx"),"。")]}
    else if(tab==="quiz")body=chQuiz(k,c,qs,()=>nx("quiz"));
    else if((calm||sec)&&d.teach&&!tab){
      const w=el("p",{class:"cta"});if(d.flow)await lib("assets/flow.js");w.append(el("button",{class:"pri",onclick(){mark(k,"teach");w.replaceChildren(nx("teach"));const q=window.Cell?.quip("read",{sid:s.id});if(q)w.after(q)}},S.step[k]?.teach?"再讀完一次了":"這章讀懂了"));
      Guide.sid=s.id;Guide.cid=c.id;Guide.occ=d.occ;await Learn.load();const t=Guide.teach(d.teach,g,d.flow,d.qs,d.nat),z0=Learn.zero(k),R=lastRun()||runs().filter(x=>!x.done&&x.cur).sort((a,b)=>b.t-a.t)[0];
      Learn.mark(t,k);Say.bars(t,k,d);Notes.paint(t,k);if(z0)t.querySelector(".route")?.before(z0);
      body=reader(t,s,c,[w,Notes.footer(k),beside(s,c),await Maps.foot(k),Learn.more(k),el("p",{class:"mut src"},"教材來源："+(/^依據/m.test(d.teach)?"見這一頁開頭的「依據」":"課程講義、上課內容、共筆和歷屆考題")+"。"+(d.upd?`最後更新 ${d.upd}。`:"")+"內容由 AI 協助整理，還沒有老師校對，和老師說的不同時以老師為準。"),Trust.foot(s,c)],k);if(!sec&&BACKY==null){const b=Read.bar(k,d);b&&body.unshift(b)}
      if(sec){const ret=S.ret&&Date.now()-S.ret.t<36e5?S.ret.h:R?.cur?"#/run/"+R.id:null;if(ret)body.push(el("div",{class:"retbar"},el("a",{class:"btn pri",href:ret},ret==="#/go"?"回到這回合":ret==="#/power"?"回到實力":"回到剛才那一題")));
        if(BACKY==null)setTimeout(()=>{const h=t.querySelector(`:scope>h2[data-n="${sec}"]`);if(h){h.classList.add("aim");h.scrollIntoView({block:"start"})}},120)}
    }
    else body=calm?reader(await Learn.load().then(()=>{const m=md(Terms.lesson(d.notes,k));Learn.mark(m,k);return m}),s,c,[el("p",{class:"cta"},el("button",{class:"pri",onclick(){mark(k,"read");this.replaceWith(nx("read"))}},"我讀完了")),beside(s,c)])
      :[short?md(Terms.lesson(short,k)):el("p",{},"這一章的重點還沒有標記【必背】等標籤，先看完整版。"),short?el("details",{},el("summary",{},"看完整重點"),md(Terms.lesson(d.notes,k))):md(Terms.lesson(d.notes,k))];
    const did=d.qs.filter(q=>S.q[q.key]),good=did.filter(q=>S.q[q.key].l).length;
    return [...head,el("p",{class:"mut chmeta"},[past.length?`考古 ${past.length} 題．`:null,el("span",{class:"lg"},`可練 ${d.qs.length} 題．`),did.length?`做過 ${did.length} 題：第一次就答對 ${did.filter(q=>S.q[q.key].f).length}`:"未測",did.length?`，現在會 ${good}`:null].filter(Boolean)),nav,...body];
  },
  /* 圖解課：從頭連貫讀一遍 */
  async guide(id,n){
    const s=subject(id),g=await Guide.load(s);if(!g?.lessons.length)return V.none();const k=id+"/~guide",i=Math.min(g.lessons.length,Math.max(1,+n||1+Math.max(0,g.lessons.findIndex((_,j)=>!S.step[k]?.[j+1]))))-1,L=g.lessons[i],last=i===g.lessons.length-1;
    const path=el("div",{class:"tabs"},g.lessons.map((l,j)=>el("a",{class:"btn",href:`#/guide/${id}/${j+1}`,"aria-current":i===j?"page":null},`${S.step[k]?.[j+1]?"✓ ":""}${j+1}. ${l.t.split("：")[0]}`)));
    setTimeout(()=>{const a=path.querySelector("[aria-current]");if(a)path.scrollLeft=a.offsetLeft-path.offsetLeft-20});
    return [el("p",{class:"mut"},el("a",{href:"#/"+id},s.title)),el("h1",{},L.t),path,...Guide.lesson(s,g,i),
      el("div",{class:"tabs",style:"margin-top:32px"},el("a",{class:"btn",href:`#/point/${id}/L${i+1}`},"做這課 10 題"),el("a",{class:"btn pri",href:last?"#/"+id:`#/guide/${id}/${i+2}`,onclick:()=>mark(k,i+1)},last?"12 課讀完了":"讀懂了，下一課"))];
  },
  /* 老師怎麼考：配分、對照去年、考點卡 */
  async aim(id){
    const s=subject(id),g=await Guide.load(s);if(!g)return V.none();const nm=c=>chapters(s).find(x=>x.id===c)?.title||c;
    if(!g.lessons.length||partOf(s)==="期中"){const cs=chapters(s).filter(c=>g.know.some(k=>k.g&&k.ch[0]===c.id));return [el("p",{class:"mut"},el("a",{href:"#/"+id},s.title)),el("h1",{},"考點卡"),el("p",{},"每一張都從考古題出發，再對照共筆整理。右邊的標籤說明為什麼要先看。"),...cs.map(c=>[el("h2",{},el("a",{href:`#/${id}/${c.id}`},c.title)),Guide.cards(s,g.know.filter(k=>k.g&&k.ch[0]===c.id))]).flat()]}
    const sec=(w,h,t)=>[el("h2",{},h),el("p",{},t),Guide.cards(s,g.know.filter(k=>k.who===w))];
    return [el("p",{class:"mut"},el("a",{href:"#/"+id},s.title)),el("h1",{},"期末怎麼考"),el("p",{},"對照今年投影片、上課內容和 114 期末記題整理。去年的規律不保證今年一樣。"),
      el("ul",{class:"rows aim"},g.aim.map(a=>el("li",{},el("div",{},el("b",{},a.ch.map((c,i)=>[i?"、":"",el("a",{href:`#/${id}/${c}`},nm(c))]).flat()),el("p",{class:"mut"},a.look||"")),el("strong",{},a.p+" 分")))),
      ...sec("lee","投影片 11 題（12 分）","114 期末第 41 到 50 題，記得內容的 8 題全部出自這 11 題。"),el("p",{},el("a",{class:"btn pri",href:`#/set/${id}/slide`},"做這 11 題")),
      ...sec("lin","考古重複率最高（23 分）","114 期末第 1、2、5、6 題和 108 期末是同一題，第 11 題在單元考古裡也有。"),el("p",{},el("a",{class:"btn pri",href:`#/set/${id}/rep`},"做重複出現的考古")),
      ...sec("chung","上課說過會考（14 分）","標「說過會考」的是上課明講會考，或期末考過的。"),el("details",{class:"unit"},el("summary",{},el("b",{},"說過不考的")),el("ul",{},g.skip.map(x=>el("li",{},x))))];
  },
  async point(id,k){
    const s=subject(id),g=await Guide.load(s);if(!g)return V.none();const les=/^L(\d+)$/.exec(k||""),x=les?g.lessons[les[1]-1]:g.know[k];if(!x)return V.none();
    const qs=[];for(const c of x.ch)qs.push(...(await chapter(id,c)).qs);const re=les?null:new RegExp(x.re,"i"),hit=q=>!re||re.test(q.stem+(q.zh||"")+q.ans.map(a=>q.options[a]).join());
    const l=spread(qs.filter(hit),10);return l.length?openRun(l.map(q=>({q})),{title:x.t,back:les?[`#/guide/${id}/${les[1]}`,"回圖解課"]:[`#/${id}/${x.ch[0]}/aim`,"回考點"]}):V.none();
  },
  async review(size){
    const items=[];let gone=0;
    for(const k of due()){const [a,b]=k.split("/");if(!subject(a))continue;try{const d=await chapter(a,b),q=d.all.find(q=>q.key===k&&usable(q)),card=d.cards.find(c=>c.key===k);if(q)items.push({q});else if(card)items.push({card});else if(k.includes("/#")){delete S.cards[k];gone=1}}catch{}}
    if(gone){save();badge()}
    const total=Object.keys(S.cards).filter(onNow).length;
    const wn=wrongsNow().length,n=+size,run=m=>openRun(items.slice(0,m),{title:"複習",back:["#/review","回複習"],note:m<items.length?"先做這一份就好。":""});
    if(items.length&&(S.mode==="sprint"&&!size))return run(60);
    if(items.length&&n>0)return run(Math.min(n,60));
    if(items.length)return [el("h1",{},"想複習多少"),el("p",{class:"mut"},"從最久沒看的開始挑。做一份就很夠，今天不做也沒關係，排程會留著。"),
      el("ul",{class:"pick"},[[5,"喝口水的時間"],[10,"約 5 分"],[20,"約 10 分"]].filter(([m],i)=>!i||items.length>m/2).map(([m,t],i)=>el("li",{},el("a",{href:"#/review/"+m,class:i===1||items.length<=5?"on":null},el("b",{},`${Math.min(m,items.length)} 題`),el("span",{},t))))),
      wn?el("p",{},el("a",{class:"lnk",href:"#/wrong"},"看錯題本")):null,el("p",{},el("a",{class:"lnk",href:"#/surprise"},"今天只想學新的")),SAYN(),
      el("details",{},el("summary",{},"排程有多少"),el("p",{},`到期 ${items.length} 項，全部排程 ${total} 項。`),el("label",{class:"chk"},el("input",{type:"checkbox",checked:!!S.dueN,onchange(){S.dueN=this.checked?1:0;save();badge()}}),"在選單上顯示到期數量")),shelf()];
    return [el("h1",{},"複習"),wn?el("p",{},el("a",{class:"btn",href:"#/wrong"},`錯題本 ${wn} 題`)):null,el("p",{},total?`今天沒有到期的項目。排程裡有 ${total} 項，到期當天會出現在這裡。`:"還沒有複習排程。做過的題目和必背卡會自動排進來。"),total?window.Cell?.quip("free"):null,el("a",{class:"btn",href:"#/"},"回首頁"),SAYN(),shelf()];
  },
  /* 收回一題：挑只錯過一次、放得比較久的，最容易收回來 */
  async win(){
    const last={};S.log.forEach(([k,t])=>last[k]=t);const l=wrongsNow().sort((a,b)=>S.q[a].n-S.q[b].n||(last[a]||0)-(last[b]||0)).slice(0,8);
    for(const k of shuffle(l)){const q=await find(k).catch(()=>null);if(q&&usable(q))return openRun([{q}],{title:"收回一題",back:["#/wrong","回錯題本"]})}
    return [el("h1",{},"沒有要收的題"),el("p",{},"目前沒有答錯的題目。"),el("a",{class:"btn pri",href:"#/"},"回首頁")];
  },
  /* 讀過還沒做題的章，各抽一題 */
  async taste(){
    const t=S.term||IX.now,l=[];for(const s of IX.subjects.filter(s=>s.term===t))for(const c of chapters(s))if(c.ready&&!c.nat){const st=S.step[s.id+"/"+c.id];if(!st?.teach&&!st?.read)continue;const qs=(await chapter(s.id,c.id)).qs;if(qs.length&&!qs.some(q=>S.q[q.key]))l.push(byNeed(qs)[0])}
    return l.length?openRun(shuffle(l).slice(0,3).map(q=>({q})),{title:"讀過的，試 3 題",back:["#/","回首頁"],note:"答錯很正常，這幾題只是告訴你哪一節要再看一眼。"}):V.none();
  },
  /* 抽一節沒讀過的，不看進度、不看錯題 */
  async surprise(){
    const t=S.term||IX.now,l=[];for(const s of IX.subjects.filter(s=>s.term===t))for(const c of chapters(s))if(c.ready&&c.teach&&!c.nat)l.push([s,c]);
    const fresh=l.filter(([s,c])=>!S.step[s.id+"/"+c.id]?.teach),pool=fresh.length?fresh:l;if(!pool.length)return V.none();
    const [s,c]=pool[Math.random()*pool.length|0],d=await chapter(s.id,c.id),h=[...d.teach.matchAll(/^## (.+)$/gm)].map((m,i)=>[i+1,m[1]]).filter(x=>!/想深一層|國考還會問/.test(x[1]));
    location.replace(`#/${s.id}/${c.id}/s${h[Math.random()*Math.min(5,h.length)|0][0]}`);return [el("p",{},"載入中…")];
  },
  async search(){setTimeout(()=>Find.open());return V.home()},
  async find(g,v){g=decodeURIComponent(g||"");v=decodeURIComponent(v||"");const l=await Find.set(g,v);return l.length?openRun(l.map(q=>({q})),{title:g==="one"?"練這一題":`「${v}」的${g}`}):[el("h1",{},"找不到這些題目"),el("p",{},el("button",{class:"btn",onclick:()=>Find.open(g==="one"?"":v)},"重新搜尋"))]},
  data(){
    const msg=el("p",{class:"msg","aria-live":"polite"});
    const say=(t,e)=>{msg.className="msg"+(e?" err":"");msg.textContent=t};
    const fresh=async t=>{await loadPacks();for(const k in cache)delete cache[k];Find.reset();await route();$(".msg").textContent=t};
    return [el("h1",{},"教材與備份"),el("h2",{},"匯入 PDF"),el("p",{},"講義、共筆、考古的 PDF 直接匯入，網站會對到章節、抓出選擇題。"),el("p",{},el("a",{class:"btn pri",href:"#/mine"},"我的講義")),el("h2",{},"教材包"),el("p",{},"整理好的教材包（.json）從這裡匯入。檔案只存在這台裝置的瀏覽器，不會上傳，也不會出現在公開網站上。"),
      el("h2",{},el("label",{for:"pk"},"匯入教材包（可一次選多個）")),el("input",{type:"file",id:"pk",accept:".json",multiple:true,async onchange(){
        const ok=[];for(const f of this.files){let p;try{p=JSON.parse(await f.text())}catch{say(`「${f.name}」不是有效的 JSON 檔案。`,1);return}
          const e=checkPack(p);if(e){say(`無法匯入「${f.name}」：${e}`,1);return}ok.push(p)}
        try{for(const p of ok)await tx("readwrite",s=>s.put(p));navigator.storage?.persist?.();await fresh("已匯入："+ok.map(p=>p.name).join("、"))}catch{say("瀏覽器無法儲存教材，可能是空間不足或無痕模式。",1)}}}),msg,
      packs.length?el("ul",{class:"rows"},packs.map(p=>el("li",{},el("div",{class:"stick",style:"position:static;border:0"},el("b",{},p.name),el("span",{class:"mut"},[p.chapters.length?`${p.chapters.length} 章，${p.chapters.reduce((n,c)=>n+(c.questions||[]).length,0)} 題`:"",(p.sources||[]).length?`${p.sources.length} 個雲端連結`:""].filter(Boolean).join("，")),el("button",{async onclick(){await tx("readwrite",s=>s.delete(p.name));await fresh(`已移除「${p.name}」`)}},"移除"))))):el("p",{class:"mut"},"目前沒有匯入的教材。"),
      el("h2",{},"完整備份"),el("p",{},"備份包含學習紀錄、匯入的教材包和歌單，不含 PDF 原檔。換裝置、換瀏覽器或清除瀏覽器資料前，先下載一份放到自己的雲端硬碟。",S.saved?` 上次備份：${new Date(S.saved).toLocaleDateString("zh-TW")}。`:""),
      el("button",{onclick(){S.saved=Date.now();save();const a=el("a",{href:URL.createObjectURL(new Blob([JSON.stringify({kind:"block-study-backup",v:1,state:S,packs})],{type:"application/json"})),download:`block-study-${new Date().toISOString().slice(0,10)}.json`});a.click();say("已下載備份。")}},"下載備份"),
      el("h3",{},el("label",{for:"pr"},"還原備份")),el("p",{class:"mut"},"會取代這台裝置目前的學習紀錄。"),el("input",{type:"file",id:"pr",accept:".json",async onchange(){
        try{const p=JSON.parse(await this.files[0].text());if(p.kind!=="block-study-backup"||!p.state.cards||!p.state.q||!Array.isArray(p.packs))throw 0;
          for(const k of p.packs)if(checkPack(k))throw 0;for(const k of p.packs)await tx("readwrite",s=>s.put(k));S={...S,exam:{},step:{},day:{},fav:{},log:[],pf:{},ex:null,exh:[],mode:"calm",...p.state,_sv:null};Read.anew();Cloud.forget();save();try{localStorage.setItem("bs-ep",Date.now())}catch{}mode();await fresh("已還原備份。")}catch{say("無法還原：這不是本站的備份檔。",1)}}})];
  },
  async account(){
    const msg=el("p",{class:"msg","aria-live":"polite"}),u=Cloud.user,say=(t,e)=>{msg.className="msg"+(e?" err":"");msg.textContent=t};
    const use=took,go=()=>Cloud.sync(()=>S,use).then(()=>say("已同步，"+new Date().toLocaleTimeString("zh-TW",{hour:"2-digit",minute:"2-digit"})+"。")).catch(e=>say("同步失敗："+e.message,1));
    if(!Cloud.ready)return [el("h1",{},"帳號與同步"),el("p",{},"還沒有接上後端，學習紀錄只存在這台瀏覽器。站長照 README 的「雲端同步」設定完就會出現登入。"),el("a",{class:"btn",href:"#/data"},"先下載備份")];
    if(u){await Cloud.me().catch(()=>{});return [el("h1",{},"帳號與同步"),el("p",{},"目前登入：",el("b",{},u.email||""),`（${ROLE[Crew.role]}）`),el("p",{class:"mut"},"做題後約 8 秒自動上傳。換裝置登入同一個帳號，兩邊的紀錄會合併。"),
      el("div",{class:"tabs"},el("button",{class:"pri",onclick:go},"立即同步"),Crew.staff?el("a",{class:"btn",href:"#/crew"},"管理"):null,el("button",{onclick:()=>Cloud.out().then(route)},"登出")),msg,
      Crowd.sw(),
      el("details",{},el("summary",{},"刪除帳號"),el("p",{class:"mut"},"雲端的帳號、進度和回報會立刻刪除，不能復原。這台裝置上的紀錄會留著。"),el("button",{type:"button",onclick:async e=>{const b=e.target;if(b.dataset.ok!=="1"){b.dataset.ok="1";b.textContent="確定刪除，再按一次";return}b.disabled=true;try{await Cloud.api("/rest/v1/rpc/delete_me",{method:"POST",body:"{}"});await Cloud.out();route()}catch(x){b.disabled=false;say("沒有刪除成功："+x.message,1)}}},"刪除我的帳號"))]}
    const em=el("input",{type:"email",id:"em",autocomplete:"email",required:true}),pw=el("input",{type:"password",id:"pw",autocomplete:"current-password",minlength:8,required:true}),P=await Cloud.providers();let kind="in";
    const form=el("form",{class:"start",onsubmit(e){e.preventDefault();kind=e.submitter?.value||"in";say("處理中…");
      Cloud.sign(kind,em.value.trim(),pw.value).then(x=>{if(x==="confirm"){say("註冊完成，請到信箱點確認連結後再登入。");return}return Cloud.sync(()=>S,use).then(route)}).catch(e=>say(/invalid login/i.test(e.message)?"信箱或密碼不對。":/already/i.test(e.message)?"這個信箱已經註冊過，請直接登入。":/not confirmed/i.test(e.message)?"信箱還沒確認，請到信箱點確認連結。":"沒有成功："+e.message,1))}},
      el("div",{class:"fld"},el("label",{for:"em"},"Email"),em),el("div",{class:"fld"},el("label",{for:"pw"},"密碼（至少 8 碼，不要和其他網站共用）"),pw),el("div",{class:"tabs"},el("button",{class:P.google?"":"pri",value:"in"},"登入"),el("button",{value:"up"},"註冊新帳號")));
    if(V.fail){say("Google 登入沒有成功："+V.fail,1);V.fail=""}
    return [el("h1",{},"登入"),el("p",{},"登入後，手機和電腦的進度會自動合併。不登入也能用全部功能。"),P.google?el("button",{type:"button",class:"pri gbtn",onclick:()=>Cloud.google()},"用 Google 登入"):null,msg,P.google?el("details",{},el("summary",{},"改用 Email 和密碼"),form):form];
  },
  crew:()=>Crew.page(),
  none(){return [el("h1",{},"找不到這一頁"),window.Cell?.quip("none"),el("a",{class:"btn",href:"#/"},"回首頁")]}
};
function checkPack(p){
  if(!p||typeof p.name!=="string"||!p.name||!Array.isArray(p.chapters))return "缺少 name 或 chapters。";
  for(const x of p.subjects||[])if(!/^[\w-]+$/.test(x.id||"")||!x.title||!IX.terms.some(t=>t.id===x.term))return "新增科目需要英數字 id、title 和正確的 term。";
  const has=id=>subject(id)||(p.subjects||[]).some(x=>x.id===id);
  for(const x of p.sources||[])if(!has(x.subject)||!x.title||!x.url)return `來源「${x.title||x.url||"未命名"}」格式有誤。`;
  for(const m of p.mocks||[])if(!has(m.subject)||!m.title||!(m.minutes>0)||!Array.isArray(m.sections)||m.sections.some(x=>!(x.n>0)||!(x.points>0)))return `模擬考「${m.title||"未命名"}」格式有誤。`;
  for(const c of p.chapters){
    if(!has(c.subject))return `找不到科目「${c.subject}」。`;
    if(!/^[\w-]+$/.test(c.id||""))return "每一章都需要英數字 id。";
    for(const q of c.questions||[]){if(q.accept){if(!q.id||!q.stem||!Array.isArray(q.accept)||!q.accept.length)return `${c.id} 的輸入題「${q.id||"未命名"}」格式有誤。`;q.options=[];q.answer=[];continue}if(!q.id||!q.stem||!Array.isArray(q.options)||![].concat(q.answer).length||[].concat(q.answer).some(a=>!Number.isInteger(a)||!q.options[a]))return `${c.id} 的題目「${q.id||q.stem||"未命名"}」格式或答案有誤。`}
    for(const f of c.figures||[])if(!f.title||!(f.svg||/^data:image\//.test(f.image||""))||!Array.isArray(f.labels))return `${c.id} 的圖像格式有誤。`;
  }
}
/* 從舊網址搬過來：進度放在 # 後面，不會送到伺服器 */
async function landed(){
  const m=location.hash.match(/^#move=([\w-]+)$/);if(!m)return;
  history.replaceState(null,"",location.pathname+"#/");
  try{const b=Uint8Array.from(atob(m[1].replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0)),j=JSON.parse(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream("gzip"))).text());
    if(j.s&&typeof j.s==="object")S={...S,...Cloud.merge(j.s,S)};for(const k of j.p||[])if(!checkPack(k))await tx("readwrite",s=>s.put(k));save();mode()}catch(e){console.warn("搬家資料讀取失敗",e)}
}
/* 這一頁算在哪個選單底下。做題看它從哪裡開始的 */
function navOf(a,b){
  const sp=S.mode==="sprint";
  if(a==="run"){const h=(runs().find(x=>x.id===b)?.back?.[0]||"").replace(/^#\/?/,"").split("/");return h[0]&&h[0]!=="run"?navOf(...h):"#/practice"}
  if(["mix","quick","find","weak","fav","occ","papers","station","resume"].includes(a))return "#/practice";
  if(sp)return ["practice","exam","power","hot"].includes(a)?"#/"+a:null;
  if(["wrong","win","review","taste"].includes(a)||a==="say"&&!b)return "#/review";if(a==="say")return "#/learn";
  if(a==="exam"||a==="power"||a==="practice")return "#/"+a;
  return subject(a)||["set","sec","guide","aim","point","cases","compare","analysis","topic","sheet","maps","mine","notes"].includes(a)?"#/learn":null;
}
let turn=0;
async function route(){
  const me=++turn,[a,b,t,t2]=location.hash.replace(/^#\/?/,"").split("/"),D=document.documentElement.classList;let v;
  /* 按下去馬上有反應：選單先亮，超過 0.12 秒還沒好就出現進度條 */
  const on1=navOf(a,b);
  document.querySelectorAll("#links a").forEach(x=>x.getAttribute("href")===(on1||"#/"+(a==="cram"?"":a||""))?x.setAttribute("aria-current","page"):x.removeAttribute("aria-current"));
  if(a!=="go")delete document.documentElement.dataset.focus;
  const wait=setTimeout(()=>me===turn&&D.add("busy"),120);
  if(a==="cram"&&S.mode!=="sprint")mode("sprint");
  try{v=await(!a?V.home():["set","mix","weak","sheet","analysis","topic","guide","aim","point","sec","occ","doubt","cases"].includes(a)&&b?(subject(b)?V[a](b,t,t2):V.none()):["practice","exam","find","power","review","doubt","trust","compare","papers","fav"].includes(a)?V[a](b,t):["cram","learn","quick","start","surprise","win","taste","resume","search","data","hot","roots","account","crew","station"].includes(a)?V[a]():a==="wrong"?V.wrong(b):a==="run"?V.run(b):a==="more"?V.more(b,t,t2):a==="go"?Sprint.go():a==="exams"?Sprint.exams(b):a==="cell"?Cell.page():a==="notes"?V.notes(b,t):a==="say"?V.say(b,t,t2):a==="maps"?(b?Maps.page(b):Maps.list()):a==="mine"?(b?Mine.page(b,t,t2):Mine.list()):!subject(a)?V.none():b?V.chapter(subject(a),b,t):V.subject(subject(a)))}
  catch(e){v=[el("h1",{},"這一頁載入失敗"),el("p",{},e.message+"。請確認網路後重新整理。")]}
  clearTimeout(wait);if(me!==turn)return;D.remove("busy");
  const sj=subject(a)?a:["sec","analysis","mix","weak","guide","aim","set","practice","topic","occ","compare","papers","cases"].includes(a)&&subject(b)?b:null;sj?main.style.setProperty("--sub",Art.color(sj)):main.style.removeProperty("--sub");main.classList.toggle("sj",!!sj);
  main.replaceChildren(...v.filter(Boolean));
  document.title=(main.querySelector("h1")?.textContent||"")+"｜"+IX.title;badge();newVer();
}
/* 捲動位置：按上一頁、下一頁或重新整理時回到原本的地方；點連結則從頂端開始 */
history.scrollRestoration="manual";let POS={},HI=0,BACKY=null;try{POS=JSON.parse(sessionStorage.getItem("pos")||"{}")}catch{}
const stamp=()=>{const i=history.state?.i;if(i!=null){HI=i;return POS[i]??0}HI=Math.max(0,...Object.keys(POS).map(Number),HI)+1;POS[HI]=0;history.replaceState({...history.state,i:HI},"");return null};
let HOLD=false;addEventListener("scroll",()=>{if(!HOLD)POS[HI]=Math.round(scrollY)},{passive:true});
addEventListener("pagehide",()=>{LEAVE?.();try{sessionStorage.setItem("pos",JSON.stringify(POS))}catch{}});
async function visit(){const p=SPOT?.h===location.hash?SPOT:null;SPOT=null;LEAVE?.();LEAVE=null;GOTO=null;HOLD=true;BACKY=stamp();if(p)BACKY=p.y;await route();HERE=location.hash;const y=GOTO??BACKY??0;scrollTo(0,y);if(p)land(p);requestAnimationFrame(()=>{p?land(p):scrollTo(0,y);HOLD=false;POS[HI]=Math.round(scrollY)});GOTO=null}
addEventListener("hashchange",()=>{if(!window.IXr)return;/* 章節表還沒載入，開機完會自己畫 */visit().then(()=>{main.focus({preventScroll:true});Find.land()})});
/* 板塊跟著游標傾斜，越寬的板塊角度越小 */
{const Q=".tiles a,.sc,.hello,.todo>div,.flash,form.start";let cur=null;const off=()=>{if(cur){cur.classList.remove("on");cur=null}};
if(matchMedia("(hover:hover)").matches){addEventListener("pointermove",e=>{if(e.pointerType!=="mouse")return;const c=e.target.closest?.(Q);if(c!==cur){off();if(!c)return;cur=c;c.classList.add("lift");void c.offsetWidth;c.classList.add("on");cur.box=c.getBoundingClientRect()}if(!c)return;
  const b=c.box,m=Math.min(8,2200/b.width),x=Math.max(0,Math.min(1,(e.clientX-b.left)/b.width))-.5,y=Math.max(0,Math.min(1,(e.clientY-b.top)/b.height))-.5;c.style.setProperty("--ry",(x*m).toFixed(2)+"deg");c.style.setProperty("--rx",(-y*m).toFixed(2)+"deg")},{passive:true});
document.documentElement.addEventListener("pointerleave",off);addEventListener("scroll",off,{passive:true})}}
/* 資料還沒載好就按搜尋時先記住，載好再打開 */
let early=0;const ask=()=>window.IXok?Find.open():early=1;
addEventListener("keydown",e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"||e.key==="/"&&!e.target.matches("input,textarea,select")&&!document.querySelector("dialog[open]")){e.preventDefault();ask()}});$("#sbtn").onclick=ask;
$(".skip").onclick=e=>{e.preventDefault();main.focus()};
/* 有新版：裝好以後才提醒，做題、考試、跑台途中先不跳出來 */
let FRESH=false,LATER=0;
/* 登入過期、被登出時說一聲，不然會以為還在同步 */
const lostNote=()=>{if(!Cloud.lost(S))return null;const p=el("p",{class:"mut lost"},"這台已經登出，新的紀錄只存在這台。",el("a",{href:"#/account"},"重新登入"),el("button",{type:"button",class:"lnk",onclick(){Cloud.quiet();p.remove();Cloud.ready&&document.querySelector("#acc .lb")&&(document.querySelector("#acc .lb").textContent="登入")}},"知道了"));return p};
const newVer=()=>{const o=document.querySelector(".newv"),b=/^#\/(run|sec|mix|weak|set|occ|go|station|win|surprise)\b|^#\/exam\/run/.test(location.hash);if(!FRESH||b||Date.now()<LATER){o?.remove();return}if(o)return;
  document.body.append(el("div",{class:"newv",role:"status"},el("span",{},"有新版可以用"),el("button",{type:"button",class:"pri",onclick(){save();location.reload()}},"更新"),el("button",{type:"button",class:"lnk",onclick(){LATER=Date.now()+36e5;newVer()}},"等一下")))};
if("serviceWorker" in navigator&&location.protocol==="https:"){const sw=navigator.serviceWorker;let had=!!sw.controller,at=Date.now();
  /* 這頁本來就是新版的話不用提醒 */
  sw.addEventListener("controllerchange",async()=>{const h=had;had=true;if(h&&!(await caches.keys().catch(()=>[])).includes("67h-"+VER)){FRESH=true;newVer()}});
  addEventListener("load",()=>setTimeout(()=>sw.register("sw.js").then(r=>{const ask=()=>{if(Date.now()-at>6e5){at=Date.now();r.update().catch(()=>{})}};document.addEventListener("visibilitychange",()=>document.hidden||ask());setInterval(ask,18e5)}).catch(()=>{}),4000))}
(async()=>{try{IX=await get("data/index.json",1);BASE=IX.subjects;$(".brand").textContent=IX.title;await landed();await loadPacks();window.IXr=1;roll();const acc=$("#acc"),lab=()=>{const t=!Cloud.user?Cloud.lost(S)?"重新登入":"登入":{busy:"同步中",err:"同步失敗",ok:"已同步"}[Cloud.state]||"帳號";acc.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 20c1-4 4-6 8-6s7 2 8 6"/></svg>';acc.append(el("span",{class:"lb"},t));acc.setAttribute("aria-label",t);acc.title=t;acc.dataset.s=Cloud.user?Cloud.state:"out";/* 打開首頁以後才發現登入失效：補上那一行 */if(window.IXok&&/^#?\/?$/.test(location.hash)&&!document.querySelector(".lost")){const n=lostNote();n&&main.querySelector(".mast,h1")&&(main.querySelector(".mast")||main.querySelector("h1")).after(n)}else if(Cloud.user)document.querySelector(".lost")?.remove()};try{Cloud.init(await get("data/cloud.json",1),lab,sv)}catch{}acc.hidden=!Cloud.ready;const bk=await Cloud.back();if(bk)V.fail=bk;lab();await window.Crew?.start();await Trust.regrade();Crowd.send();Trust.load().catch(()=>{});if(Cloud.user)Cloud.me().catch(()=>{});window.IXok=1;Cloud.sync(()=>S,m=>{took(m);route()}).catch(()=>{});$("#mbtn").onclick=music;$("#mbtn").replaceChildren(ICON("music"));$("#sbtn").prepend(ICON("search"));$("#sbtn").onpointerenter=()=>Find.build().catch(()=>{});$("#theme").onclick=()=>{S.theme=dark()?"light":"dark";save();mode();if(/\/map$/.test(location.hash))route()};sysDark.onchange=()=>mode();mode();
  document.querySelectorAll("#mode button").forEach(b=>b.onclick=()=>{mode(b.value);if(location.hash==="#/"||!location.hash)route();else location.hash="#/"});if(early)Find.open();await Cell.start();await visit()}catch(e){main.textContent="網站資料載入失敗，請重新整理。"}})();
