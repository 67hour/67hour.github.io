"use strict";
/* 實力系統：知識入境處、記憶護照、錯題改善紀錄。全部從逐次作答紀錄 S.log 算出來，不另外存分數。
   judge 只有計算，可以單獨測試 */
const Pass=(()=>{
  const DAY=864e5,mid=t=>{const d=new Date(t);d.setHours(0,0,0,0);return d.getTime()};
  /* 一節的狀態。h：[題號, 時間, 對錯] 照時間排；n：這節有幾題。
     只看「每題每天的第一次」，同一天看過答案再做對不算。
     in 入境：兩個不同的日子、不同的題目都答對，而且錯過的題目改天都補對了
     wait 候審：答對過，還沒隔天確認　fix 補件：有題目還錯著　lapse 失效：入境之後又答錯　none 沒測過 */
  function judge(h,n,old){
    if(!h.length)return{st:old?"in":"none",at:old||null,bad:[],last:null};
    const seen=new Set(),last={},days=new Set(),keys=new Set();let at=old||null,lost=false,end=0;
    for(const [k,t,ok] of h){const d=mid(t);if(seen.has(k+d))continue;seen.add(k+d);end=t;last[k]=[ok,d];if(ok){days.add(d);keys.add(k)}
      const bad=Object.values(last).some(x=>!x[0]);if(!bad&&days.size>=2&&keys.size>=Math.min(2,n)){at||=t;lost=false}else if(bad&&at)lost=true}
    const bad=Object.keys(last).filter(k=>!last[k][0]);
    return{st:at?lost?"lapse":"in":bad.length?"fix":"wait",at,bad,last:end,right:Object.keys(last).filter(k=>last[k][0]),day:mid(end),due:Object.values(last).every(x=>x[1]<mid(Date.now()))};
  }
  const hist=log=>{const m={};for(const e of log)(m[e[0]]||=[]).push(e);return m};
  const of=(qs,H,k)=>judge(qs.flatMap(q=>H[q.key]||[]).sort((a,b)=>a[1]-b[1]),qs.length,window.S0?.()?.pass?.[k]);
  /* 錯題改善：第一次答錯，後來在別天第一次就答對 */
  function better(log){const H=hist(log),o=[];for(const [k,h] of Object.entries(H)){const seen=new Set(),f=[];for(const e of h){const d=mid(e[1]);if(!seen.has(d)){seen.add(d);f.push(e)}}const w=f.findIndex(e=>!e[2]),l=f[f.length-1];if(w>=0&&l[2]&&l!==f[w])o.push({k,from:f[w][1],to:f.slice(w).find((e,i,a)=>e[2]&&a.slice(i).every(x=>x[2]))[1],miss:f.filter(e=>!e[2]).length})}return o.sort((a,b)=>b.to-a.to)}
  return{judge,hist,of,better,mid};
})();
if(typeof module!=="undefined")module.exports=Pass;
if(typeof window!=="undefined"){
  window.S0=()=>S;
  Object.assign(Pass,{
    NAME:{in:"已入境",wait:"候審",fix:"要補件",lapse:"簽證失效",none:"還沒申請"},
    async units(list){const H=this.hist(S.log),out=[];let ch=0;
      for(const s of list){const cs=chapters(s).filter(c=>c.ready&&!c.nat);await warm(s,cs);for(const c of cs)for(const x of secStats((await chapter(s.id,c.id)).qs)){const j=this.of(x.qs,H,x.k);if(j.st==="in"&&!S.pass?.[x.k]){(S.pass||={})[x.k]=j.at;ch=1}out.push({...x,...j,s,c})}}
      if(ch)save();return out},
    /* 今天可以審查的：候審或補件，而且上次作答不是今天 */
    ready:l=>l.filter(u=>["wait","fix","lapse"].includes(u.st)&&u.due).sort((a,b)=>(b.st!=="wait")-(a.st!=="wait")||b.past-a.past),
    /* 補件考錯過的那一題，候審換一題沒做過的 */
    ask(l,n=10){const it=[];for(const u of l){if(it.length>=n)break;if(u.bad.length)u.bad.slice(0,2).forEach(k=>{const q=u.qs.find(q=>q.key===k);q&&it.length<n&&it.push({q})});else{const q=byNeed(u.qs.filter(q=>!u.right.includes(q.key)))[0]||shuffle(u.qs)[0];it.push({q})}}
      goRun(it,{title:"入境審查",note:"隔了一天再考。這次第一次就答對，才算數。",back:["#/power","回護照"]})},
    stamp(u){
      const d=new Date(u.at||0),h=[...u.k].reduce((a,c)=>(a*31+c.charCodeAt(0))%997,7),r=h%11-5,ok=u.st==="in",f=t=>{const x=new Date(t);return `${x.getMonth()+1}/${x.getDate()}`};
      const b=el("button",{type:"button",class:"stamp "+u.st,style:`--r:${r}deg`,"aria-label":`${u.t}，${this.NAME[u.st]}`,onclick:()=>open()},el("b",{},u.t),el("small",{},ok||u.st==="lapse"?`${d.getFullYear()}.${pad2(d.getMonth()+1)}.${pad2(d.getDate())} ${ok?"入境":"失效"}`:this.NAME[u.st]));
      const open=()=>{const g=el("dialog",{class:"visa"}),H=this.hist(S.log),l=u.qs.flatMap(q=>(H[q.key]||[]).map(e=>[e,q])).sort((a,b)=>a[0][1]-b[0][1]).slice(-12),seen=new Set();
        g.append(el("p",{class:"kick"},u.s.title+"．"+u.c.title),el("h2",{},u.t),el("p",{},{in:"不同天、用不同題目都答對了，錯過的也補回來了。",wait:"答對過，但還沒隔一天確認。",fix:`有 ${u.bad.length} 題最近答錯，改天要再答對一次。`,lapse:`入境之後又答錯 ${u.bad.length} 題，補對就恢復。`}[u.st]),
          el("ol",{class:"trail"},l.map(([e,q])=>{const k=e[0]+this.mid(e[1]),re=seen.has(k);seen.add(k);return el("li",{class:e[2]?"ok":"no"},el("b",{},f(e[1])),el("span",{},e[2]?"答對":"答錯",re?"（當天重做，不算）":""),el("small",{},q.stem.slice(0,34)+(q.stem.length>34?"…":"")))})),
          el("div",{class:"cta"},el("a",{class:"btn pri",href:"#/"+u.k,onclick:()=>g.close()},"讀這節"),el("a",{class:"btn",href:"#/sec/"+u.k,onclick:()=>g.close()},"練這節"),el("button",{type:"button",class:"lnk",onclick:()=>g.close()},"關閉")));
        g.onclose=()=>g.remove();g.onclick=e=>{if(e.target===g)g.close()};document.body.append(g);g.showModal()};return b},
    async page(){
      const t=S.term||IX.now,all=await this.units(IX.subjects.filter(s=>s.term===t)),n=k=>all.filter(u=>u.st===k).length,rd=this.ready(all),bt=this.better(S.log).slice(0,400),first=S.log[0]?.[1],d=first&&new Date(first),any=all.some(u=>u.st!=="none"),w=wrongs().length;
      const done=[];for(const x of bt){if(done.length>=6)break;const q=await find(x.k).catch(()=>null);if(q&&usable(q))done.push([x,q])}
      const f=x=>{const m=new Date(x);return `${m.getMonth()+1}/${m.getDate()}`},by=IX.subjects.filter(s=>s.term===t).map(s=>[s,all.filter(u=>u.s===s)]).filter(x=>x[1].length);
      return [el("h1",{},"我的實力"),this.tabs(""),terms(t),
        el("section",{class:"pass"},el("div",{class:"pcover"},rbc(any?0:1),el("div",{},el("b",{},"記憶護照"),el("small",{},"MEMORY PASSPORT"),el("span",{},d?`${d.getFullYear()}.${pad2(d.getMonth()+1)}.${pad2(d.getDate())} 起`:"還沒啟用"))),
          el("div",{class:"pdesk"},el("p",{class:"kick"},"知識入境處"),el("h2",{class:"head"},!any?"先做 10 題，送出第一批申請":rd.length?`今天可以審查 ${rd.length} 節`:n("wait")+n("fix")+n("lapse")?"今天的都審完了，明天再來":"目前沒有等待審查的"),
            el("p",{},!any?"做過的每一節都會來這裡申請入境。隔天換一題還答得對，就蓋章。":rd.length?`最前面是「${rd[0].t}」，${{wait:"上次答對，今天換一題確認",fix:"上次答錯，今天補件",lapse:"入境後又答錯，今天補件"}[rd[0].st]}。`:"當天重做不算數，要隔一天。睡一覺再考，才知道記住了沒。"),
            el("div",{class:"cta"},!any?el("a",{class:"btn pri",href:"#/practice"},"去做題"):rd.length?el("button",{class:"pri",type:"button",onclick:()=>this.ask(rd)},`開始審查，${Math.min(10,rd.reduce((a,u)=>a+Math.max(1,Math.min(2,u.bad.length)),0))} 題`):el("a",{class:"btn pri",href:"#/"},"去讀新的")),any?null:window.Cell?.quip("probe"))),
        any?el("dl",{class:"pnum"},[["in","隔天也答對"],["wait","等隔天確認"],["fix","有題目還錯著"],["lapse","入境後又答錯"],["none","還沒測"]].map(([k,x])=>el("div",{class:k},el("dt",{},this.NAME[k]),el("dd",{},""+n(k)),el("small",{},x)))):null,
        ...by.filter(x=>x[1].some(u=>u.st!=="none")).map(([s,l])=>{const o={in:0,lapse:1,fix:2,wait:3},v=l.filter(u=>u.st!=="none").sort((a,b)=>o[a.st]-o[b.st]||(b.at||0)-(a.at||0)),box=el("div",{class:"stamps"}),show=m=>box.replaceChildren(...v.slice(0,m).map(u=>this.stamp(u)),v.length>m?el("button",{type:"button",class:"lnk",onclick:()=>show(999)},`再看 ${v.length-m} 節`):"");show(12);
          return el("section",{class:"visas",style:`--sub:${Art.color(s.id)}`},el("div",{class:"vhd"},Art.sub(s.id)||"",el("h2",{},el("a",{href:"#/"+s.id},s.title)),el("span",{class:"mut"},`${l.filter(u=>u.st==="in").length} / ${l.length} 節入境`)),box)}),
        any?el("section",{},el("h2",{},"錯題改善紀錄"),el("p",{},bt.length?`有 ${bt.length} 題第一次答錯，後來在別天答對了。`:"還沒有隔天補對的題目。當天重做不算。",w?el("a",{href:"#/wrong"},`還有 ${w} 題沒補`):""),
          done.length?el("ul",{class:"wrongs fixd"},done.map(([x,q])=>el("li",{},el("div",{},el("b",{},q.stem.length>60?q.stem.slice(0,60)+"…":q.stem),el("small",{},`${f(x.from)} 答錯`+(x.miss>1?`，共錯 ${x.miss} 天`:"")+`，${f(x.to)} 起答對`)),q.r?el("a",{class:"lnk",href:"#/"+q.r[0]},"讀這節"):null))):null):null,
        el("details",{},el("summary",{},"怎麼算入境"),el("ul",{},el("li",{},"以教材的一節為單位。兩個不同的日子、兩題不同的題目都答對，就入境。"),el("li",{},"每題每天只看第一次。看完答案再做對，當天不算。"),el("li",{},"這節答錯過的題目，要改天再答對一次。入境後又答錯，簽證失效，補對就恢復。"),el("li",{},"入境只代表題庫裡這幾題隔天還記得，不保證整節都會，也不預測考試分數。")))];
    },
    tabs:k=>el("div",{class:"tabs chtabs",style:"--n:2"},[["","記憶護照"],["score","成績表"]].map(([u,t])=>el("a",{class:"btn",href:"#/power"+(u&&"/"+u),"aria-current":u===k?"page":null},t)))
  });
}
