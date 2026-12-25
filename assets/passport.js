"use strict";
/* 實力系統：知識入境處、記憶護照、錯題改善紀錄。全部從逐次作答紀錄 S.log 算出來，不另外存分數。
   judge 只有計算，可以單獨測試 */
const Pass=(()=>{
  const DAY=864e5,mid=t=>{const d=new Date(t);d.setHours(0,0,0,0);return d.getTime()};
  /* 一節的狀態。h：[題號, 時間, 對錯] 照時間排；n：這節有幾題；old：以前蓋過章的時間。
     每題每天看第一次；同一天又答錯，就以答錯為準，同一天重做對則不算。沒有時間的紀錄只知道對錯，不能當成另一天的證據
     in 入境：兩個不同的日子、兩題不同的題目都答對，而且錯過的題目改天都補對了。整節只有一題時，看同一題隔天還對不對
     wait 候審：答對過，還沒隔天確認　fix 補件：有題目還錯著　lapse 失效：入境之後又答錯　none 沒測過 */
  const daily=h=>{const m=new Map();for(const [k,t,ok] of h){const d=t>0?mid(t):0,id=k+"|"+d,x=m.get(id);if(!x)m.set(id,{k,t:t||0,d,ok:!!ok});else if(!ok&&x.ok){x.ok=false;x.t=t||0}else if(!d)x.ok=!!ok}return[...m.values()].sort((a,b)=>a.t-b.t)};
  function judge(h,n,old){
    if(!h.length)return{st:old?"in":"none",at:old||null,bad:[],right:[],ever:[],days:[],nk:0,when:{},last:null,thin:0};
    const seen=new Set(),last={},R={},ever=new Set();let at=old||null,lost=false,end=0,thin=0;
    for(const [k,t,ok] of h){const d=t>0?mid(t):0,id=k+"|"+d,re=d&&seen.has(id);seen.add(id);if(re&&ok)continue;
      if(d)end=t;else thin++;last[k]=[+!!ok,d];if(!ok){ever.add(k);R[k]?.delete(d)}else if(d)(R[k]||=new Set()).add(d);
      const bad=Object.values(last).some(x=>!x[0]),ks=Object.values(R).filter(x=>x.size),days=new Set(ks.flatMap(x=>[...x]));
      if(!bad){if(at||days.size>=2&&ks.length>=Math.min(2,n)){at||=t;lost=false}}else if(at)lost=true}
    const ids=Object.keys(last),bad=ids.filter(k=>!last[k][0]),ks=Object.values(R).filter(x=>x.size);
    return{st:at?lost?"lapse":"in":bad.length?"fix":"wait",at,bad,right:ids.filter(k=>last[k][0]),ever:[...ever],days:[...new Set(ks.flatMap(x=>[...x]))].sort((a,b)=>a-b),nk:ks.length,when:Object.fromEntries(ids.map(k=>[k,last[k][1]])),last:end,thin};
  }
  /* 現在考哪幾題才會有進展。空的代表今天再做也不算，要等明天 */
  function todo(u,now=Date.now()){
    const T=mid(now),free=u.qs.filter(q=>u.when[q.key]!==T&&(!u.only||u.only(q)));
    if(u.st==="fix"||u.st==="lapse")return free.filter(q=>u.bad.includes(q.key));
    if(u.st!=="wait"||u.days.length&&!u.days.some(d=>d<T))return[];
    return u.nk<2&&u.qs.length>1?free.filter(q=>!u.right.includes(q.key)||!u.days.length):free;
  }
  /* 還差什麼：[條件, 已有, 需要] */
  function need(u){
    const n=u.qs.length,done=!!u.at,o=[["在不同的兩天答對",done?2:Math.min(2,u.days.length),2]];
    if(n>1)o.push(["答對兩題不同的題目",done?2:Math.min(2,u.nk),2]);
    if(u.ever.length)o.push(["答錯過的題目，改天補對",u.ever.length-u.bad.length,u.ever.length]);return o;
  }
  const hist=log=>{const m={};for(const e of log)(m[e[0]]||=[]).push(e);return m};
  /* 作答紀錄太舊被截掉、只剩最近對錯的題目，當成沒有時間的紀錄 */
  const of=(qs,H,k)=>{const Q=window.S0?.()?.q||{};return judge(qs.flatMap(q=>H[q.key]||(Q[q.key]?[[q.key,0,Q[q.key].l]]:[])).sort((a,b)=>(a[1]||0)-(b[1]||0)),qs.length,window.S0?.()?.pass?.[k])};
  /* 錯題改善：答錯過，後來在別天答對 */
  function better(log){const H=hist(log),o=[];for(const [k,h] of Object.entries(H)){const f=daily(h).filter(e=>e.d),w=f.findIndex(e=>!e.ok),l=f[f.length-1];if(w>=0&&l.ok)o.push({k,from:f[w].t,to:f.slice(w).find((e,i,a)=>e.ok&&a.slice(i).every(x=>x.ok)).t,miss:f.filter(e=>!e.ok).length})}return o.sort((a,b)=>b.to-a.to)}
  return{judge,hist,of,better,mid,daily,todo,need};
})();
if(typeof module!=="undefined")module.exports=Pass;
if(typeof window!=="undefined"){
  window.S0=()=>S;
  const md=t=>{const d=new Date(t);return `${d.getMonth()+1}/${d.getDate()}`},ymd=t=>{const d=new Date(t);return `${d.getFullYear()}.${pad2(d.getMonth()+1)}.${pad2(d.getDate())}`};
  Object.assign(Pass,{
    NAME:{in:"記住了",wait:"等隔天確認",fix:"再練一次",lapse:"又忘了",none:"還沒測"},f:null,all:false,sel:null,was:null,said:new Set(),
    /* scope：[{sid, ch:[章]或null}]，衝刺只看這場考試的範圍 */
    async units(list,scope,only){const H=this.hist(S.log),out=[];let ch=0;
      for(const s of list){const y=scope?.find(x=>x.sid===s.id),cs=chapters(s).filter(c=>c.ready&&!c.nat&&(!y?.ch||y.ch.includes(c.id)));await warm(s,cs);for(const c of cs)for(const x of secStats((await chapter(s.id,c.id)).qs)){const j=this.of(x.qs,H,x.k);if(j.st==="in"&&!S.pass?.[x.k]&&j.at){(S.pass||={})[x.k]=j.at;ch=1}const u={...x,...j,s,c,only};u.todo=this.todo(u);out.push(u)}}
      if(ch)save();return out},
    /* 今天考了會有進展的：補件的先，考古多的先 */
    ready:l=>l.filter(u=>u.todo.length).sort((a,b)=>(b.st!=="wait")-(a.st!=="wait")||b.past-a.past),
    take:(u,all)=>u.st==="wait"?byNeed(u.todo).slice(0,1):u.todo.slice(0,all?10:2),
    /* 補件考錯過的那一題，候審換一題沒做過的。one＝只補這一枚章 */
    ask(l,n=10,one){const it=[],w={};for(const u of l){if(it.length>=n)break;for(const q of this.take(u,one))if(it.length<n)it.push({q});w[u.k]=u.st}this.was=w;this.sel=one?l[0].k:null;
      goRun(it,{title:"隔天確認",note:one?`只考「${l[0].t}」。這次第一次就答對，才算數。`:"隔了一天再考。這次第一次就答對，才算數。",back:["#/power","回實力"]})},
    say(u){const again=u.bad.some(k=>this.daily(S.log.filter(e=>e[0]===k)).filter(e=>!e.ok).length>1),ev=u.st==="none"?"pnone":again?"pagain":u.st==="in"?u.ever.length?"retest":"pkey":null;if(!ev||this.said.has(ev))return null;this.said.add(ev);return window.Cell?.quip(ev,{sid:u.s.id})},
    open(u){
      const g=el("dialog",{class:"visa","aria-label":u.t}),H=this.hist(S.log),n=u.qs.length,ok=u.st==="in",none=u.st==="none",go=this.take(u,1),l=u.qs.flatMap(q=>(H[q.key]||[]).map(e=>[e,q])).sort((a,b)=>(a[0][1]||0)-(b[0][1]||0)),day=new Map(),tm=new Date();tm.setDate(tm.getDate()+1);
      const rows=l.map(([e,q])=>{const id=e[0]+"|"+(e[1]>0?this.mid(e[1]):0),p=day.get(id);day.set(id,p===0?0:e[2]);return[e,q,!(e[1]>0)?"（沒有日期，不能證明隔天還會）":p==null?"":e[2]?"（當天重做，不算）":p?"（同一天又答錯，以這次為準）":"（當天重做）"]}).slice(-12);
      const lack=u.only&&!go.length&&["fix","lapse","wait"].includes(u.st)&&this.todo({...u,only:null}).length,keep=()=>{this.sel=u.k};
      const next=none?"這節還沒做過題。先試一次，看看自己知道多少。":ok?`${ymd(u.at)} 確認記住了。之後又答錯會改成「又忘了」，補對就恢復。`:lack?"這場考試設定只用考古題，這節剩下要做的不是考古。":go.length?u.st==="wait"?!u.days.length?"現在就能做。答對之後，隔天再對一次就算記住。":n>1&&u.nk<2?"現在就能做。換一題沒答對過的，答對就算記住。":"現在就能做。再答對一題就算記住。":`現在就能補，${u.todo.length} 題。`:`最快明天（${md(tm)}）再做。今天做過了，當天再做一次不算。`;
      g.append(...[el("p",{class:"kick"},u.s.title+"．"+u.c.title),el("h2",{},u.t),el("p",{class:"vst "+u.st},el("b",{},this.NAME[u.st]),"　",next),
        none?null:el("ul",{class:"vneed","aria-label":"怎樣算記住"},this.need(u).map(([t,a,b])=>el("li",{class:a>=b?"ok":null},el("i",{"aria-hidden":"true"},a>=b?"✓":""),el("span",{},t),el("b",{},a>=b?"完成":`${a} / ${b}`)))),
        n===1?el("p",{class:"mut"},"題庫裡這節只有 1 題，所以看同一題隔天還對不對，不代表整節都會。"):null,
        u.thin&&!u.at?el("p",{class:"mut"},"有些作答沒有留下日期，只看得出最近對錯，隔天的證據要重新累積。"):null,
        this.say(u),
        el("div",{class:"cta"},go.length?el("button",{type:"button",class:"pri",onclick:()=>{g.close();this.ask([u],10,1)}},u.st==="wait"?"現在確認，1 題":`現在補，${go.length} 題`):none?el("a",{class:"btn pri",href:"#/sec/"+u.k,onclick:()=>{keep();g.close()}},`先試這節，${Math.min(10,n)} 題`):null,
          el("a",{class:"btn"+(go.length||none?"":" pri"),href:"#/"+u.k,onclick:()=>{keep();S.ret={h:"#/power",t:Date.now()};save();g.close()}},"讀這節"),go.length||none?null:el("a",{class:"btn",href:"#/sec/"+u.k,onclick:()=>{keep();g.close()}},"練這節"),el("button",{type:"button",class:"lnk",onclick:()=>g.close()},"關閉")),
        rows.length?el("h3",{},"作答紀錄"):null,rows.length?el("ol",{class:"trail"},rows.map(([e,q,m])=>el("li",{class:e[2]?"ok":"no"},el("b",{},e[1]>0?md(e[1]):"—"),el("span",{},e[2]?"答對":"答錯",m),el("small",{},q.stem.slice(0,34)+(q.stem.length>34?"…":""))))):null].filter(Boolean));
      g.onclose=()=>g.remove();g.onclick=e=>{if(e.target===g)g.close()};document.body.append(g);g.showModal();
    },
    stamp(u,fresh){
      const h=[...u.k].reduce((a,c)=>(a*31+c.charCodeAt(0))%997,7),ok=u.st==="in";
      return el("button",{type:"button",class:"stamp "+u.st+(fresh?" fresh":""),style:`--r:${h%11-5}deg`,"data-k":u.k,"aria-label":`${u.t}，${this.NAME[u.st]}`,onclick:()=>this.open(u)},el("b",{},u.t),el("small",{},ok?`${ymd(u.at||0)} 記住`:u.st==="none"?"未測":u.st==="wait"?u.todo.length?"答對過，今天可以確認":"答對過，明天再確認":this.NAME[u.st]+(u.todo.length?"":"，明天再做")));
    },
    async page(){
      const sp=S.mode==="sprint",fx=sp?Sprint.focus():null,own=fx&&(!fx.free||S.focus==="s:"+fx.scope[0].sid),x=own&&!this.all?fx:null,t=S.term||IX.now,list=x?IX.subjects.filter(s=>x.scope.some(y=>y.sid===s.id)):IX.subjects.filter(s=>s.term===t),all=await this.units(list,x?.scope,x?.src==="past"?isPast:null);
      const n=k=>all.filter(u=>u.st===k).length,rd=this.ready(all),bt=this.better(S.log).slice(0,400),first=S.log.find(e=>e[1]>0)?.[1],any=all.some(u=>u.st!=="none"),w=wrongs().length,was=this.was,sel=this.sel,moved=was?all.filter(u=>was[u.k]&&u.st==="in"):[];this.was=this.sel=null;
      const left=was?all.filter(u=>was[u.k]&&u.st!=="in"):[],done=[];for(const y of bt){if(done.length>=6)break;const q=await find(y.k).catch(()=>null);if(q&&usable(q))done.push([y,q])}
      const nq=Math.min(10,rd.reduce((a,u)=>a+this.take(u).length,0)),top=rd[0],reason=top&&(sp?`最前面是「${top.t}」：`+[top.past?`考古 ${top.past} 題`:"",top.bad.length?`最近答錯 ${top.bad.length} 題`:"答對過，還沒隔天確認"].filter(Boolean).join("，")+"。":`最前面是「${top.t}」，${{wait:"上次答對，今天換一題確認",fix:"上次答錯，今天再試一次",lapse:"記住後又答錯，今天再試一次"}[top.st]}。`);
      const o={in:0,lapse:1,fix:2,wait:3,none:4},shelf=el("div",{}),fil=el("div",{class:"pnum",role:"group","aria-label":"用狀態篩選"});
      const draw=()=>{const F=this.f;
        fil.replaceChildren(...[["in","隔天也答對"],["wait","答對過一次"],["fix","有題目還沒對"],["lapse","記住後又答錯"],["none","沒做過題"]].map(([k,z])=>el("button",{type:"button",class:k,"aria-pressed":String(F===k),onclick:()=>{this.f=F===k?null:k;draw();fil.querySelector("."+k).focus({preventScroll:true})}},el("span",{class:"n"},""+n(k)),el("b",{},this.NAME[k]),el("small",{},z))));
        const by=list.map(s=>[s,all.filter(u=>u.s===s&&(F?u.st===F:u.st!=="none"))]).filter(y=>y[1].length);
        shelf.replaceChildren(...[F?el("p",{class:"pfil",role:"status"},`只看「${this.NAME[F]}」，${n(F)} 節。`,el("button",{type:"button",class:"lnk",onclick:()=>{this.f=null;draw()}},"看全部")):null,
          ...by.map(([s,v])=>{v.sort((a,b)=>o[a.st]-o[b.st]||(b.at||0)-(a.at||0)||b.past-a.past);const box=el("div",{class:"stamps"}),at=v.findIndex(u=>u.k===sel),show=m=>box.replaceChildren(...v.slice(0,m).map(u=>this.stamp(u,moved.includes(u))),v.length>m?el("button",{type:"button",class:"lnk",onclick:()=>show(999)},`再看 ${v.length-m} 節`):"");show(at>=12?999:12);const l=all.filter(u=>u.s===s);
            return el("section",{class:"visas",style:`--sub:${Art.color(s.id)}`},el("div",{class:"vhd"},Art.sub(s.id)||"",el("h2",{},el("a",{href:"#/"+s.id},s.title)),el("span",{class:"mut"},`${l.filter(u=>u.st==="in").length} / ${l.length} 節記住了`)),box)})].filter(Boolean))};
      if(sel&&this.f&&all.find(u=>u.k===sel)?.st!==this.f)this.f=null;draw();
      if(sel)setTimeout(()=>{const b=document.querySelector(`.stamp[data-k="${CSS.escape(sel)}"]`);if(b){b.scrollIntoView({block:"center"});b.focus({preventScroll:true})}},90);
      const names=l=>l.slice(0,3).map(u=>`「${u.t}」`).join("、")+(l.length>3?` 等 ${l.length} 節`:"");
      const news=was&&(moved.length||left.length)?el("p",{class:"pnews",role:"status"},moved.length?`${names(moved)}記住了。`:"",left.length?`${names(left)}還差一點，點開看缺什麼。`:""):null;
      const minutes=Math.max(1,Math.ceil(nq*(window.Sprint?Sprint.pace():.8)));
      const head=x&&!all.length?"這個範圍沒有對得上的教材":!any?sp?"還沒有紀錄，先摸底":"先做 10 題，這裡就會有紀錄":rd.length?sp?`有 ${rd.length} 節可以補`:`今天可以確認 ${rd.length} 節`:n("wait")+n("fix")+n("lapse")?"今天的都確認完了，明天再來":"目前沒有要確認的";
      const text=x&&!all.length?"這裡以教材的一節為單位，這場考試選的範圍對不到教材。可以改範圍，或回衝刺直接做題。":!any?sp?"用一小回合找出哪裡不穩，答過的節就會出現在這裡。":"做過的每一節都會出現在這裡。隔天換一題還答得對，就算記住，蓋一個章。":rd.length?reason:"當天重做不算數，要隔一天。睡一覺再考，才知道記住了沒。";
      return [el("h1",{},sp?"考前補弱點":"我的實力"),this.tabs(""),x?el("p",{class:"prng"},`範圍：${x.title}`,x.free?"":el("a",{class:"lnk",href:"#/exams/"+x.id},"調整範圍"),el("button",{type:"button",class:"lnk",onclick:()=>{this.all=true;route()}},"看整學期")):sp&&!own?el("p",{class:"prng"},"還沒設考試，先看整學期",el("a",{class:"lnk",href:"#/exams/new"},"加考試日期")):sp?el("p",{class:"prng"},"整個學期",el("button",{type:"button",class:"lnk",onclick:()=>{this.all=false;route()}},"只看這場考試")):null,x?null:terms(t),news,
        el("section",{class:"pass"},el("div",{class:"pcover"},rbc(any?0:1),el("div",{},el("b",{},"記憶護照"),el("small",{},"MEMORY PASSPORT"),el("span",{},first?`${ymd(first)} 起`:"還沒啟用"))),
          el("div",{class:"pdesk"},el("p",{class:"kick"},"隔天還記得嗎"),el("h2",{class:"head"},head),el("p",{},text),
            el("div",{class:"cta"},x&&!all.length?el("a",{class:"btn pri",href:x.free?"#/":"#/exams/"+x.id},x.free?"回衝刺":"換一個範圍"):!any?el("a",{class:"btn pri",href:sp?"#/":"#/practice"},sp?"去摸底":"去做題"):rd.length?el("button",{class:"pri",type:"button",onclick:()=>this.ask(rd)},`${sp?"開始補":"開始確認"}，${nq} 題`):el("a",{class:"btn pri",href:sp?"#/":"#/learn"},sp?"回衝刺":"去讀新的"),any&&rd.length?el("span",{class:"mut"},`約 ${minutes} 分`):null),any?null:window.Cell?.quip("probe"))),
        any?fil:null,any?shelf:null,
        any?el("section",{},el("h2",{},"錯題改善紀錄"),el("p",{},bt.length?`有 ${bt.length} 題答錯過，後來在別天答對了。`:"還沒有隔天補對的題目。當天重做不算。",w?el("a",{href:"#/wrong"},`還有 ${w} 題沒補`):""),
          done.length?el("ul",{class:"wrongs fixd"},done.map(([y,q])=>el("li",{},el("div",{},el("b",{},q.stem.length>60?q.stem.slice(0,60)+"…":q.stem),el("small",{},`${md(y.from)} 答錯`+(y.miss>1?`，共錯 ${y.miss} 天`:"")+`，${md(y.to)} 起答對`)),q.r?el("a",{class:"lnk",href:"#/"+q.r[0]},"讀這節"):null))):null):null,
        el("details",{},el("summary",{},"怎樣算記住"),el("ul",{},el("li",{},"以教材的一節為單位。兩個不同的日子、兩題不同的題目都答對，就算記住。題庫只有 1 題的節，看同一題隔天還對不對。"),el("li",{},"每題每天看第一次。看完答案再做對，當天不算。同一天先對後錯，以答錯為準。"),el("li",{},"這節答錯過的題目，要改天再答對一次。記住後又答錯會改成「又忘了」，補對就恢復。"),el("li",{},"記住只代表題庫裡這幾題隔天還記得，不保證整節都會，也不預測考試分數。")))];
    },
    tabs:k=>el("div",{class:"tabs chtabs",style:"--n:2"},[["","記憶護照"],["score","成績表"]].map(([u,t])=>el("a",{class:"btn",href:"#/power"+(u&&"/"+u),"aria-current":u===k?"page":null},t)))
  });
}
