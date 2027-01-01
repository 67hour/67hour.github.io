"use strict";
/* 教材可信度：兩種說法並列、每章的來源與查核、勘誤紀錄、答案更正後的紀錄處理。
   原則：AI 的檢查一律寫 AI，沒有真人查核過就寫沒有。 */
const Trust=(()=>{
  let P=null,D=null,DB=new Set();
  const load=()=>P||=Promise.all([get("data/review.json",1),get("data/sources.json",1),get("data/errata.json",1),get("data/doubt.json",1)]).then(([r,s,e,d])=>{DB=new Set(d.map(x=>x.k));return D={r,s,e}}).catch(x=>{P=null;throw x});
  const nameOf=at=>{const [a,b]=at.split(".")[0].split("/"),s=subject(a),c=s?.chapters.find(x=>x.id===b);return{s,c,h:`#/${a}/${b}`,t:s?s.title+(c?"．"+c.title:""):at}};
  const KIND={notes:"重點",map:"心智圖",q:"題目"},part=at=>KIND[at.split(".")[1]]||"課文";
  const cite=k=>{const x=D.s[k];return x?el("a",{href:x.url,target:"_blank",rel:"noopener"},`${x.publisher}《${x.title}》${x.section?" "+x.section:""}`):k};
  const cites=l=>l.length?l.flatMap((k,i)=>[i?"；":"",cite(k)]):["來源待補，還沒有找到可以打開對照的資料"];
  /* ::vary 考試|… || 現行|… || 差在哪|… || 來源|代號,代號 */
  const LB={考試:"課堂與考試答案",現行:"現行醫學觀念",另一套:"另一套說法",差在哪:"差異和可能原因"};
  function vary(x){
    const dl=el("dl",{}),box=el("section",{class:"vary"},el("h3",{},"有兩種說法，考試照上面那個"),dl);
    for(const p of x.split("||")){const i=p.indexOf("|"),k=p.slice(0,i).trim(),t=p.slice(i+1).trim();if(!t)continue;
      const dd=k==="來源"?el("dd",{class:"cites"},"載入中…"):el("dd",{},Guide.inl(t));dl.append(el("div",{class:k==="考試"?"ex1":null},el("dt",{},k==="來源"?"資料來源":LB[k]||k),dd));
      if(k==="來源")load().then(()=>dd.replaceChildren(...cites(t.split(",").map(z=>z.trim()).filter(Boolean)))).catch(()=>dd.textContent="來源清單讀不到，連上網路後再打開這一頁。")}
    return box;
  }
  const row=(e,at)=>el("li",{class:"erow"},el("p",{class:"mut"},`${e.id}　${e.date}　${e.type}　`,at?part(at):[...new Set(e.edits.map(x=>x.at))].flatMap((a,i)=>{const n=nameOf(a);return[i?"、":"",el("a",{href:n.h},n.t),`（${part(a)}）`]})),
    ...e.edits.filter(x=>!at||x.at.startsWith(at.split(".")[0])).map(x=>el("div",{class:"dif"},el("p",{class:"o"},el("b",{},"原本"),clean(x.old)),el("p",{class:"n"},el("b",{},"改成"),clean(x.new)||"（刪掉）"))),
    el("p",{},el("b",{},"為什麼　"),e.why),el("p",{class:"cites"},el("b",{},"根據　"),...cites(e.src)));
  const clean=t=>t.replace(/^::vary .*$/gm,"（加上兩種說法的對照）").replace(/^::\w+ /gm,"").replace(/\*\*|==|^## /gm,"").replace(/ \|\| /g,"／").replace(/\s?\|\s?/g,"：").replace(/;/g,"；").replace(/ > /g," → ").replace(/\s*(>|→|\|\|)\s*$/,"").trim();
  /* 每章最後：這一章的內容哪裡來、查核到哪裡 */
  function foot(s,c){
    const k=s.id+"/"+c.id,body=el("div",{},el("p",{class:"mut"},"載入中…"));
    const fill=()=>load().then(()=>{const L=D.e.filter(e=>e.edits.some(x=>x.at.split(".")[0]===k)),src=L.filter(e=>e.src.length).length,rd=D.r.read[k];
      body.replaceChildren(el("ul",{class:"stat7"},
        el("li",{},el("b",{},"內容來源"),"課堂講義、上課內容、歷屆共筆和考古題，由 AI 整理成課文。"),
        el("li",{},el("b",{},"AI 通讀"),rd?`${rd} 讀過全章，專門找說得太絕對、過時和前後矛盾的句子。這不等於每一句都對過來源。`:"還沒有。"),
        el("li",{},el("b",{},"修正"),L.length?`${L.length} 處，其中 ${src} 處對照過可以打開的來源，${L.length-src} 處來源待補。`:"通讀後沒有需要改的句子。"),
        el("li",{},el("b",{},"真人查核"),"還沒有老師或學長姐查核過。和老師說的不同時，以老師為準。")),
        L.length?el("details",{class:"unit"},el("summary",{},el("b",{},`這一章改過的 ${L.length} 處`)),el("ul",{class:"errs"},L.map(e=>row(e,k)))):"",
        el("div",{class:"tabs"},el("a",{class:"btn",href:"#/trust"},"全站查核進度"),Crew.tools({key:k+"/~page"},"回報這一章的錯誤")))}).catch(()=>body.replaceChildren(el("p",{},"查核資料讀不到。"),el("button",{type:"button",onclick:()=>{body.replaceChildren(el("p",{class:"mut"},"載入中…"));fill()}},"再試一次")));
    return el("details",{class:"unit trust",ontoggle(){if(this.open&&!this.dataset.f){this.dataset.f=1;fill()}}},el("summary",{},el("b",{},"這一章的來源與查核")),body);
  }
  /* 詳解最下面一行：題目從哪來、詳解誰寫的、查核到哪裡 */
  const own=q=>/本站練習|原創|新題|變化題/.test(q.source||"");
  const q=x=>{if(isMine(x))return el("p",{class:"mut tq"},"從你匯入的 PDF 抓出來的，網站沒有查核過答案和詳解。");const t=isNat(x)?"國考原題":x.occ||x.by||x.photo?"看圖題，圖片來源寫在圖下":own(x)?"本站出的練習題，不是考古題":isPast(x)?"歷屆考題，由同學整理，題目可能和原卷有出入":"系上整理的練習題";
    return el("p",{class:"mut tq"},t+"。",x.explain||x.why?"詳解由 AI 整理，沒有真人查核。":"",DB.has(x.key)?el("a",{href:"#/doubt/"+x.key.split("/")[0]},"這題答案有爭議"):null,S.rgd?.[x.key]?"這題的答案更正過，更正前的作答不算。":"")};

  /* 答案更正：更正日期以前的作答不算，錯題本和複習排程都拿掉，等你重做。
     清單有兩個：data/regrade.json（改版時更正）和協作者線上改的答案 */
  async function regrade(){
    let L=[];try{L=await get("data/regrade.json",1)}catch{return 0}
    for(const [k,f] of Object.entries(window.Crew?.fix||{}))if(f.patch?.answer)L.push({k,at:f.at});
    if(!L.length)return 0;const last={};for(const [k,t] of S.log)last[k]=Math.max(last[k]||0,t);let n=0;
    for(const {k,at} of L){const t=+new Date(at),l=last[k]||+new Date(S.cards[k]?.f?.last_review||0);if(!S.q[k]||l>=t)continue;delete S.q[k];delete S.cards[k];if(S.conf)delete S.conf[k];if(S.guess?.[k]){delete S.guess[k];last1("guess",k,0)}(S.rgd||={})[k]=at;n++}
    if(n)save();return n;
  }

  const TAB=[["","進度"],["errata","勘誤紀錄"],["sources","資料來源"]];
  async function page(t){
    await load();const {r,e,s}=D,T=r.total,hd=[el("h1",{},"教材查核"),el("nav",{class:"tabs","aria-label":"教材查核"},TAB.map(([k,n])=>el("a",{class:"btn",href:"#/trust"+(k&&"/"+k),"aria-current":(t||"")===k?"page":null},n)))];
    if(t==="errata"){
      const L=[...e].reverse(),out=el("div"),sel=el("select",{id:"es",onchange:draw},el("option",{value:""},"全部科目"),IX.subjects.filter(x=>e.some(y=>y.edits.some(z=>z.at.startsWith(x.id+"/")))).map(x=>el("option",{value:x.id},x.title))),kw=el("input",{type:"search",id:"ek",placeholder:"例如：黃體、R₀",oninput:draw});let n=20;
      function draw(){const w=kw.value.trim().toLowerCase(),l=L.filter(x=>(!sel.value||x.edits.some(z=>z.at.startsWith(sel.value+"/")))&&(!w||JSON.stringify(x).toLowerCase().includes(w)));out.replaceChildren(el("p",{class:"mut","aria-live":"polite"},l.length?`${l.length} 筆`:"沒有符合的紀錄，換個字試試。"),el("ul",{class:"errs"},l.slice(0,n).map(x=>row(x))),l.length>n?el("button",{type:"button",onclick(){n+=20;draw()}},`再看 ${Math.min(20,l.length-n)} 筆`):"")}
      draw();return [...hd,el("p",{},"改過的醫學內容都留在這裡，原本怎麼寫、為什麼改、根據什麼。考試答案沒有被改掉，和現行說法不同時兩個都寫。"),el("div",{class:"filter two"},el("div",{class:"fld"},el("label",{for:"es"},"科目"),sel),el("div",{class:"fld"},el("label",{for:"ek"},"找一個詞"),kw)),out];
    }
    if(t==="sources")return [...hd,el("p",{},`修正時實際打開對照過的 ${Object.keys(s).length} 個來源。講義、投影片和共筆不公開，所以不列在這裡。`),el("ul",{class:"srcs"},Object.entries(s).sort((a,b)=>a[1].title.localeCompare(b[1].title)||a[0].localeCompare(b[0],"en",{numeric:true})).map(([k,x])=>el("li",{},cite(k),el("small",{},`${x.type}　用在 ${e.filter(y=>y.src.includes(k)).length} 筆修正`))))];
    const num=(a,b,c)=>el("div",{},el("b",{},""+a),el("span",{},b),el("small",{},c));
    return [...hd,el("p",{},`${r.at} 的實際狀況。網站還沒有任何內容經過老師或真人查核，請把它當成同學整理的筆記，不要當成標準答案。`),
      el("div",{class:"tnum"},num(`${T.read} / ${T.ch}`,"章 AI 通讀過","只找明顯的錯，不是逐句查核"),num(T.fix,"筆修正",`${T.src} 筆有來源，${T.fix-T.src} 筆來源待補`),num(T.vary,"處並列兩種說法","考試答案和現行觀念不同"),num(T.doubt,"題答案有爭議","都是國考，照官方答案計分"),num(T.human,"章真人查核","還沒有")),
      el("h2",{},"各科"),el("div",{class:"tw",tabindex:"0",role:"region","aria-label":"各科查核進度，可左右捲動"},el("table",{class:"power stk"},el("thead",{},el("tr",{},["科目","章","AI 通讀","修正","有來源","兩種說法","爭議題","題目","有詳解"].map(h=>el("th",{scope:"col"},h)))),el("tbody",{},r.subjects.map(p=>el("tr",{},el("th",{scope:"row"},el("a",{href:"#/"+p.id},p.t)),[p.ch||"－",p.ch?p.read:"－",p.fix,p.src,p.vary,p.doubt,p.q,p.ex].map((v,i)=>el("td",{"data-l":["章","AI 通讀","修正","有來源","兩種說法","爭議題","題目","有詳解"][i]},""+v))))))),
      el("h2",{},"七種狀態是什麼意思"),el("ol",{class:"seven"},[
        ["真人查核過","有老師或專業的人看過並確認。目前 0 章。"],["AI 對照過來源",`改的時候打開教科書、論文或官方文件比對過，目前 ${T.src} 筆修正。`],["教授講義","照上課講義和投影片整理，沒有另外查證。"],["歷屆共筆","照同學的共筆整理，可能有抄錯。"],["尚未查核","其他沒有特別標示的句子都算這一類，佔大部分。"],["有爭議","考古答案和課本對不上，列在「想問老師的題目」。"],["已知錯誤，等修正","目前沒有。發現後會先列在勘誤紀錄。"]].map(([a,b])=>el("li",{},el("b",{},a),b))),
      el("h2",{},"自動檢查"),el("p",{},`程式檢查了 ${T.q} 題：題號、答案、選項、翻譯、圖片和連結。結果：${Object.entries(r.audit).filter(([,v])=>v).map(([k,v])=>`${k} ${v}`).join("、")||"沒有問題"}。這只代表格式沒壞，不代表醫學內容正確。`),
      el("p",{},"看到不對的地方，在題目下面或每章最後按「回報」。")];
  }
  return{vary,foot,q,regrade,page,load,cites,doubt:k=>DB.has(k)};
})();
V.trust=t=>Trust.page(t);
