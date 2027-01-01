/* 圖解課、考點卡：資料在 data/<科目>/guide.json */
window.Guide=(()=>{
  const up=x=>x.split(/(?<=\be|\d)\^(\((?:[^()]|\([^()]*\))*\)|[−-]?[\w.β₀-₉]+)/).map((y,i)=>i%2?el("sup",{},y[0]==="("?y.slice(1,-1):y):y).filter(y=>y!=="");
  const bold=t=>{const d=el("span");String(t).split(/\*\*(.+?)\*\*/).forEach((x,i)=>x&&d.append(...(i%2?[el("b",{},...up(x))]:up(x))));return d};
  const load=async s=>s.guide||s.know?(await bag(s.id))["guide.json"]:null;
  /* 一張分步圖：點步驟或按下一步，圖一塊一塊亮起來 */
  function fig(f){
    const pic=el("div",{class:"gpic"});pic.innerHTML=html(f.svg,1);const n=f.s.length,gs=[...pic.querySelectorAll("[data-s]")];let at=1;
    const li=f.s.map((t,i)=>el("li",{},el("button",{type:"button",onclick:()=>go(i+1)},el("b",{},""+(i+1)),el("span",{},t))));
    const next=el("button",{type:"button",class:"pri",onclick:()=>go(at>=n?1:at+1)}),all=el("button",{type:"button",onclick:()=>go(n)},"全部顯示");
    const go=k=>{at=k;gs.forEach(g=>g.classList.toggle("off",+g.dataset.s>k));li.forEach((x,i)=>i+1===k?x.firstChild.setAttribute("aria-current","step"):x.firstChild.removeAttribute("aria-current"));next.textContent=k>=n?"重看":"下一步"};go(1);
    return el("section",{class:"gfig"},el("h3",{},f.h),el("div",{class:"gbox"},pic,el("div",{},el("ol",{},li),el("div",{class:"tabs"},next,all))));
  }
  const lesson=(s,g,i)=>{const L=g.lessons[i];return [el("p",{class:"lead"},L.pre),...L.f.map(fig),el("h3",{},"把它串起來"),...L.say.map(t=>el("p",{},bold(t))),
    el("details",{class:"unit"},el("summary",{},el("b",{},"先自己講一次："+L.ask)),el("p",{},L.ans))]};
  const card=(s,k)=>el("details",{class:"unit know"},el("summary",{},el("b",{},k.t),k.hot?el("small",{class:"k r"},k.g?(k.tag||"考過多次"):k.who==="chung"?"說過會考":"期末考過"):null),
    el("h4",{},"考什麼"),el("ul",{class:"asked"},k.test.map(t=>el("li",{},el("span",{class:"k"},t[0])," ",t[1],t[2]?el("b",{class:"a"},(t[3]?"要選的（錯的或例外）：":"答：")+t[2]):null))),
    el("h4",{},"為什麼"),el("ol",{},k.w.map(x=>el("li",{},bold(x)))),
    k.b?el("div",{class:"tw md",tabindex:"0",role:"region","aria-label":"表格，可左右捲動"},el("table",{},el("thead",{},el("tr",{},k.b[0].map(c=>el("th",{scope:"col"},bold(c))))),el("tbody",{},k.b.slice(1).map(r=>el("tr",{},r.map(c=>el("td",{},bold(c)))))))):null,
    el("p",{class:"trap"},el("b",{},"易錯　"),bold(k.x)),k.m?el("p",{class:"tip"},el("b",{},"記法　"),bold(k.m)):null,
    el("div",{class:"tabs"},el("a",{class:"btn",href:`#/point/${s.id}/${k.id}`},"練這個考點"),k.g?el("a",{class:"btn",href:`#/${s.id}/${k.ch[0]}`},"看上課"):el("a",{class:"btn",href:`#/guide/${s.id}/${k.l}`},`看圖解第 ${k.l} 課`)));
  const cards=(s,l)=>l.length?el("div",{},l.map(k=>card(s,k))):null;
  /* 上課：data/<科目>/<章>.teach.txt。::flow 流程、::vs 對照、::fig 課.圖、::main 這章的圖解、::pic 真實圖編號、::ask 想一想 */
  const photos=l=>el("div",{class:"photos"+(l.some(q=>q.by)?" slides":"")},l.map(q=>el("figure",{},PIC(q,q.name),el("figcaption",{},el("b",{},q.name),bold(q.how),q.by?credit(q.by,q.lic,q.page):null))));
  /* ::real 網址|寬x高@作者@授權|標題|說明：Wikimedia Commons 的真實照片。標題前有 * 的是大體標本，先收起來 */
  const LIC={"CC BY-SA 4.0":"by-sa/4.0","CC BY-SA 3.0":"by-sa/3.0","CC BY-SA 2.5":"by-sa/2.5","CC BY-SA 2.0":"by-sa/2.0","CC BY 3.0":"by/3.0","CC BY 2.0":"by/2.0","CC BY 4.0":"by/4.0","CC BY 2.5":"by/2.5","CC BY-SA 2.1":"by-sa/2.1/jp"},out=(h,t)=>el("a",{href:h,target:"_blank",rel:"noopener"},t);
  const credit=(by,lic,page)=>el("small",{},"圖：",by,"，",LIC[lic]?out("https://creativecommons.org/licenses/"+LIC[lic]+"/",lic):lic,"，",out(page,"Wikimedia Commons"));
  const cadOpen=()=>{try{return localStorage.getItem("67cad")==="1"}catch(e){return false}};
  function real(x){
    const [u,wc,h0,...r]=x.split("|"),[wh,by,lic]=wc.split("@"),[w,z]=wh.split("x"),cad=h0[0]==="*",h=cad?h0.slice(1):h0,seg=u.split("/"),page="https://commons.wikimedia.org/wiki/File:"+seg[seg.length-(u.includes("/thumb/")?2:1)];
    const im=el("img",{src:u,width:w,height:z,loading:"lazy",decoding:"async",referrerpolicy:"no-referrer",alt:h+"。"+r.join("|"),onerror(){this.replaceWith(el("p",{class:"mut"},"圖片載入失敗，需要網路。點這裡到原網頁看。"))}});
    const f=el("figure",{class:"ax real"+(w/z<.85?" tall":"")},el("a",{href:page,target:"_blank",rel:"noopener","aria-label":"到原網頁放大看「"+h+"」"},im),el("figcaption",{},cad?null:el("b",{},h),bold(r.join("|")),credit(by,lic,page)));
    if(!cad)return f;
    const sw=el("button",{type:"button",class:"lnk",onclick(){const on=!cadOpen();try{on?localStorage.setItem("67cad","1"):localStorage.removeItem("67cad")}catch(e){}document.querySelectorAll(".cad").forEach(d=>{d.querySelector(".lnk").textContent=on?"改回先收起來":"以後都直接打開";if(on)d.open=true})}},cadOpen()?"改回先收起來":"以後都直接打開");
    return el("details",{class:"unit cad",open:cadOpen()||null},el("summary",{},el("small",{},"大體標本照片"),el("b",{},h)),f,el("p",{},sw));
  }
  /* 這張圖有認圖題：圖下面直接考 */
  const occb=n=>{const l=(Guide.occ||[]).filter(q=>q.occ.f.n===n);return l.length?el("button",{type:"button",class:"occgo",onclick:()=>occRun(l,99,l[0].occ.f.t.replace(/（.+?）$/,"")+"：認圖",[location.hash,"回課文"])},`遮住名稱考自己（${l.length} 題）`):null};
  /* [[章]] 或 [[科目/章]] 變成連結 */
  const lnk=t=>{const d=el("span");t.split(/(\[\[[^\]]+\]\])/).forEach(p=>{const m=/^\[\[(.+)\]\]$/.exec(p);if(!m)return p&&d.append(bold(p));const a=m[1].split("/"),s=a[1]?subject(a[0]):IX.subjects.find(s=>s.id===Guide.sid)||null,S1=s?.chapters.some(c=>c.id===a[a.length-1])?s:IX.subjects.find(s=>s.chapters.some(c=>c.id===a[a.length-1])),c=S1?.chapters.find(c=>c.id===a[a.length-1]);if(c)d.append("「",el("a",{href:`#/${S1.id}/${c.id}`},c.title),"」")});return d};
  function teach(src,g,flow,qs,nat){
    src=Terms.lesson(src,Guide.sid+"/"+(Guide.cid||""));
    const box=el("article",{class:"teach"}),heads=[];let buf=[];const st=Object.fromEntries(secStats(qs||[]).map(x=>[x.k.split("/s").pop(),x]));
    /* 解剖、胚胎、組織、生理、生化的國考題逐題對過課文，說「考過」；其他是用文字比對的，說「可能相關」 */
    const natbar=i=>{const L=nat?.["s"+i];if(!L)return;const run=(l,note)=>async()=>{const it=[];for(const k of l){const q=await find(k);q&&usable(q)&&it.push({q})}goRun(it,{title:"國考："+heads[i-1].dataset.t,back:[location.hash,"回教材"],note})},a=L.filter(natSure),b=L.filter(k=>!natSure(k)),bar=box.lastElementChild;
      if(a.length)bar.append(el("button",{type:"button",class:"lnk",onclick:run(a,"這幾題考的就是這一節。")},`國考考過 ${a.length} 題`));if(b.length)bar.append(el("button",{type:"button",class:"lnk",onclick:run(b,"和這一節可能相關的國考題。")},`國考可能相關 ${b.length} 題`))};
    /* 每一節讀完，接著練這一節的題目 */
    const close=()=>{const x=st[heads.length];if(x?.past>=3)heads[heads.length-1].dataset.p=`考古 ${x.past} 題`;if(!x||heads[heads.length-1].textContent.includes("想深一層")){if(nat?.["s"+heads.length]){box.append(el("div",{class:"secbar"},el("p",{},el("b",{},"國考考過這一節"))));natbar(heads.length)}return}box.append(el("div",{class:"secbar"},el("p",{},el("b",{},"這一節考過什麼"),el("span",{},(x.past?`考古 ${x.past} 題`:`練習 ${x.qs.length} 題`)+"，"+(x.done?`現在會 ${x.good} / ${x.done}`:"你還沒測過"))),el("a",{class:"btn",href:"#/sec/"+x.k},`練 ${Math.min(10,x.qs.length)} 題`)));natbar(heads.length)};
    const cut=(t,c)=>{const i=t.indexOf(c);return i<0?[t.trim(),""]:[t.slice(0,i).trim(),t.slice(i+c.length).trim()]};
    const flush=()=>{const t=buf.join("\n").trim();buf=[];if(t)box.append(md(t.replace(/\*\*(.+?)\*\*/g,"<strong>$1</strong>").replace(/^([^\n>#|-].*)$/gm,"$1\n").replace(/^(\|.*)\n(?=[^\n|])/gm,"$1\n\n").replace(/^(- .*)\n(?=[^\n -])/gm,"$1\n\n")))};
    for(const l of src.split("\n")){
      const m=/^::(\w+) ?(.*)$/.exec(l);
      if(l.startsWith("## ")){flush();if(heads.length)close();const h=el("h2",{"data-t":plain(l.slice(3).replace(/^\d+\. /,""))},l.slice(3));heads.push(h);box.append(h);if(heads.length===1)h.before(el("div",{class:"route"}));continue}
      if(l.startsWith("> ")){box.append(el("p",{class:"lead"},bold(l.slice(2))));continue}
      if(!m){buf.push(l);continue}
      flush();const [,k,x]=m;
      if(k==="flow")box.append(el("ol",{class:"chain"},x.split(" > ").map(p=>{const [a,b]=cut(p,"|");return el("li",{},el("b",{},bold(a)),b?el("span",{},bold(b)):null)})));
      else if(k==="vs")box.append(el("div",{class:"versus"},x.split("||").map(p=>{const [a,b]=cut(p,"|");return el("div",{},el("b",{},bold(a)),el("ul",{},b.split(";").map(i=>el("li",{},bold(i.trim())))))})));
      else if(k==="vary")box.append(Trust.vary(x));
      else if(k==="case")box.append(caseBox(x));
      else if(k==="fig"&&g){const [a,b]=x.split(".");box.append(fig(g.lessons[a-1].f[b-1]))}
      else if(k==="pic"&&qs)box.append(photos(x.split(",").map(n=>qs.find(q=>q.id==="ph"+n.trim())).filter(Boolean)));
      else if(k==="q"&&qs){const l=x.split(",").map(n=>qs.find(q=>q.id===n.trim())).filter(Boolean);if(l.length)box.append(el("div",{class:"pastqs"},el("p",{class:"mut"},l.every(q=>q.source==="本站練習")?"自己練練看":l.some(q=>q.source==="本站練習")?"考古與練習":"考古這樣考"),l.slice(0,l.length>3?2:3).map(pastq),l.length>3?el("button",{type:"button",class:"moreq",onclick(e){e.currentTarget.replaceWith(...l.slice(2).map(pastq))}},`再看 ${l.length-2} 題`):null))}
      else if(k==="main"&&flow)box.append(flowFigure(flow,el));
      else if(k==="img"){const [f,wc,h,...r]=x.split("|"),[wh,cr]=wc.split("@"),[w,z]=wh.split("x");box.append(el("figure",{class:"ax"+(w/z<.85?" tall":w/z>1.7?" wide":"")},el("a",{href:`assets/ax/${f}.webp`,target:"_blank",rel:"noopener","aria-label":"放大看「"+h+"」"},el("img",{src:`assets/ax/${f}.webp`,width:w,height:z,style:w<700?`max-width:${Math.round(w*1.15)}px`:null,loading:"lazy",decoding:"async",alt:h+"。"+r.join("|")})),el("figcaption",{},el("b",{},h),bold(r.join("|")),el("small",{},"圖：OpenStax《"+({b:"Biology 2e",o:"Organic Chemistry",m:"Microbiology"}[f[0]]||"Anatomy and Physiology 2e")+"》"+(cr?"（"+cr+"）":"")+"，",el("a",{href:"https://creativecommons.org/licenses/by-nc-sa/4.0/",target:"_blank",rel:"noopener"},"CC BY-NC-SA 4.0"))),occb(f)))}
      else if(k==="real")box.append(real(x));
      else if(k==="svg"){const [f,wh,h,...r]=x.split("|"),[w,z]=wh.split("x");box.append(el("figure",{class:"ax"+(w/z<.85?" tall":w/z>1.7?" wide":"")},el("a",{href:`assets/pic/${f}.svg`,target:"_blank",rel:"noopener","aria-label":"放大看「"+h+"」"},el("img",{src:`assets/pic/${f}.svg`,width:w,height:z,loading:"lazy",decoding:"async",alt:h+"。"+r.join("|")})),el("figcaption",{},el("b",{},h),bold(r.join("|")),el("small",{},"圖：本站畫的示意圖"))))}
      else if(k==="draw"){const [f,h,...r]=x.split("|"),d=el("div",{class:"drw",role:"img","aria-label":h+"。"+r.join("|")});d.innerHTML=html(Draw.svg(f),1);box.append(el("figure",{class:"ax"},d,el("figcaption",{},el("b",{},h),bold(r.join("|")),el("small",{},"圖：本站繪製"))))}
      else if(k==="story"){const [a,b,c]=x.split("||");box.append(el("section",{class:"story"},el("h3",{},"來龍去脈"),el("p",{class:"ask1"},b),el("p",{},el("b",{},"先會這個"),lnk(a)),el("p",{},el("b",{},"接著去"),lnk(c))))}
      else if(k==="because"){const w=box.querySelector(".story")||box;w.querySelector(".ask1")?.after(el("ol",{class:"because"},x.split(" > ").map(t=>el("li",{},bold(t)))))}
      /* 考古問過的重點：先列 6 條，其餘按了才展開 */
      else if(k==="pts"){const [t,b]=cut(x,"|"),l=b.split(" || ").map(p=>el("li",{},bold(p))),u=el("ul",{},l.length>8?l.slice(0,6):l);box.append(el("section",{class:"pts"},el("h3",{},t?"考古問過："+t:"考古問過的重點"),u,l.length>8?el("button",{type:"button",class:"moreq",onclick(e){u.append(...l.slice(6));e.currentTarget.remove();l[6].tabIndex=-1;l[6].focus({preventScroll:true})}},`再看 ${l.length-6} 條`):null))}
      else if(k==="ask"){const [q,a]=cut(x,"||");box.append(el("details",{class:"unit think"},el("summary",{},el("small",{},"想一想"),el("b",{},q)),el("p",{},bold(a))))}
    }
    flush();close();
    /* ::order 讀的順序：檔案裡的節號不動（學習紀錄和考題都記著它），只換畫面上的先後，前面要用到的先講 */
    const ord=/^::order ([\d,]+)$/m.exec(src)?.[1].split(",").map(Number);heads.forEach((h,i)=>h.dataset.n=i+1);
    if(ord&&ord.length===heads.length&&new Set(ord).size===heads.length){
      const g=heads.map(h=>{const l=[h];for(let e=h.nextSibling;e&&!(e.nodeName==="H2");e=e.nextSibling)l.push(e);return l});
      const o=ord.map(n=>heads[n-1]);ord.forEach((n,i)=>{box.append(...g[n-1]);o[i].textContent=`${i+1}. ${o[i].dataset.t}`});heads.splice(0,heads.length,...o)}
    box.querySelector(".route")?.append(el("b",{},"這章的路線"),el("ol",{},heads.map(h=>el("li",{},el("button",{type:"button",onclick:()=>h.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"auto":"smooth"})},h.textContent.replace(/^\d+\. /,""))))));
    return box;
  }
  /* 一段文字，**粗體** 換成粗體 */
  const inl=(t,tag="span")=>{const e=el(tag,{});e.append(...[].concat(bold(t)));return e};
  return {teach,photos,credit,load,fig,lesson,cards,inl};
})();
