"use strict";
/* ---------- 排程：只有計算，不碰畫面和資料庫，可以單獨測試 ---------- */
const Plan={
  DAY:864e5,
  mid(t){const d=new Date(t);d.setHours(0,0,0,0);return d.getTime()},
  /* 還有幾天考：0 今天、1 明天、null 沒設日期或已經考完 */
  days(at,now=Date.now()){return at>now?Math.round((this.mid(at)-this.mid(now))/this.DAY):null},
  phase(d){return d==null?"free":d<1?"last":d<2?"look":d<4?"mix":d<7?"fix":"probe"},
  PH:{free:"先摸底",probe:"摸底",fix:"補強",mix:"混合練習",look:"回看錯題",last:"最後回看"},
  STEP:{probe:"摸底",back:"隔天回測",learn:"補強",retest:"換題回測",mix:"混合練習",mock:"限時模擬"},
  /* 一題幾分鐘：用最近的作答間隔取中位數，不到 20 筆就用每題 48 秒估 */
  pace(log){
    const g=[];for(let i=1;i<log.length;i++){const d=(log[i][1]-log[i-1][1])/1e3;if(d>=6&&d<=240)g.push(d)}
    if(g.length<20)return{m:.8,own:false};const l=g.slice(-120).sort((a,b)=>a-b);return{m:Math.max(.4,Math.min(2,l[l.length>>1]/60)),own:true};
  },
  LEARN:1.2,
  /* T 分鐘切成幾步。o.back：有東西可以隔天回測；o.read：完全沒讀過，先看重點 */
  split(T,ph,p,o={}){
    const first=o.back?"back":"probe";let l;
    if(o.read)l=T<25?[["learn",.55],["retest",.45]]:[["learn",.45],["retest",.33],["mix",.22]];
    else if(ph==="last")l=[[first,.5],["learn",.5]];
    else if(T<25)l=[[first,.3],["learn",.4],["retest",.3]];
    else if(ph==="look")l=[[first,.4],["learn",.3],["retest",.15],["mix",.15]];
    else if(ph==="mix")l=T>=50?[[first,.15],["learn",.25],["retest",.15],["mock",.45]]:[[first,.2],["learn",.3],["retest",.2],["mix",.3]];
    else l=[[first,.14],["learn",.4],["retest",.26],["mix",.2]];
    let a=0,b=0;return l.map(([t,s])=>{a+=T*s;const min=Math.round(a)-b;b+=min;return{t,min,n:this.count(t,min,p)}}).filter(x=>x.min>0);
  },
  count(t,min,p){return Math.max(1,Math.floor((min+1e-6)/(t==="learn"?this.LEARN+p:p)))},
  /* 一節有多值得先補。u：past 考古題數、pts 配分、done 做過、good 最近答對、bad 最近答錯、guess 猜對、lv 1 這次答對 2 達標、at 上次練的時間 */
  score(u,now=Date.now()){
    const imp=Math.log2(1+u.past)+(u.pts||0)/6+.3,need=u.done?Math.max(.06,Math.min(1,(u.bad+u.guess+.6)/(u.done+1.2))):.72,h=u.at?(now-u.at)/36e5:1e9;
    return imp*need*(u.lv===2&&h<72?.25:u.lv===1&&h>10?1.35:h<3?.6:1);
  },
  rank(l,now){return l.map(u=>[u,this.score(u,now)]).sort((a,b)=>b[1]-a[1]).map(x=>x[0])},
  /* 理由只用算得出來的數字 */
  why(u){
    const a=[u.past?`考古 ${u.past} 題`+(u.papers>1?`，來自 ${u.papers} 份題目`:""):"沒有收錄考古",u.pts?`這章配分 ${u.pts} 分`:null];
    a.push(!u.done?"你還沒測過":u.bad?`你最近答錯 ${u.bad} 題`:u.guess?`有 ${u.guess} 題是猜對的`:`你答對 ${u.good} / ${u.done}`);return a.filter(Boolean).join("，");
  },
  /* 從今天排到考前：left 還沒碰的節數，daily 每天可以讀幾分鐘（沒填就只給階段，不承諾讀完多少） */
  week(d,left,daily,p){
    if(d==null)return null;const n=Math.min(Math.max(d,1),7),out=[],per=daily?Math.max(1,Math.floor(daily*.4/(this.LEARN+p))):null,D=[];
    for(let i=n;i>=1;i--){const ph=d<1?"last":this.phase(i);D.push({d:i,ph})}
    const teach=D.filter(x=>x.ph==="probe"||x.ph==="fix"),slot=teach.length?teach:D.slice(0,1),extra=d>7?d-7:0;let r=left;
    if(per)slot.forEach((x,i)=>{const cap=per*(i===0&&extra?1+extra:1);x.n=Math.min(per,Math.ceil(r/(slot.length-i+(i===0?extra:0))));r-=Math.min(r,i===0&&extra?Math.min(cap,x.n*(1+extra)):x.n)});
    return{days:D,over:per?Math.max(0,r):null,per};
  }
};
if(typeof module!=="undefined")module.exports=Plan;

if(typeof window!=="undefined")window.Sprint=(()=>{
  const pad=n=>String(n).padStart(2,"0"),hm=t=>{const d=new Date(t);return pad(d.getHours())+":"+pad(d.getMinutes())},WD="日一二三四五六";
  const when=(t,now=Date.now())=>{const d=Plan.days(t,now);if(d==null)return "";return d<1?"今天 "+hm(t):d===1?"明天 "+hm(t):"D−"+pad(d)};
  const date=t=>{const d=new Date(t);return `${d.getMonth()+1}/${d.getDate()}（${WD[d.getDay()]}）${hm(t)}`};

  /* ---------- 考試 ----------
     S.exams：[{id,title,at,scope:[{sid,ch}],nat,src,daily,up}]。ch 是章節 id 陣列，null 是整科。會同步；刪除用 gone 標記 */
  const all=()=>(S.exams||[]).filter(x=>!x.gone&&x.scope.every(y=>subject(y.sid)));
  const coming=()=>all().filter(x=>x.at>Date.now()).sort((a,b)=>a.at-b.at);
  const put=x=>{x.up=Date.now();S.exams=[...(S.exams||[]).filter(y=>y.id!==x.id),x];mirror();save()};
  /* 舊版每科一個日期（S.exam）：平時首頁和複習排程還在用，兩邊保持一致 */
  function mirror(){const m={};for(const x of coming().reverse())for(const y of x.scope)m[y.sid]=x.at;for(const x of S.exams||[])for(const y of x.scope)if(!m[y.sid]&&S.exam[y.sid]){delete S.exam[y.sid];last1("exam",y.sid,0)}for(const k in m)if(S.exam[k]!==m[k])last1("exam",k,1);Object.assign(S.exam,m);S.exmig={...S.exmig,...m}}
  function adopt(){let ch=0;S.exams||=[];S.exmig||={};for(const [sid,at] of Object.entries(S.exam)){const s=subject(sid);if(!s||!(at>Date.now())||S.exmig[sid]===at)continue;const old=S.exams.find(x=>!x.gone&&x.scope.length===1&&x.scope[0].sid===sid);S.exmig[sid]=at;ch=1;if(old){old.at=at;old.up=Date.now()}else S.exams.push({id:"m-"+sid,title:s.title,at,scope:[{sid,ch:partCh(s)}],nat:false,src:"all",daily:null,up:Date.now()})}if(ch)save()}
  const partCh=s=>partOf(s)==="all"?null:inPart(s,chapters(s)).filter(c=>c.ready&&!c.nat).map(c=>c.id);
  const free=sid=>{const s=subject(sid);return{id:"free-"+sid,title:s.title,at:null,free:1,scope:[{sid,ch:partCh(s)}],nat:!!S.natq,src:"all"}};
  function focus(){
    adopt();const l=coming(),f=S.focus;
    if(f?.startsWith("x:")){const x=l.find(y=>y.id===f.slice(2));if(x)return x}
    if(f?.startsWith("s:")&&subject(f.slice(2))&&chapters(subject(f.slice(2))).some(c=>c.ready))return free(f.slice(2));
    if(l[0])return l[0];const T=S.term||IX.now,ok=s=>s&&!ended(s.term)&&chapters(s).some(c=>c.ready),a=[subject(S.sp?.sid),subject(S.me?.sid),subject(planned().filter(p=>p.at>Date.now()).sort((x,y)=>x.at-y.at)[0]?.sid),...IX.subjects.filter(s=>s.term===T),...IX.subjects].find(ok)||IX.subjects.find(s=>chapters(s).some(c=>c.ready));return a?free(a.id):null;
  }
  const scopeText=x=>x.scope.map(y=>subject(y.sid).title+(y.ch?` ${y.ch.length} 章`:"整科")).join("、")+(x.nat?"，含國考題":"")+(x.src==="past"?"，只用考古":"");

  /* ---------- 題庫 → 節 ---------- 國考題沒有對到節，用主題當單位 */
  async function units(x){
    const m={};if(!x)return [];for(const y of x.scope){const s=subject(y.sid);for(const c of chapters(s)){if(!c.ready||y.ch&&!y.ch.includes(c.id)&&!c.nat||c.nat&&!(x.nat||s.id==="nat-1"))continue;
      for(const q of (await chapter(s.id,c.id)).qs){if(q.accept||x.src==="past"&&!isPast(q))continue;const sk=secKey(q),k=sk||`${s.id}/${c.id}/t:${q.tags?.[0]||c.title}`;
        const u=m[k]||=({k,t:sk?q.r[1]:q.tags?.[0]||c.title,c:c.title,sid:s.id,sec:sk,pts:c.points||0,qs:[],src:new Set(),past:0,done:0,good:0,bad:0,guess:0});
        u.qs.push(q);if(isPast(q)){u.past++;u.src.add(q.source)}if(!u.sec&&q.r&&/\/s\d+$/.test(q.r[0]))u.sec=q.r[0];const h=S.q[q.key];if(h){u.done++;u.good+=h.l;u.bad+=h.l?0:1;if(h.l&&S.guess?.[q.key])u.guess++}}}}
    const H=Pass.hist(S.log);return Object.values(m).map(u=>{const j=Pass.of(u.qs,H,u.k);return{...u,papers:u.src.size,st:j.st,at:j.last,lv:j.st==="in"?2:u.good?1:0}});
  }
  /* 有沒有東西可以隔天回測：上次在別天練過、還沒達標，或最近答錯、猜對的 */
  const stale=u=>(u.lv===1&&u.at<Plan.mid(Date.now()))||u.bad>0||u.guess>0;

  /* ---------- 回合 ---------- S.rounds[考試 id]，每場各自一份，只存這台裝置 */
  const live=id=>{const R=S.rounds?.[id];return R&&!R.done?R:null};
  const keep=R=>{(S.rounds||={})[R.ex]=R;save()};
  function reserve(x,T){if(x.free||T<30)return null;const l=coming(),i=l.findIndex(y=>y.id===x.id),n=l[i+1];return n&&n.at-x.at<=2*Plan.DAY+36e5&&Plan.days(x.at)<=2?n:null}
  function plan(x,U,T,read){const p=Plan.pace(S.log),nx=reserve(x,T),t=nx?T-10:T,ph=Plan.phase(Plan.days(x.at)),back=U.some(stale);return{p,nx,T:t,ph,steps:Plan.split(t,ph,p.m,{back,read})}}
  /* 起跑：角色衝出畫面再換頁，0.36 秒；減少動態時直接換 */
  const dash=async go=>{const h=document.querySelector(".sphero");if(h&&!matchMedia("(prefers-reduced-motion:reduce)").matches){h.classList.add("run");await new Promise(r=>setTimeout(r,360))}go()};
  async function begin(x,T,read,only){
    if(QL[x.ql])setQL(x.ql);const U=await units(x),P=plan(x,U,T,read);
    keep({id:Date.now().toString(36),ex:x.id,exam:x,T:P.T,ext:0,used:0,ph:P.ph,steps:P.steps,nx:P.nx?.id||null,only:only||null,i:-1,q:[],cur:null,seen:[],learned:[],units:{},log:[],t:Date.now()});
    if(location.hash==="#/go")route();else dash(()=>location.hash="#/go");
  }
  const left=R=>R.T+R.ext-R.used/60;
  /* 進到下一步才挑題：依前一步的結果和剩下的時間決定題數，來不及的留到下次 */
  function fill(R,U){
    const p=Plan.pace(S.log).m,by=Object.fromEntries(U.map(u=>[u.k,u])),order=Plan.rank(R.only?U.filter(u=>R.only.includes(u.k)):U),r0=R.units,weak=Object.keys(r0).filter(k=>r0[k].w||r0[k].g).sort((a,b)=>r0[b].w-r0[a].w);
    for(R.i++;R.i<R.steps.length;R.i++){
      const st=R.steps[R.i],rest=R.steps.slice(R.i).reduce((a,x)=>a+x.min,0),min=st.min*Math.min(1,Math.max(0,left(R))/rest),n=Plan.count(st.t,min,p);if(left(R)<.4)break;let q=[];
      const pick=(u,o={})=>{const f=byNeed(u.qs.filter(z=>!R.seen.includes(z.key)&&!q.some(y=>y.k===z.key)));if(o.bad){const b=f.find(z=>S.q[z.key]?.l===0||S.guess?.[z.key]);if(b)return{k:b.key,u:u.k}}if(f[0])return{k:f[0].key,u:u.k};if(!o.again)return null;const a=u.qs.filter(z=>!q.some(y=>y.k===z.key));return a.length?{k:a[Math.floor(Math.random()*a.length)].key,u:u.k,re:1}:null};
      const go=(l,o)=>{for(let k=0;q.length<n&&k<4;k++)for(const u of l){if(q.length>=n)break;const z=pick(u,o);if(z)q.push(z)}};
      if(st.t==="probe")go(order);
      else if(st.t==="back"){go(order.filter(stale),{});if(q.length<n)go(order.filter(u=>!stale(u)))}
      else if(st.t==="learn"){const l=[...weak.map(k=>by[k]).filter(Boolean),...order.filter(u=>!r0[u.k])].filter(u=>u.sec&&!R.learned.includes(u.k)).slice(0,n);for(const u of l){q.push({learn:u.k});const z=pick(u);if(z)q.push({...z,recall:1})}}
      else if(st.t==="retest"){const l=(R.learned.length?R.learned:weak).map(k=>by[k]).filter(Boolean);go(l,{again:1});if(!l.length)go(order)}
      else{const ch={};for(const u of order.filter(u=>!R.learned.includes(u.k)))(ch[u.c]||=[]).push(u);const l=[],g=Object.values(ch);while(g.some(x=>x.length))for(const x of g)if(x.length)l.push(x.shift());go(l)}
      if(q.length){R.q=q.map(z=>z.learn?z:{...z,need:1});st.n=q.filter(z=>!z.learn).length;st.k=0;st.at=R.used;return true}
      st.skip=1;
    }
    R.q=[];return false;
  }

  /* ---------- 專注畫面 ---------- */
  let timer=null;
  const clock=R=>{const s=Math.max(0,Math.round(left(R)*60));return Math.floor(s/60)+":"+pad(s%60)};
  async function goView(){
    const x=focus();let R=x&&live(x.id);if(!R)R=Object.values(S.rounds||{}).filter(r=>!r.done).sort((a,b)=>b.t-a.t)[0];
    if(!R){const d=x&&S.rounds?.[x.id];if(d?.done)return endView(d);location.replace("#/");return [el("p",{},"回到首頁…")]}
    if(S.mode!=="sprint")mode("sprint");delete S.ret;
    const U=await units(R.exam),by=Object.fromEntries(U.map(u=>[u.k,u])),box=el("section",{class:"fx"}),body=el("div",{class:"fxbody"}),pos=el("b",{}),t=el("button",{type:"button",class:"lnk fxt",onclick(){S.notime=!S.notime;save();paint()}}),seg=el("div",{class:"fxseg","aria-hidden":"true"});let over=false,keys=()=>{};
    const paint=()=>{t.textContent=S.notime?"顯示時間":"剩 "+clock(R);t.setAttribute("aria-label",S.notime?"顯示剩餘時間":"剩 "+clock(R)+"，按一下隱藏")};
    const head=done=>{const st=R.steps[R.i];if(done){pos.textContent=`${Plan.STEP[done.t]}完成`;pos.className="pop1";seg.classList.add("hit");setTimeout(()=>{pos.className="";seg.classList.remove("hit");head()},1100);paint();return}pos.textContent=st?`${Plan.STEP[st.t]}　${Math.min(st.k+1,st.n)} / ${st.n}`:"";seg.replaceChildren(...R.steps.map((s,i)=>el("i",{style:`flex:${s.min}`},el("b",{style:`width:${i<R.i?100:i===R.i?Math.min(100,(st.t==="learn"?Math.max(st.k,st.n-R.q.filter(z=>!z.learn).length):st.k)/Math.max(1,st.n)*100):0}%`}))));paint()};
    box.append(el("div",{class:"fxbar"},el("a",{class:"lnk",href:"#/",onclick(){keep(R)}},"離開，先存著"),pos,t),seg,body);
    clearInterval(timer);timer=setInterval(()=>{if(!box.isConnected){clearInterval(timer);return}if(document.hidden||over)return;R.used++;if(!S.notime)paint();if(R.used%10===0)keep(R)},1e3);
    const onkey=e=>{if(!box.isConnected){removeEventListener("keydown",onkey);return}if(/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||e.metaKey||e.ctrlKey)return;keys(e)};addEventListener("keydown",onkey);
    const top=()=>scrollTo(0,0),bar=(...c)=>el("div",{class:"nextbar"},c),un=u=>R.units[u]||=({r:0,w:0,g:0,ok:[]});
    const out=()=>{R.done=1;R.t=Date.now();R.cur=null;keep(R);endView(R,by).then(v=>{over=true;clearInterval(timer);box.replaceWith(...v);delete document.documentElement.dataset.focus;requestAnimationFrame(top)})};
    async function next(){
      R.cur=null;
      if(left(R)<=0&&!over&&R.used>5)return timeup();
      if(!R.q.length){const was=R.steps[R.i],had=R.i>=0;if(!fill(R,U)){return out()}keep(R);if(had&&(was.t==="probe"||was.t==="back"))return turn(was);if(had&&R.steps[R.i].t==="mock")return mockIn();if(had&&was!==R.steps[R.i])var fin=was}
      keep(R);if(fin){seg.children.length;head();head(fin)}else head();const it=R.q[0];it.learn?learn(it):ask(it);
    }
    /* 摸底和模擬前後的轉折：一句話交代下一步 */
    function turn(was){
      const l=Object.entries(R.units).filter(([,v])=>v.w||v.g).map(([k])=>by[k]?.t).filter(Boolean),n=Object.values(R.units).reduce((a,v)=>a+v.r+v.w,0),g=Object.values(R.units).reduce((a,v)=>a+v.r,0),nx=R.steps[R.i];
      body.replaceChildren(el("p",{class:"splab"},"",el("span",{},Plan.STEP[was.t]+"結束")),el("h1",{class:"fxh"},`答對 ${g} / ${n}`),el("p",{class:"fxp"},l.length?`接下來只補不穩的：${l.slice(0,3).join("、")}${l.length>3?` 等 ${l.length} 節`:""}。`:"都答對了，直接往下補還沒測過的。"),window.Cell?.quip(was.t==="probe"?["probe",g/n>=.85?"high":g/n>=.5?"mid":"low"]:g/n>=.85?"high":g/n>=.5?"mid":"low")||"",bar(el("button",{class:"pri",onclick:go},Plan.STEP[nx.t]+"，約 "+Math.max(1,Math.round(nx.min))+" 分")));head();top();keys=e=>{if(e.key==="Enter")go()};
      function go(){keys=()=>{};next()}
    }
    function mockIn(){const st=R.steps[R.i];body.replaceChildren(el("p",{class:"splab"},"",el("span",{},"限時模擬")),el("h1",{class:"fxh"},`${st.n} 題，做完才看答案`),el("p",{class:"fxp"},"跨章節混在一起，跟真的考試一樣。先選，不確定就往下走。"),bar(el("button",{class:"pri",onclick:()=>next()},"開始")));head();top();keys=e=>{if(e.key==="Enter"){keys=()=>{};next()}}}
    function timeup(){
      over=true;keys=()=>{};keep(R);const n=R.q.filter(z=>!z.learn).length;
      body.replaceChildren(el("p",{class:"splab"},"",el("span",{},"時間到")),el("h1",{class:"fxh"},"這回合先到這裡"),el("p",{class:"fxp"},n?`還有 ${n} 題沒做，可以多做 5 分鐘，或留到下次。`:"後面的步驟留到下次。"),window.Cell?.quip("timeup")||"",bar(el("button",{class:"pri",onclick:out},"看結果"),el("button",{onclick(){R.ext+=5;over=false;keep(R);next()}},"再 5 分鐘"),el("button",{onclick(){R.ext+=1;keep(R);location.hash="#/"}},"先存著")));top();
    }
    /* 一分鐘重點：核心一句、易混淆對照、馬上考一題。內容全部來自這一節的教材 */
    async function learn(it){
      const u=by[it.learn],ok=()=>{keys=()=>{};R.q.shift();next()};if(!u)return ok();const [a,b,n]=u.sec.split("/"),d=await chapter(a,b),k=await brief(d,a,b,+n.slice(1));
      if(!R.learned.includes(u.k))R.learned.push(u.k);
      body.replaceChildren(el("p",{class:"splab"},"",el("span",{},it.why||"一分鐘重點")),el("h1",{class:"fxh"},k.t),...k.body,k.trap?el("p",{class:"trap"},el("b",{},"容易錯　"),k.trap):"",
        el("p",{},el("a",{class:"lnk",href:"#/"+u.sec,onclick:leave},"看完整教材")),bar(el("button",{class:"pri",onclick:ok},R.q[1]?.recall?"看懂了，考我一題":"看懂了")));top();keys=e=>{if(e.key==="Enter")ok()};
    }
    /* 去看教材再回來：停在同一個畫面 */
    const leave=()=>{keep(R);S.ret={h:"#/go",t:Date.now()};save()};
    async function ask(it,rest){
      const x=await find(it.k),u=by[it.u];if(!x){R.q.shift();return next()}const st=R.steps[R.i],blind=st.t==="mock",multi=isMulti(x),sel=new Set();
      const opts=x.options.map((o,i)=>el("button",{class:"ans",type:"button","aria-pressed":multi?"false":null,onclick(){if(multi){sel.has(i)?sel.delete(i):sel.add(i);this.setAttribute("aria-pressed",String(sel.has(i)))}else{sel.add(i);check()}}},el("span",{class:"ltr"},"ABCDEFGH"[i]),el("span",{},opt(x,i)))),conf=multi?el("button",{class:"pri",type:"button",onclick:()=>sel.size&&check()},"確認"):null,res=el("div",{"aria-live":"polite",class:"outp"});
      body.replaceChildren(el("p",{class:"fxtop"},el("span",{},u?.c||""),it.need===2||it.seen===false?el("span",{},"再試一次"):it.re?el("span",{},"題庫沒有別題了，原題重做"):null,x.source?el("span",{},isPast(x)?x.source:x.source||""):null,zhbtn(x)),el("h1",{class:"fxq"},stem(x)),x.image?PIC(x):"",...opts,conf||"",res);
      if(!rest)top();keys=e=>{const i=Math.max("1234567".indexOf(e.key),"abcdefg".indexOf(e.key.toLowerCase()));if(i>=0&&opts[i]){e.preventDefault();opts[i].click()}else if(e.key==="Enter"&&multi&&sel.size){e.preventDefault();check()}};
      function check(){
        const ok=right(x,[...sel]),v=un(it.u);opts.forEach((b,i)=>{b.disabled=true;b.removeAttribute("aria-pressed");if(blind){if(sel.has(i))b.setAttribute("aria-pressed","true")}else if(x.ans.includes(i))b.classList.add("ok");else if(sel.has(i))b.classList.add("no")});conf?.remove();
        if(!rest){
          R.q.shift();grade(x.key,ok,it.seen!=null);if(S.guess?.[x.key]){delete S.guess[x.key];last1("guess",x.key,0)}if(!R.seen.includes(x.key))R.seen.push(x.key);
          if(it.seen==null){st.k++;ok?v.r++:v.w++;if(ok&&!v.ok.includes(x.key)&&!it.re)v.ok.push(x.key)}else if(ok&&it.need<=1)v.fix=(v.fix||0)+1;
          const again=!blind&&(st.t==="retest"||st.t==="mix");it.need=ok?it.need-1:2;it.b=(it.b||0)+1;const back1=again&&it.need>0&&it.b<5;if(back1)R.q.splice(Math.min(ok?5:3,R.q.length),0,{...it,seen:it.seen??ok});
          if(!ok&&!blind&&v.w>=2&&u?.sec&&!R.learned.includes(u.k))R.q.unshift({learn:u.k,why:"這節連錯兩題，先看重點"});
          if(blind&&!ok)(R.miss||=[]).push({k:it.k,u:it.u});
          R.cur={it:{...it},pick:[...sel],ok,back1};R.log.push([x.key,ok?1:0,st.t,it.seen==null?1:0]);keep(R)}
        head();
        if(blind){if(!R.q.length&&R.miss?.length){R.q=R.miss.map(z=>({...z,need:1,seen:false}));R.miss=null;st.t="mix";st.mock=1;keep(R)}return next()}
        const g=el("button",{type:"button","aria-pressed":String(!!S.guess?.[x.key]),onclick(){const on=!S.guess?.[x.key];S.guess||={};last1("guess",x.key,on);if(on){S.guess[x.key]=1;v.g++}else{delete S.guess[x.key];v.g=Math.max(0,v.g-1)}this.setAttribute("aria-pressed",String(on));this.textContent=on?"記下了：這題是猜的":"我是猜的";keep(R)}},S.guess?.[x.key]?"記下了：這題是猜的":"我是猜的");
        const c=R.cur,more=c.back1?(ok?"再答對一次就過關。":"隔幾題會再出現，補對兩次才過關。"):ok?"":st.t==="probe"||st.t==="back"||it.recall?"等一下會換一題再考這個觀念。":"";
        res.replaceChildren(explain(x,ok,false,[...sel],1,""),more?el("p",{class:"mut"},more):"",u?.sec?el("p",{class:"fxsec"},"這題考的是　",el("a",{class:"lnk",href:"#/"+u.sec,onclick(){R.cur.y=scrollY;keep(R);S.ret={h:"#/go",t:Date.now()};save()}},u.sec.startsWith("nat")||u.t===x.r?.[1]?x.r?.[1]||u.t:x.r?.[1]||u.t)):"",bar(el("button",{class:"pri",onclick:()=>{keys=()=>{};next()}},"下一題",kbd("Enter")),ok?g:null));
        keys=e=>{if(e.key==="Enter"){e.preventDefault();keys=()=>{};next()}if(e.key.toLowerCase()==="g"&&ok)g.click()};
        if(!rest&&PADL.matches)padTop(res.parentElement,res);
        else if(!rest&&LAND.matches){res.scrollTop=0;const c=res.parentElement.querySelector(".fxq,.stem")||res;scrollBy({top:c.getBoundingClientRect().top-10,behavior:"instant"})}
        else if(!rest){const low=res.getBoundingClientRect().top-innerHeight*.5;if(low>0)scrollBy({top:low,behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"auto":"smooth"})}
      }
      if(rest){rest.pick.forEach(i=>sel.add(i));check()}
    }
    /* 接回：正在看解析就停在解析，正在看題目或重點就停在那裡 */
    document.documentElement.dataset.focus="1";head();
    if(R.cur?.it){const c=R.cur;if(GOTO==null&&c.y)GOTO=c.y;await ask({...c.it},c)}else await next()
    return [box];
  }
  /* 從教材壓縮：只摘這一節本來就有的句子、流程、對照和易錯提醒 */
  async function brief(d,sid,cid,n){
    const b=d.teach.split(/^## /m)[n]||"",i=b.indexOf("\n"),t=b.slice(0,i).replace(/^\d+\. /,""),L=b.slice(i+1).split("\n").filter(l=>l.trim()),txt=L.filter(l=>!/^(::|>|\||-|#|依據)/.test(l)),flow=L.find(l=>l.startsWith("::flow")),vs=L.find(l=>l.startsWith("::vs")),tb=L.filter(l=>l.startsWith("|")),ls=L.filter(l=>l.startsWith("- "));
    let core=txt[0]||"";const cut=core.match(/^.+?。(?:.{0,46}?。)?/);if(core.length>110&&cut)core=cut[0];
    const mini=x=>{Guide.sid=sid;Guide.cid=cid;const a=Guide.teach(x,null,null,null);return [...a.children]},g=await Guide.load(subject(sid)),kn=g?.know?.find(k=>k.ch.includes(cid)&&k.x&&(()=>{try{return new RegExp(k.re,"i").test(t)}catch{return false}})()),body=[];
    if(core)body.push(...mini(core).map(e=>{e.classList.add("fxcore");return e}));if(vs)body.push(...mini(vs));else if(tb.length)body.push(...mini(tb.join("\n")));if(flow&&(!vs||!core))body.push(...mini(flow));if(!core&&!vs&&!flow&&ls.length)body.push(...mini(ls.slice(0,4).join("\n")));
    return{t,body,trap:kn?.x?.replace(/\*\*/g,"")||null};
  }
  const n10=(A,B)=>A[1]<5||B[1]<5?"兩邊都不到 5 題，只能看個大概。題目也不同。":"前後是不同的題目，看方向就好。";
  async function endView(R,by){
    by||=Object.fromEntries((await units(R.exam)).map(u=>[u.k,u]));const V1=Object.entries(R.units).filter(([k])=>by[k]),good=V1.filter(([,v])=>v.r&&!v.w&&!v.g),bad=V1.filter(([,v])=>v.w||v.g).sort((a,b)=>b[1].w-a[1].w),d=Plan.days(R.exam.at),nx=R.nx&&coming().find(x=>x.id===R.nx),q=R.log.length,F=R.log.filter(x=>x[3]!==0),cnt=l=>[l.filter(x=>x[1]).length,l.length],A=cnt(F.filter(x=>x[2]==="probe"||x[2]==="back")),B=cnt(F.filter(x=>x[2]==="retest"||x[2]==="mix"||x[2]==="mock"));
    delete document.documentElement.dataset.focus;const cap=(l,f)=>{const u=el("ul",{class:"wrongs"}),show=n=>u.replaceChildren(...l.slice(0,n).map(f),l.length>n?el("li",{},el("button",{type:"button",class:"lnk",onclick:()=>show(99)},`再看 ${l.length-n} 節`)):"");show(3);return u};const li=(k,s)=>el("li",{},el("div",{},el("b",{},by[k].t),el("small",{},s)),by[k].sec?el("a",{class:"lnk",href:"#/"+by[k].sec},"讀這節"):null),later=Plan.rank(Object.values(by)).filter(u=>!R.units[u.k]&&!R.learned.includes(u.k)).slice(0,3),first=bad[0]&&by[bad[0][0]],ans=F.filter(x=>x[1]).length,fn=F.length;
    return [el("section",{class:"fxend"},el("p",{class:"splab"},"",el("span",{},R.exam.title+"　回合結束")),el("h1",{class:"fxbig"},q?[el("b",{},`${ans} / ${fn}`)," 題第一次就答對"]:"這回合沒有作答"),el("p",{class:"mut"},`用了 ${Math.max(1,Math.round(R.used/60))} 分鐘，計畫 ${R.T+R.ext} 分鐘。`+(q>fn?`重做的 ${q-fn} 次不算在內。`:"")),
      A[1]&&B[1]?el("section",{class:"cmp"},[["開始",A],["補強後",B]].map(([t,[g,n]])=>el("div",{},el("span",{},t),el("i",{"aria-hidden":"true"},el("b",{style:`width:${g/n*100}%`})),el("strong",{},`${g} / ${n}`))),el("p",{class:"mut"},n10(A,B))):null,
      window.Cell?.quip(!q?"back":ans/fn>=.85?"high":ans/fn>=.5?"mid":"low")||"",
      good.length?el("section",{},el("h2",{},"能自己答對"),cap(good,([k,v])=>li(k,by[k].st==="in"?"護照已蓋章：隔天換題也答對了":"這次答對，隔天再換一題確認"))):null,
      bad.length?el("section",{},el("h2",{},"還會混淆"),cap(bad,([k,v])=>li(k,[v.w?`第一次答錯 ${v.w} 題`:null,v.g?`猜對 ${v.g} 題`:null,v.fix?`後來補對 ${v.fix} 題`:null].filter(Boolean).join("，")))):null,
      el("section",{},el("h2",{},"下次第一件事"),el("p",{},first?`${d===0?"考前":d==null?"下次":"明天"}用兩題回測「${first.t}」。`:later[0]?`從「${later[0].t}」開始，${Plan.why(later[0])}。`:"這個範圍都碰過了，隔天混合再測一次。"),later.length?el("p",{class:"mut"},"這回合先放著的："+later.map(u=>u.t).join("、")+"。"):null),
      el("div",{class:"cta"},nx?el("button",{class:"pri",onclick(){S.focus="x:"+nx.id;begin(nx,10)}},`接著 10 分鐘：${nx.title}`):el("button",{class:"pri",onclick(){begin(R.exam.free?R.exam:all().find(x=>x.id===R.ex)||R.exam,10)}},"再來 10 分鐘"),el("a",{class:"lnk",href:"#/"},"回計畫")))];
  }

  /* ---------- 衝刺首頁 ---------- */
  async function home(){
    const x=focus();if(!x)return [el("p",{},"還沒有題目可以衝刺。",el("a",{href:"#/data"},"匯入教材包"))];
    const box=el("section",{class:"sp"});let T=[10,15,30,60,120,180,360].includes(S.sp?.mins)?S.sp.mins:30,more=T>60,turnN=0;
    async function draw(){
      const me=++turnN,x=focus(),R=live(x.id),U=await units(x),C=coming();if(me!==turnN)return;const d=Plan.days(x.at),P=plan(x,U,T),top=Plan.rank(U).slice(0,4),st=U.filter(stale),done=U.filter(u=>u.done).length,lv2=U.filter(u=>u.st==="in").length,miss=U.filter(u=>u.sec&&(u.st==="fix"||u.st==="lapse")).sort((a,b)=>Plan.score(b)-Plan.score(a)),st0=P.steps[0],none=!U.some(u=>u.done),wk=Plan.week(d,U.filter(u=>u.sec&&!u.done).length,x.daily,P.p.m),est=x.free&&planned().filter(p=>p.sid===x.scope[0].sid&&p.at>Date.now()).sort((a,b)=>a.at-b.at)[0],past=all().filter(y=>y.at&&y.at<=Date.now()&&Date.now()-y.at<3*Plan.DAY&&!S.seenEnd?.[y.id])[0];
      const sel=el("select",{"aria-label":"現在衝哪一場",onchange(){S.focus=this.value;save();draw()}},C.length?el("optgroup",{label:"考試"},C.map(y=>el("option",{value:"x:"+y.id,selected:y.id===x.id},y.title))):null,el("optgroup",{label:"只衝一科"},IX.subjects.filter(s=>chapters(s).some(c=>c.ready)).map(s=>el("option",{value:"s:"+s.id,selected:x.id==="free-"+s.id},s.title))));
      const cur=R&&(R.steps[Math.max(0,R.i)]),h2=R?(R.i<0?"準備好了":Plan.STEP[cur.t]+(R.cur?.it?"，剛答完一題":`，還有 ${R.q.filter(z=>!z.learn).length} 題`)):!U.length?"這個範圍還沒有題目":st0.t==="back"?`先回測 ${st0.n} 題`:`先測 ${st0.n} 題`;
      const why=R?`${R.exam.title}，已用 ${Math.round(R.used/60)} / ${R.T+R.ext} 分鐘。按一下接回剛才那一題。`:!U.length?"換一個範圍，或先去平時模式讀教材。":st0.t==="back"?`有 ${st.length} 節答錯或猜對過，換一題看看現在記住了沒。`:`最該先測「${top[0].t}」：${Plan.why(top[0])}。`;
      const start=read=>{S.sp={...S.sp,mins:T};begin(x,T,read)};
      box.replaceChildren(...[
        past?el("p",{class:"spnote2"},`「${past.title}」考完了，紀錄都留著。`,C.length?`現在是下一場「${C[0].title}」。`:"",el("button",{type:"button",class:"lnk",onclick(){(S.seenEnd||={})[past.id]=1;save();draw()}},"知道了")):null,
        el("div",{class:"sprow"},sel,x.at?el("b",{class:"dday"},when(x.at)):est?el("a",{class:"dday est",href:"#/exams/est-"+est.id},"約 D−"+Plan.days(est.at)):el("a",{class:"lnk",href:"#/exams/new"},"加考試日期")),
        el("div",{class:"sphero"},(()=>{const w=el("div",{class:"spart"});w.innerHTML=RUNNER;return w})(),el("p",{class:"splab"},x.at?(d<1?"今天考":d===1?"明天考":d<=7?pad(8-d)+" / 07":`還有 ${d} 天`):"",el("span",{},R?"做到一半":Plan.PH[P.ph])),el("h2",{},h2),el("p",{class:"spdesc"},why),
          U.length||R?el("button",{type:"button",class:"spgo go",onclick:()=>R?dash(()=>location.hash="#/go"):start()},R?"繼續這回合":`開始 ${T} 分鐘`,el("i",{"aria-hidden":"true"},"→")):null,
          R?el("button",{type:"button",class:"lnk spnew",onclick(){if(this.dataset.a){delete S.rounds[x.id];save();draw()}else{this.dataset.a=1;this.textContent="再按一次就收掉，作答紀錄會留著"}}},"收掉，重新排"):none&&U.length?el("button",{type:"button",class:"lnk spnew",onclick:()=>start(true)},"完全沒讀過？先看一分鐘重點"):null),
        el("div",{class:"spgrid"},
          el("section",{},el("div",{class:"sphd"},el("h3",{},"這回合"),R?el("b",{class:"num"},`剩 ${Math.max(0,Math.ceil(left(R)))} 分`):el("div",{class:"seg3",role:"group","aria-label":"現在有幾分鐘"},[[10,"10 分"],[15,"15 分"],[30,"30 分"],[60,"60 分"],...(more?[[120,"2 時"],[180,"3 時"],[360,"6 時"]]:[])].map(([v,t])=>el("button",{type:"button","aria-pressed":String(v===T),onclick(){T=v;S.sp={...S.sp,mins:T};save();draw()}},t)),more?null:el("button",{type:"button","aria-label":"更多時間",onclick(){more=true;draw()}},"更多"))),
            el("ol",{class:"spsteps"},(R?R.steps:P.steps).map((s,i)=>el("li",{class:R?i<R.i?"past":i===R.i?"now":null:i?null:"now"},el("i",{},pad(i+1)),el("p",{},el("b",{},Plan.STEP[s.t]),el("span",{},s.t==="learn"?(R?"":`最多 ${s.n} 節，`)+"只補答錯的":s.t==="mock"?`${s.n} 題，做完才看答案`:s.t==="back"?`${s.n} 題，換個問法`:s.t==="retest"?`${s.n} 題，確認真的會了`:`${s.n} 題`)),el("small",{},s.min+" 分"))),!R&&P.nx?el("li",{},el("i",{},pad(P.steps.length+1)),el("p",{},el("b",{},"下一場短複習"),el("span",{},P.nx.title)),el("small",{},"10 分")):null),
            el("p",{class:"mut spfoot"},P.p.own?`題數照你最近每題約 ${Math.round(P.p.m*60)} 秒算。`:"題數先用每題 48 秒估，做滿 20 題後改用你自己的速度。")),
          C.length>1||C.length&&x.free?el("section",{},el("div",{class:"sphd"},el("h3",{},"接下來的考試"),el("a",{class:"lnk",href:"#/exams"},"管理考試")),el("ol",{class:"sptop"},C.slice(0,4).map(y=>el("li",{class:y.id===x.id?"here":null},el("button",{type:"button","aria-pressed":String(y.id===x.id),onclick(){S.focus="x:"+y.id;save();draw();scrollTo(0,0)}},el("b",{},y.title,el("em",{},when(y.at))),el("span",{},scopeText(y)+(live(y.id)?"。有一回合做到一半":y.id===x.id?"。現在這場":P.nx?.id===y.id?"。今天留 10 分鐘給它":""))))))):
          wk?el("section",{},el("div",{class:"sphd"},el("h3",{},"考前怎麼讀"),el("a",{class:"lnk",href:"#/exams"},"管理考試")),el("ol",{class:"spweek"},wk.days.map((y,i)=>el("li",{class:i?null:"now"},el("b",{},d<1?"今天":"D"+y.d),el("span",{},{probe:"摸底",fix:"補強",mix:"混練",look:"回看",last:"回看"}[y.ph]),y.n?el("small",{},y.n+" 節"):null))),
              el("p",{},d>7?`離考試還有 ${d} 天，先每天一回合摸底，最後 7 天照這個順序。`:wk.days[0].n?`今天先碰 ${wk.days[0].n} 節新的，再回測舊的。`:{fix:"今天集中補答錯的，再換題回測。",mix:"今天跨章節混著練，錯的當場補。",look:"今天只回看錯過和猜對的，不開新的坑。",last:"考前只回看錯過的。",probe:"今天先用少量題目找出不穩的地方。"}[wk.days[0].ph]),
              wk.over?el("p",{class:"mut"},`照每天 ${x.daily} 分鐘，大約有 ${wk.over} 節碰不到，會先放掉考古少的。`):wk.per?null:el("p",{class:"mut"},"填上每天能讀多久，才算得出每天幾節。")):
          est?el("section",{},el("div",{class:"sphd"},el("h3",{},`${est.t}，推估 ${planDay(est)}`),el("a",{class:"lnk",href:"#/exams"},"全部考試")),el("p",{},`去年在第 ${est.w} 週考，照今年開學日換算，約還有 ${Plan.days(est.at)} 天。課表公布後填上確定日期，才會照天數排進度。`),el("a",{class:"btn",href:"#/exams/est-"+est.id},"填確定日期")):el("section",{},el("div",{class:"sphd"},el("h3",{},"還沒有考試日期")),el("p",{},"還剩多久？選一個就會照天數安排摸底、補強、混練和回看。之後可以改成確定的日期。"),x.free?el("div",{class:"tabs"},[[14,"兩週"],[7,"一週"],[3,"三天"],[1,"明天考"]].map(([n,t])=>el("button",{type:"button",onclick(){const v=new Date();v.setDate(v.getDate()+n);v.setHours(9,0,0,0);const e={id:"q"+Date.now().toString(36),title:subject(x.scope[0].sid).title,at:+v,scope:x.scope,nat:x.nat,src:x.src};put(e);S.focus="x:"+e.id;save();draw()}},t))):null,el("a",{class:"btn",href:"#/exams/new"},"加一場考試"))),
        miss.length&&!R?el("section",{class:"spfix"},el("div",{},el("h3",{},"還差一次"),el("p",{},`${miss.length} 節還缺一次答對：${miss.slice(0,3).map(u=>u.t).join("、")}${miss.length>3?" 等":""}。`)),el("button",{type:"button",class:"btn",onclick(){S.sp={...S.sp,mins:10};begin(x,10,false,miss.slice(0,6).map(u=>u.k))}},"只補這些，10 分鐘")):null,
        U.length?el("section",{class:"spwk"},el("div",{class:"sphd"},el("h3",{},"先補哪裡"),el("span",{class:"mut"},`測過 ${done} / ${U.length} 節，${lv2} 節隔天也答對`)),el("ol",{class:"sptop two"},top.map(u=>el("li",{},el("a",{href:u.sec?"#/"+u.sec:"#/hot"},el("b",{},u.t),el("span",{},Plan.why(u)))))),el("p",{class:"mut spfoot"},"照考古題數、公布的配分和你的作答算的。考古常出現，不代表今年會考。")):null,
        el("p",{class:"sprng"},el("span",{},"範圍："+scopeText(x)),x.free?both(subject(x.scope[0].sid))?natSwitch(draw):null:el("a",{class:"lnk",href:"#/exams/"+x.id},"調整範圍")),
        S.cram&&subject(S.cram.sid)?el("p",{class:"spnote2"},"上一版的衝刺做到一半：",el("a",{class:"lnk",href:"#/cram"},"接著做")):null].filter(Boolean));
    }
    await draw();const q=window.Cell?.quip(Plan.days(x.at)===0||Plan.days(x.at)===1?["eve","pre","home"]:x.at?["pre","home","time"]:["time","home"],{sid:x.scope[0].sid});return [box,q||""];
  }

  /* ---------- 考試管理 ---------- */
  async function exams(id){
    adopt();if(id)return edit(id);const C=coming(),old=all().filter(x=>!(x.at>Date.now())).sort((a,b)=>b.at-a.at),row=async x=>{const U=await units(x),d=U.filter(u=>u.done).length,l=U.filter(u=>u.st==="in").length;return el("li",{},el("div",{},el("b",{},x.title),el("small",{},(x.at?date(x.at)+"，":"")+scopeText(x)),el("small",{},`測過 ${d} / ${U.length} 節，${l} 節隔天也答對`)),el("span",{},el("a",{class:"lnk",href:"#/exams/"+x.id},"編輯"),x.at>Date.now()?el("button",{class:"btn",type:"button",onclick(){S.focus="x:"+x.id;S.mode="sprint";save();mode();location.hash="#/"}},"衝這場"):null))};
    return [el("p",{class:"mut"},el("a",{href:"#/"},"首頁")),el("h1",{},"我的考試"),el("p",{},"每場各有自己的範圍、日期和進度，錯題不會混到別場。"),el("p",{},el("a",{class:"btn pri",href:"#/exams/new"},"加一場考試")),
      C.length?el("ul",{class:"wrongs"},await Promise.all(C.map(row))):planned().some(p=>p.at>Date.now())?null:el("p",{class:"mut"},"還沒有加考試。"),guess(),old.length?el("details",{class:"unit"},el("summary",{},el("b",{},`考完的 ${old.length} 場`)),el("ul",{class:"wrongs"},await Promise.all(old.map(row)))):null];
  }
  /* 推估的考試表：課表公布後一場一場填確定日期，填好的就移到上面 */
  function guess(){
    const l=planned().filter(p=>midnight(p.at)>=today());if(!l.length)return null;const t=termOf(l[0].term);
    return el("section",{},el("div",{class:"tochd"},el("h2",{},t.title+"的考試（推估）")),el("p",{class:"mut"},t.src+"。"+(t.start&&dleft(+new Date(t.start+"T08:00"))>0?`${mdw(+new Date(t.start+"T08:00"))}開學，還有 ${dleft(+new Date(t.start+"T08:00"))} 天。`:"")),
      el("ol",{class:"explan"},l.map(p=>el("li",{style:`--sub:${Art.color(p.sid)}`},el("span",{class:"wk"},`第 ${p.w} 週`),el("div",{},el("b",{},p.t),el("small",{},`推估 ${planDay(p)}${p.h?" "+p.h:""}，約 ${dleft(p.at)} 天後`)),el("a",{class:"lnk",href:"#/exams/est-"+p.id,"aria-label":`${p.t}：填確定日期`},"填確定日期")))));
  }
  function edit(id){
    const est=id.startsWith("est-")?planned().find(p=>p.id===id.slice(4)):null;
    const o=all().find(x=>x.id===id),x=est?{id:"e-"+est.id,est:est.id,title:est.t,at:est.at,scope:[{sid:est.sid,ch:est.ch||null}],nat:false,src:"all",daily:null}:o?JSON.parse(JSON.stringify(o)):{id:Date.now().toString(36),title:"",at:null,scope:[],nat:false,src:"all",daily:null},box=el("section",{class:"start exed"}),d=x.at?new Date(x.at):null;let term=o||est?subject(x.scope[0].sid).term:S.term||IX.now,err="";
    const f={title:x.title,day:d?`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`:"",time:d?hm(x.at):"08:00"};
    const inp=(k,a)=>el("input",{...a,value:f[k],oninput(){f[k]=this.value}}),chips=(name,l,on,tap,hint)=>el("div",{class:"fld",role:"group","aria-label":name},el("span",{},name),hint?el("p",{class:"mut"},hint):null,el("div",{class:"tabs"},l.map(([k,t])=>el("button",{type:"button","aria-pressed":String(on(k)),onclick(){tap(k);draw()}},t))));
    const draw=()=>{const T=IX.terms.filter(t=>IX.subjects.some(s=>s.term===t.id&&chapters(s).some(c=>c.ready))),l=IX.subjects.filter(s=>s.term===term&&chapters(s).some(c=>c.ready)),has=k=>x.scope.find(y=>y.sid===k);
      box.replaceChildren(
        chips("考哪幾科",l.map(s=>[s.id,s.title]),k=>!!has(k),k=>{x.scope=has(k)?x.scope.filter(y=>y.sid!==k):[...x.scope,{sid:k,ch:null}]},"可以跨科。"),T.length>1?chips("換學期",T.map(t=>[t.id,t.title]),k=>k===term,k=>term=k):"",
        ...x.scope.map(y=>{const s=subject(y.sid),cs=chapters(s).filter(c=>c.ready&&!c.nat);return el("details",{class:"unit",open:y.open||null,ontoggle(){y.open=this.open}},el("summary",{},el("b",{},s.title),el("span",{class:"mut"},y.ch?`　選了 ${y.ch.length} 章`:"　整科")),el("div",{class:"tabs"},el("button",{type:"button","aria-pressed":String(!y.ch),onclick(){y.ch=null;draw()}},"整科"),cs.map(c=>el("button",{type:"button","aria-pressed":String(!!y.ch?.includes(c.id)),onclick(){y.ch=y.ch?.includes(c.id)?y.ch.filter(z=>z!==c.id):[...(y.ch||[]),c.id];if(!y.ch.length)y.ch=null;draw()}},c.title))))}),
        el("div",{class:"fld2"},el("div",{class:"fld"},el("label",{for:"xd"},"哪一天考"),inp("day",{type:"date",id:"xd"})),el("div",{class:"fld"},el("label",{for:"xt"},"幾點"),inp("time",{type:"time",id:"xt"}))),
        el("div",{class:"fld"},el("label",{for:"xn"},"名稱（可不填）"),inp("title",{type:"text",id:"xn",maxlength:"30",placeholder:x.scope.map(y=>subject(y.sid).title).join("＋")||"例如：Block 3"})),
        chips("每天能讀多久（可不填）",[[null,"不一定"],[30,"30 分"],[60,"1 小時"],[120,"2 小時"],[180,"3 小時"]],k=>x.daily===k,k=>x.daily=k),
        chips("老師用什麼語言出題",[[null,"照我現在的設定"],...Object.entries(QL)],k=>(x.ql||null)===k,k=>x.ql=k,"沒有這個版本的題目會先顯示原題並註明。"),
        chips("題源",[["all","全部題目"],["past","只用考古"]],k=>x.src===k,k=>x.src=k),x.scope.some(y=>both(subject(y.sid)))?chips("國考題",[[false,"不要"],[true,"加進來"]],k=>x.nat===k,k=>x.nat=k):"",
        el("p",{class:"msg err","aria-live":"polite"},err),
        el("div",{class:"cta"},el("button",{class:"pri",type:"button",onclick(){const at=f.day?+new Date(f.day+"T"+(f.time||"08:00")):0;err=!x.scope.length?"先選要考哪一科。":!at?"還沒填考試日期。":at<Date.now()&&!o?"這個時間已經過了，換一個日期。":"";if(err)return draw();x.at=at;x.title=f.title.trim()||x.scope.map(y=>subject(y.sid).title).join("＋");x.scope.forEach(y=>delete y.open);put(x);const R=live(x.id);if(R){R.exam=x;save()}if(x.est&&S.mode!=="sprint")return location.hash="#/exams";S.focus="x:"+x.id;S.mode="sprint";save();mode();location.hash="#/"}},est?"存成確定日期":"存好，排進度"),el("a",{class:"lnk",href:"#/exams"},"取消"),
          o?el("button",{type:"button",class:"lnk",onclick(){if(!this.dataset.a){this.dataset.a=1;this.textContent="再按一次刪除，作答紀錄會留著";return}put({...o,gone:1});if(S.rounds)delete S.rounds[o.id];if(S.focus==="x:"+o.id)delete S.focus;save();location.hash="#/exams"}},"刪除這場"):null))};
    draw();return [el("p",{class:"mut"},el("a",{href:"#/exams"},"我的考試")),el("h1",{},est?"填確定日期":o?"編輯考試":"加一場考試"),est?el("p",{class:"mut"},`先帶入推估的 ${planDay(est)}，請照系辦公布的課表改日期、時間和範圍。`):null,box];
  }
  return{pace:()=>Plan.pace(S.log).m,home,go:goView,exams,units,plan,focus,coming,live,begin,brief};
})();
