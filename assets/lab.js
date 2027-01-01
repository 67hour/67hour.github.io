"use strict";
/* 比較表總整理、跑台計時練習 */

/* ---------- 臨床案例：先看情境自己想，再看推理。情境都是本站編的，不是真的病人 ---------- */
const caseBox=(x,t)=>{const p=x.split("||").map(y=>y.trim()),src=(p[4]||"").replace(/^來源\|/,"").split(",").map(y=>y.trim()).filter(Boolean),c=el("p",{class:"cites"});
  return el("section",{class:"case"},t||null,el("p",{class:"scn"},Guide.inl(p[0])),el("details",{ontoggle(){if(this.open&&!c.textContent)Trust.load().then(()=>c.replaceChildren("根據　",...Trust.cites(src))).catch(()=>c.textContent="來源讀不到，連上網路再試。")}},el("summary",{},el("b",{},Guide.inl(p[1])),el("small",{},"先自己想，再點開")),el("ol",{},p[2].split(" > ").map(y=>el("li",{},Guide.inl(y)))),el("p",{class:"take"},Guide.inl(p[3])),c))};
const caseList=async s=>{const l=[];for(const c of inPart(s,chapters(s)).filter(c=>c.ready&&c.teach)){const t=(await chapter(s.id,c.id)).teach,m=t.match(/^## (\d+)\. 臨床：(.+)\n+::case (.+)$/m);if(m)l.push({c,n:+m[1],t:m[2],x:m[3]})}return l};
V.cases=async id=>{const s=subject(id),l=await caseList(s);return [el("p",{class:"mut"},el("a",{href:"#/"+id},s.title)),el("h1",{},"臨床案例"),l.length?el("p",{},"每一章一個。先想清楚為什麼，再點開看推理。情境是本站編的教學例子，不是真的病人，也不能拿來診斷。"):el("p",{},"這個範圍還沒有案例。"),parts(s),...l.map(({c,n,t,x})=>caseBox(Terms.fix(x.slice(0,x.indexOf("|| 來源|")),s.id+"/"+c.id)+x.slice(x.indexOf("|| 來源|")),el("div",{class:"cshd"},el("h2",{},t),el("a",{class:"mut",href:`#/${s.id}/${c.id}/s${n}`},c.title))))]};

/* ---------- 比較表：把課文裡的對照和表格收在一起，可以遮住考自己 ---------- */
V.compare=async id=>{
  const list=IX.subjects.filter(s=>chapters(s).some(c=>c.ready&&c.teach)),s=subject(id);
  if(!s||!list.includes(s))return [el("h1",{},"比較表"),el("p",{},"容易搞混的東西放在一起看。選一科，可以遮住右邊考自己，也可以印出來。"),...IX.terms.map(t=>[t,list.filter(x=>x.term===t.id)]).filter(x=>x[1].length).flatMap(([t,l])=>[el("h2",{},t.title),el("div",{class:"tabs"},l.map(x=>el("a",{class:"btn",href:"#/compare/"+x.id},x.title)))])];
  const G=[];for(const c of inPart(s,chapters(s)).filter(c=>c.ready&&c.teach)){
    const d=await chapter(s.id,c.id),L=d.teach.split("\n");let h="",n=0;const T=[];
    for(let i=0;i<L.length;i++){const l=L[i];if(l.startsWith("## ")){h=l.slice(3).replace(/^\d+\. /,"");n++}
      else if(l.startsWith("::vs ")){const p=l.slice(5).split("||").map(x=>{const j=x.indexOf("|");return[x.slice(0,j).trim(),x.slice(j+1).split(";").map(y=>y.trim()).filter(Boolean)]});T.push({h,n,q:d.qs.some(q=>q.r?.[0]===`${s.id}/${c.id}/s${n}`),head:p.map(x=>x[0]),rows:Array.from({length:Math.max(...p.map(x=>x[1].length))},(_,r)=>p.map(x=>x[1][r]||"")),two:1})}
      else if(l[0]==="|"){const b=[];while(L[i]?.[0]==="|")b.push(L[i++].split("|").slice(1,-1).map(x=>x.trim()));i--;const r=b.filter(x=>!x.every(y=>/^:?-+:?$/.test(y)));if(r.length>1)T.push({h,n,q:d.qs.some(q=>q.r?.[0]===`${s.id}/${c.id}/s${n}`),head:r[0],rows:r.slice(1)})}}
    if(T.length)G.push([c,T]);
  }
  const all=G.reduce((n,x)=>n+x[1].length,0),box=el("div",{class:"cmps"}),kw=el("input",{type:"search",id:"ck",placeholder:"例如：毒素、HLA、Km",oninput:draw});let hide=false;
  const cell=(t,a,k)=>{const d=el(a,k);d.append(Guide.inl(Terms.fix(t,s.id+"/")));return d};
  function draw(){
    const w=kw.value.trim().toLowerCase(),hit=x=>!w||(x.h+x.head.join()+x.rows.flat().join()).toLowerCase().includes(w),g=G.map(([c,T])=>[c,T.filter(hit)]).filter(x=>x[1].length),n=g.reduce((a,x)=>a+x[1].length,0);
    box.classList.toggle("hide",hide);
    box.replaceChildren(el("p",{class:"mut","aria-live":"polite"},n?w?`找到 ${n} 張`:`共 ${n} 張`:"沒有這個詞，換個寫法試試。"),...g.map(([c,T])=>el("details",{class:"unit",open:w||g.length===1||null},el("summary",{},el("b",{},c.title),el("small",{},T.length+" 張")),T.map(x=>el("section",{class:"cmp"},el("h3",{},el("a",{href:`#/${s.id}/${c.id}/s${x.n}`},x.h),x.q?el("a",{class:"lnk noprint",href:`#/sec/${s.id}/${c.id}/s${x.n}`},"練這一節"):null),el("div",{class:"tw",tabindex:"0",role:"region","aria-label":x.h+"，可左右捲動"},el("table",{class:x.two?"two":null},el("thead",{},el("tr",{},x.head.map(t=>cell(t||"　","th",{scope:"col"})))),el("tbody",{},x.rows.map(r=>el("tr",{},r.map((t,i)=>{const h=x.two||i;return cell(t,h?"td":"th",h?{class:t?"hc":null}:{scope:"row"})})))))))))));
  }
  box.addEventListener("click",e=>{const c=hide&&e.target.closest(".hc");if(c&&!e.target.closest("a"))c.classList.toggle("on")});
  box.addEventListener("keydown",e=>{if(hide&&(e.key===" "||e.key==="Enter")&&e.target.classList.contains("hc")){e.preventDefault();e.target.classList.toggle("on")}});
  const sw=el("button",{type:"button","aria-pressed":"false",onclick(){hide=!hide;this.setAttribute("aria-pressed",String(hide));this.textContent=hide?"全部顯示":"遮住考自己";box.classList.toggle("hide",hide);box.querySelectorAll(".hc").forEach(c=>{c.classList.remove("on");hide?(c.tabIndex=0,c.setAttribute("role","button")):(c.removeAttribute("tabindex"),c.removeAttribute("role"))});if(hide)box.querySelectorAll("details").forEach((d,i)=>{if(!i)d.open=true})}},"遮住考自己");
  draw();return [el("p",{class:"mut"},el("a",{href:"#/"+s.id},s.title)),el("h1",{},"比較表"),all?scope(s):null,all?el("div",{class:"filter"},el("div",{class:"fld"},el("label",{for:"ck"},"找一個詞"),kw),el("div",{class:"tabs"},sw,el("button",{type:"button",onclick(){box.querySelectorAll("details").forEach(d=>d.open=true);print()}},"印出來"))):el("p",{},"這個範圍還沒有比較表。"),box];
};

/* ---------- 歷屆考卷：照原本的出處一份一份做。只列真的收錄到的題目，缺題就寫缺 ---------- */
V.papers=async id=>{
  const s=subject(id);if(!s){const l=IX.subjects.filter(s=>chapters(s).some(c=>c.ready&&!c.nat&&c.notes!==false));return [el("h1",{},"歷屆考卷"),el("p",{},"選一科。國考真卷在",el("a",{href:"#/exam"},"模擬考"),"。"),el("div",{class:"tabs"},l.map(x=>el("a",{class:"btn",href:"#/papers/"+x.id},x.title)))]}
  const P={};for(const c of chapters(s).filter(c=>c.ready&&!c.nat))for(const q of (await chapter(s.id,c.id)).qs)if(isPast(q)&&!isNat(q)&&!q.photo)(P[q.source]||=[]).push(q);
  const L=Object.entries(P).map(([t,l])=>[t,l.sort((a,b)=>(+a.num||1e4)-(+b.num||1e4)||String(a.num||"").localeCompare(String(b.num||""),"zh",{numeric:true}))]).sort((a,b)=>b[0].localeCompare(a[0],"zh-Hant",{numeric:true})),bk=["#/papers/"+s.id,"回考卷清單"];
  return [el("p",{class:"mut"},el("a",{href:"#/"+s.id},s.title)),el("h1",{},"歷屆考卷"),L.length?el("p",{},`共 ${L.length} 份、${L.reduce((n,x)=>n+x[1].length,0)} 題。都是同學整理或回憶的題目，不一定完整，也可能和原卷有出入。同一題出現在很多年時，只放在其中一份。`):el("p",{},"這一科還沒有歷屆考題。"),
    el("ul",{class:"wrongs"},L.map(([t,l])=>{const d=l.filter(q=>S.q[q.key]),one=l.filter(q=>!isMulti(q)&&!q.accept);return el("li",{},el("div",{},el("b",{},t),el("small",{},`${l.length} 題`+(d.length?`，做過 ${d.length}，現在會 ${d.filter(q=>S.q[q.key].l).length}`:"，還沒做過"))),el("span",{},el("button",{type:"button",class:"btn",onclick:()=>goRun(l.map(q=>({q})),{title:t,back:bk})},"逐題做"),one.length>4?el("button",{type:"button",class:"lnk",onclick:()=>startExam({title:s.title+"："+t,keys:one.map(q=>q.key),pts:one.map(()=>100/one.length),min:Math.max(3,Math.round(one.length*.8))})},"計時考"):null))}))];
};

/* ---------- 跑台：一站一張圖，時間到自動換下一站，全部寫完才對答案 ---------- */
const Station=(()=>{
  const can=async s=>{const l=[];for(const c of inPart(s,chapters(s)).filter(c=>c.ready&&!c.nat)){const d=await chapter(s.id,c.id);l.push(...(d.occ||[]),...d.qs.filter(q=>q.image&&!q.accept&&!isMulti(q)))}return l};
  const nz=t=>t.toLowerCase().replace(/（.*?）|\(.*?\)/g,"").replace(/[\s.,·・\-'’]/g,"");
  const names=x=>{const a=x.options[x.ans[0]]||"",z=x.ozh?.[x.ans[0]]||"";return [a,z,...(a.match(/[（(]([^）)]+)[)）]/)||[]).slice(1),...a.split(/[／/]/)].map(nz).filter(Boolean)};
  const same=(x,t)=>{const v=nz(t);return !!v&&names(x).some(n=>n===v||n===v+"s"||n+"s"===v)};
  async function setup(){
    const f=S.stf={sid:"",n:"10",sec:"60",how:"pick",...S.stf},subs=[];
    for(const s of IX.subjects.filter(s=>chapters(s).some(c=>c.ready&&!c.nat))){if(OCC.has(s.id)||s.id==="parasitology")subs.push(s)}
    if(!subs.some(s=>s.id===f.sid))f.sid=(subs.find(s=>s.term===(S.term||IX.now))||subs[0])?.id||"";
    const box=el("div",{class:"start filter"});
    const draw=async()=>{save();const s=subject(f.sid);if(!s){box.replaceChildren(el("p",{},"還沒有可以跑台的圖。"));return}
      const P=await can(s),n=Math.min(+f.n,P.length),set=k=>v=>{f[k]=v;draw()},done=P.filter(q=>S.q[q.key]).length;
      box.replaceChildren(el("div",{class:"fld"},el("label",{for:"sts"},"科目"),el("select",{id:"sts",onchange(){f.sid=this.value;draw()}},subs.map(x=>el("option",{value:x.id,selected:x.id===f.sid},x.title)))),scope(s)?el("div",{class:"fld"},el("span",{},"範圍"),el("p",{class:"mut"},partOf(s)==="all"?"整科":partOf(s))):"",
        seg("幾站",{5:"5",10:"10",20:"20",30:"30",50:"50"},f.n,set("n")),seg("每站幾秒",{10:"10",15:"15",20:"20",30:"30",45:"45",60:"60",90:"90"},f.sec,set("sec")),seg("怎麼作答",{pick:"選名稱",write:"自己寫名稱"},f.how,set("how")),
        el("div",{class:"tabs"},P.length?el("button",{type:"button",class:"pri go",onclick(){const w=q=>!S.q[q.key]?0:S.q[q.key].l?2:1,l=shuffle(P).sort((a,b)=>w(a)-w(b)).slice(0,n);S.stn={sid:f.sid,how:f.how,sec:+f.sec,keys:shuffle(l).map(q=>q.key),ans:[],i:0,at:Date.now()};save();route()}},`開始，${n} 站約 ${Math.ceil(n*f.sec/60)} 分`):el("p",{},"這個範圍沒有圖。"),el("span",{class:"mut",style:"align-self:center"},P.length?`有 ${P.length} 張可以考，做過 ${done}`:"")))};
    await draw();
    return [el("h1",{},"跑台"),el("p",{},"照跑台的規則：一站一張圖，時間到就換，不能回頭。全部寫完才對答案。"),box,el("p",{class:"mut"},"圖都來自網站已經有的教科書圖、真實切片和蟲卵照片，不是學校跑台的原圖。")];
  }
  async function run(){
    const R=S.stn,Q=[];for(const k of R.keys){const q=await find(k).catch(()=>null);Q.push(q)}
    const box=el("section",{class:"stn"});let tm=0,over=false;
    const put=v=>{if(over||S.stn!==R)return;R.ans[R.i]=v;R.i++;R.at=Date.now();save();R.i>=Q.length?end():show()};
    function show(){
      clearTimeout(tm);const x=Q[R.i];if(!x){put(null);return}
      /* 中途離開再回來：這一站的時間照常算，過了就換 */
      const until=R.at+R.sec*1e3,clock=el("b",{class:"timer",role:"timer"}),bar=el("i",{}),inp=el("input",{type:"text",id:"stw",autocomplete:"off",spellcheck:"false",autocapitalize:"off"}),last=R.i===Q.length-1;
      const act=R.how==="write"?el("form",{onsubmit(e){e.preventDefault();put(inp.value.trim()||null)}},el("label",{for:"stw"},"寫出名稱，中文或英文都可以"),inp,el("button",{class:"pri"},last?"交卷":"下一站")):el("div",{},x.options.map((o,i)=>el("button",{type:"button",class:"ans",onclick:()=>put(i)},el("span",{class:"ltr"},"ABCDEFGH"[i]),el("span",{},opt(x,i)))),el("p",{},el("button",{type:"button",class:"lnk",onclick:()=>put(null)},"不會，下一站")));
      box.replaceChildren(el("div",{class:"exhead"},el("h1",{},`第 ${R.i+1} 站`,el("small",{},` / ${Q.length}`)),clock),el("div",{class:"track","aria-hidden":"true"},bar),el("div",{class:"qcard"},el("p",{class:"stem"},stem(x)),PIC(x),act));
      const tick=()=>{if(!box.isConnected&&box.dataset.on){return}box.dataset.on=1;const l=until-Date.now();if(l<=0){put(R.how==="write"&&inp.value.trim()||null);return}clock.textContent=Math.ceil(l/1e3)+" 秒";clock.classList.toggle("low",l<11e3);bar.style.width=l/R.sec/10+"%";tm=setTimeout(tick,250)};setTimeout(tick);
      if(R.how==="write")inp.focus({preventScroll:true});setTimeout(()=>scrollTo(0,0));
    }
    function end(){
      over=true;clearTimeout(tm);quit.remove();const ok=Q.map((x,i)=>x?R.how==="write"?same(x,R.ans[i]||""):R.ans[i]===x.ans[0]:null),cnt=el("p",{class:"big"}),paint=()=>cnt.textContent=`${ok.filter(Boolean).length} / ${Q.filter(Boolean).length} 站答對`;paint();
      let kept=false;const keep=()=>{if(kept)return;kept=true;Q.forEach((x,i)=>{if(!x)return;if(R.ans[i]!=null)return grade(x.key,!!ok[i]);/* 沒作答：算錯題，但不算有把握，也不進全站答對率 */Crowd.quiet(()=>grade(x.key,false));delete S.conf[x.key]});S.stn=null;save()};
      if(R.how!=="write")keep();
      box.replaceChildren(el("h1",{},"對答案"),cnt,R.how==="write"?el("p",{},"拼字有小差別會判成錯。你覺得對的，自己改成對，再按存起來。"):"",
        el("ol",{class:"strev"},Q.map((x,i)=>{if(!x)return el("li",{},"這題讀不到。");const li=el("li",{class:ok[i]?"ok":"no"}),your=R.ans[i]==null?"沒有作答":R.how==="write"?R.ans[i]:x.options[R.ans[i]],b=R.how==="write"?el("button",{type:"button",class:"lnk",onclick(){if(kept)return;ok[i]=!ok[i];li.className=ok[i]?"ok":"no";m.textContent=ok[i]?"對":"錯";this.textContent=ok[i]?"改成錯":"改成對";paint()}},ok[i]?"改成錯":"改成對"):null,m=el("b",{class:"mk"},ok[i]?"對":"錯");
          li.append(el("details",{},el("summary",{},m,el("span",{},el("b",{},x.options[x.ans[0]]),x.ozh?`（${x.ozh[x.ans[0]]}）`:"",ok[i]&&R.how!=="write"?"":el("small",{},"你寫的："+your))),PIC(x),x.explain?Guide.inl(Terms.fix(x.explain,x.key),"p"):""),b||"");return li})),
        el("div",{class:"tabs"},R.how==="write"?el("button",{type:"button",class:"pri",onclick(){keep();this.disabled=true;this.textContent="存好了"}},"存起來"):null,el("button",{type:"button",class:R.how==="write"?null:"pri",onclick(){if(R.how==="write")keep();S.stn=null;save();route()}},"再跑一次"),el("a",{class:"btn",href:"#/"+R.sid},"回科目")));
      scrollTo(0,0);
    }
    const quit=el("p",{class:"mut stq"},el("button",{type:"button",class:"lnk",onclick(){if(this.dataset.a){over=true;clearTimeout(tm);S.stn=null;save();route()}else{this.dataset.a=1;this.textContent="再按一次放棄，這次不會留紀錄"}}},"放棄這次跑台"));
    R.i>=Q.length?end():show();
    return [box,R.i>=Q.length?null:quit];
  }
  return{page:()=>S.stn?run():setup(),same};
})();
V.station=()=>Station.page();

/* 第一次用：四步都看真的紀錄打勾，做完或收起來就不再出現 */
const tourSteps=next=>{
  const n=Object.keys(S.q).length,read=Object.values(S.step).some(x=>x.teach||x.read);
  return [["讀完一章的「上課」","從頭講一遍，不用先預習",read,next?"#/"+next.k:"#/learn"],
    ["做 5 題",n&&n<5?`做了 ${n} 題`:"做完一題就看解析，錯了沒關係",n>=5,next?.d.qs.length?`#/${next.k}/quiz`:"#/practice"],
    ["看一眼錯題本","答錯的會自己收進來",!!S.tourw,"#/wrong"],
    ["登入","想換手機或電腦接著讀才需要",!!Cloud.user,"#/account"]];
};
const tourOn=()=>S.tour===1&&S.mode==="calm"&&!tourSteps().every(x=>x[2]);
function tourBox(next){
  if(!tourOn())return null;const l=tourSteps(next),i=l.findIndex(x=>!x[2]);
  return el("section",{class:"tour","aria-label":"第一次用"},el("div",{class:"tourhd"},el("h2",{},"第一次用"),el("a",{href:"#/start"},"完整說明"),el("button",{type:"button",class:"lnk",onclick(){S.tour=2;save();route()}},"收起來")),
    el("ol",{},l.map(([a,b,ok,h],j)=>el("li",{class:ok?"ok":j===i?"now":null},el("a",{href:h},el("i",{"aria-hidden":"true"},ok?"✓":""+(j+1)),el("b",{},a,ok?el("span",{class:"sr"},"（完成）"):null),el("span",{},b))))));
}
V.start=async()=>{
  const go=(m,h)=>()=>{mode(m);location.hash==="#"+h?route():location.hash="#"+h},step=(ic,t,d,h,go)=>el("li",{},ICON(ic),el("div",{},el("h3",{},t),el("p",{},d),h?el("a",{href:h},go):null)),qa=(q,...a)=>el("details",{class:"unit"},el("summary",{},el("b",{},q)),el("div",{class:"qa"},...a.map(x=>typeof x==="string"?el("p",{},x):x)));
  return [el("h1",{},"怎麼用"),el("p",{class:"lead"},"平時一章一章讀，快考了切到衝刺。看完這頁大約一分鐘。"),
    el("section",{class:"how"},el("h2",{},"平時"),el("ol",{},
      step("","打開首頁，按「開始讀」","它會告訴你接下來讀哪一章。想自己挑，去「學習」。","#/learn","看所有科目"),
      step("learn","一章分成讀、背、練","「讀」從頭講一遍，「背」是必背卡和考點，「練」是考古題。每一節最後都能直接練那一節。"),
      step("review","答錯的會自己收好","收在錯題本裡，之後會在「複習」再出現。今天不做也沒關係。","#/wrong","看錯題本"),
      step("exam","想知道準備好了沒，去模擬考","選科目和題數就能開始，時間到會自動交卷，考完一起看解析。","#/exam","去模擬考"))),
    el("section",{class:"how sp"},el("h2",{},"快考了"),el("p",{},"按上面的「衝刺」。先選你剩多少時間，它會排好摸底、補強、回測，只練考古常出的。沒讀完也可以用。"),el("button",{type:"button",onclick:go("sprint","/")},"切到衝刺")),
    el("section",{},el("h2",{},"常見的問題"),
      qa("一定要登入嗎？","不用。不登入時，紀錄只存在這台裝置的瀏覽器，清掉瀏覽器資料就會不見。","登入後，手機和電腦會接著同一份進度。",el("p",{},el("a",{href:"#/account"},"登入或看同步狀態"))),
      qa("內容可以相信嗎？","課文和解析是 AI 依共筆、考古題和公開授權的課本整理的，目前還沒有老師查核。和上課講的不一樣時，以老師為準。",el("p",{},el("a",{href:"#/trust"},"看查核進度和改過的地方"))),
      qa("發現寫錯了怎麼辦？","登入後，在題目解析下面按「回報這題」，寫一句哪裡怪就好。","沒登入時會帶你到 GitHub 留言，那裡要有 GitHub 帳號。"),
      qa("英文看不懂，或想練全英文？","做題時可以換成中英對照、全英文，或中文為主加英文名詞。課文裡的專有名詞第一次出現時，都會寫成英文（中文）。"),
      qa("國考題在哪裡？","平常不會混進來。在科目頁打開「加入國考題」就會一起出，想單獨做可以去模擬考的一階國考。"),
      qa("怎麼放到手機桌面？","iPhone：用 Safari 打開，按「分享」，選「加入主畫面」。","Android：用 Chrome 打開，按右上角的選單，選「加到主畫面」。"),
      qa("自己的講義、共筆可以放進來嗎？","可以。在「學習」按「我的講義」選 PDF，網站會找出每一頁在講哪一章，再把選擇題抓出來讓你練。","檔案只存在這台裝置，不會上傳。",el("p",{},el("a",{href:"#/mine"},"我的講義"))),
      qa("讀到一半關掉，下次從哪裡開始？","首頁的「接著讀」會帶你回到上次停的那一節，換手機也一樣。一節要真的停下來讀過才算讀完，很快滑過去不算。","設了考試日期，首頁會多一行：範圍還有幾章沒讀、每天大約要讀幾分鐘。"),
      qa("可以畫重點、寫筆記嗎？","可以。在課文選起一段字，按「畫重點」或「寫筆記」。點畫過的地方可以改或拿掉。做完題目，在詳解下面也能寫。","全部放在「學習」的「我的筆記」，可以搜尋、複製、列印。登入後會同步，其他使用者看不到。",el("p",{},el("a",{href:"#/notes"},"我的筆記"))),
      qa("「自己說一遍」是什麼？","先不看課文，把一節的內容用自己的話說出來，再對照課文的重點，看漏了哪幾點。可以打關鍵字，手機也能按鍵盤上的麥克風用講的。","網站會照你打的字先勾，只是幫忙，不一定準，點一下就能改。這裡不算分數，也不影響答對率。",el("p",{},el("a",{href:"#/say"},"自己說一遍"))),
      qa("一個病要怎麼跨科複習？","「學習」裡的「知識地圖」把一個病用到的各科章節串成一條線：本來怎麼運作、哪裡壞掉、病人會怎樣、怎麼確定、怎麼治療。",el("p",{},el("a",{href:"#/maps"},"知識地圖"))),
      qa("找不到某個名詞？","按上面的放大鏡，中文、英文、縮寫都能搜。電腦可以按 Ctrl K。"),
    ),
    el("p",{class:"cta"},el("a",{class:"btn pri",href:"#/"},Object.keys(S.step).length?"回首頁":"開始用"))];
};
