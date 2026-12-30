"use strict";
/* 小紅血球：一個沒有細胞核、陪你讀書的醫學生。
   句子在 data/lines.json（tools/lines.py 產生），每句有情境、模式、科目、語氣。
   只在自然的停頓說話：首頁、答完題的詳解後面、結算。題目、教材、詳解裡不插話 */
const TONE={0:"安靜",1:"抽象",2:"加上情勒",3:"加上毒舌"},TSAY=["不說話，只坐在那裡","自言自語，不針對你","開始讓你有點內疚","想罵就罵"];
window.Cell={
  L:null,last:0,gap:8*6e4,ok:0,bad:0,box:null,act:Date.now(),sit:Date.now(),since:9,
  /* 設定：calm、sprint 各自的強度，warm 要不要鼓勵，freq 多常出現。舊版的 S.pet 會換算過來 */
  set(){if(!S.cell){const p=S.pet;S.cell={calm:p==="off"?0:p==="g"?1:p==="q"?2:3,sprint:p==="off"?0:p==="g"?1:3,warm:p==="g",freq:"some",no:[],like:[]}}return S.cell},
  lv(){return this.set()[S.mode==="sprint"?"sprint":"calm"]},
  mad(){return S.mode==="sprint"&&this.lv()===3},
  voices(){const l=this.lv(),sp=S.mode==="sprint",v=l?["a"]:[];if(l>1)v.push("q");if(l>2)v.push(...sp?["x"]:["r"]);if(l&&this.set().warm)v.push("g");return v},
  /* 句子裡的數字都從紀錄算，條件不成立就回傳 0 */
  num(w,o){
    const h=new Date().getHours(),d=S.day[today()]||[0,0];
    switch(w){
      case"reopen":{const R=lastRun();return R?.open>=3?R.open:0}
      case"missed":return o.miss>=3?o.miss:0;case"hour":return h>=1&&h<5?h:0;case"dawn":return h>=5&&h<8?h:0;
      case"days":{const t=Math.min(...Object.values(S.exam).filter(x=>x>Date.now())),n=Math.round((midnight(t)-today())/DAY);return n>=2&&n<=14?n:0}
      case"wrongs":{const n=wrongsNow().length;return n>=20?n:0}case"today":return d[0]+d[1]>=30?d[0]+d[1]:0;case"due":{const n=S.mode==="sprint"?due().length:0;return n>=40?n:0}
      case"streak":{let n=0;for(let t=today();;t=midnight(t-DAY/2)){if(!S.day[t])break;n++}return n>=3?n:0}
      case"away":{const l=this.gone;return l>=3?Math.floor(l):0}case"stamped":{const n=Object.keys(S.pass||{}).length;return n>=5?n:0}
    }return 0;
  },
  /* 挑一句：符合情境、模式、語氣；同科目和用到真實數字的優先；最近說過的 40 句不重複 */
  pick(evs,o={}){
    const V=this.voices();if(!this.L||!V.length)return null;const C=this.set(),m=S.mode==="sprint"?"sprint":"calm",said=S.said||=[],E=[].concat(evs);
    let l=[];for(const x of this.L){const i=E.indexOf(x.e);if(i<0||!V.includes(x.v)||x.m&&x.m!==m||x.s&&!x.s.includes(o.sid)||C.no.includes(x.id))continue;const n=x.w?this.num(x.w,o):0;if(x.w&&!n)continue;
      l.push([x,(x.s?3:1)*(x.w?6:1)*(C.like.includes(x.id)?2.5:1)*(x.v==="x"?1.6:1)/(1+i),n])}
    if(!l.length)return null;const f=l.filter(x=>!said.includes(x[0].id));if(f.length)l=f;else{const old=Math.min(...l.map(x=>said.lastIndexOf(x[0].id)));l=l.filter(x=>said.lastIndexOf(x[0].id)===old)}
    let r=Math.random()*l.reduce((a,x)=>a+x[1],0);const p=l.find(x=>(r-=x[1])<=0)||l[0];S.said=[...said.filter(i=>i!==p[0].id),p[0].id].slice(-40);
    return{id:p[0].id,v:p[0].v,t:p[0].t.replaceAll("{n}",p[2])};
  },
  face(ev){return this.mad()?/^(bad3|low)$/.test(ev)?6+Math.round(Math.random()):4+Math.round(Math.random()):{no:2,low:2,bad3:2,again:2,night:1,rest:1,yes:0,high:3,ok5:3,ok10:3,retest:3,stamp:3}[ev]??0},
  /* 放在頁面裡的一句，不會浮動 */
  quip(ev,o){const s=this.pick(ev,typeof o==="object"?o:{});return s?el("p",{class:"quip"+(this.mad()?" mad":""),"data-l":s.id},rbc(this.face([].concat(ev)[0])),el("span",{},s.t)):null},
  score(p){return this.quip([p>=.85?"high":p>=.5?"mid":"low","end"])},
  busy(){return !!(document.querySelector(".exam,dialog[open],.fx")||location.hash.startsWith("#/exam/run")||document.hidden)},
  pop(ev,o={}){
    const now=Date.now();if(this.box||this.busy()||now-this.last<this.gap)return false;
    const s=this.pick(ev,o);if(!s)return false;this.last=now;
    const b=this.box=el("div",{class:"pop"+(this.mad()?" mad":"")},rbc(this.face(ev)),el("p",{role:"status"},s.t),el("button",{type:"button","aria-label":"關閉",onclick:()=>{this.gap=Math.min(this.gap*2,36e5);this.hide()}},"✕"));
    document.body.append(b);let t=setTimeout(()=>this.hide(),7e3);
    b.onpointerenter=()=>clearTimeout(t);b.onpointerleave=()=>{clearTimeout(t);t=setTimeout(()=>this.hide(),2500)};return true;
  },
  hide(){const b=this.box;if(!b)return;b.classList.add("bye");this.box=null;setTimeout(()=>b.remove(),260)},
  /* 每次作答都會呼叫，只記連對、連錯 */
  mark(ok){if(ok){this.ok++;this.bad=0}else{this.bad++;this.ok=0}},
  /* 逐題作答時站在詳解後面說一句。連對、連錯、錯題重逢、隔天答對一定說；普通題目隔幾題才說 */
  side(ok,key){
    const h=key?S.log.filter(x=>x[0]===key):[],old=h.slice(0,-1),miss=h.filter(x=>!x[2]).length,sid=key?.split("/")[0],was=old.some(x=>!x[2]),day=old.length&&midnight(old[old.length-1][1])<today();
    const ev=this.ok===5?"ok5":this.ok&&this.ok%10===0?"ok10":this.bad===3?"bad3":was&&ok&&day?"retest":was&&!ok?"again":null;
    if(!ev&&miss<3&&++this.since<(this.set().freq==="often"?1:3))return null;this.since=0;
    return this.quip(ev?[ev,ok?"yes":"no"]:ok?"yes":"no",{sid,miss:ok?0:miss});
  },
  /* 一天最多一次的提醒 */
  once(ev,o){const d=today();S.petd||={};if(S.petd[ev]===d)return false;if(!this.pop(ev,o))return false;S.petd[ev]=d;save();return true},
  tick(){
    if(document.hidden)return;const now=Date.now(),h=new Date().getHours();
    if(now-this.sit>50*6e4&&now-this.act<6e4&&this.pop("rest")){this.sit=now;return}
    if(h<5&&now-this.act<6e4)this.once("night");
  },
  wake(){const now=Date.now(),away=now-this.act;this.act=now;if(away<10*6e4)return;this.sit=now;this.ok=this.bad=0;if(away<36e5*6)setTimeout(()=>this.pop("idle"),600)},
  /* ---------- 首頁的讀書桌：動作看真實狀態 ---------- */
  pose(o){const h=new Date().getHours(),d=o.left;return d!=null&&d<=1?"exam":h<5?"night":this.gone>=3&&!o.n?"sleep":o.done?"done":S.mode==="sprint"&&due().length+wrongsNow().length>=60?"buried":lastRun()?"write":h<11&&!o.n?"coffee":"read"},
  scene(o={}){
    const d=S.day[today()]||[0,0],n=d[0]+d[1],books=Object.values(S.step).reduce((a,x)=>a+Object.values(x).filter(t=>t>=today()).length,0),t=Math.min(...Object.values(S.exam).filter(x=>x>Date.now())),left=t<1/0?Math.round((midnight(t)-today())/DAY):null,h=new Date().getHours();
    const pose=this.pose({...o,n,left}),evs=pose==="night"?["night","home"]:pose==="sleep"?["back","home"]:pose==="done"?["off","home"]:pose==="exam"?["eve","pre","home"]:left!=null&&left<=7?["pre","home","read"]:["home","read"];
    const a=Art.desk({pose,day:new Date().getDate(),n,books,left,night:h<5||h>=18}),q=el("p",{class:"qt","aria-live":"polite"}),box=el("div",{class:"scene"},a);
    const say=()=>{const s=this.pick(evs,{sid:o.sid});if(!s)return false;q.textContent=s.t;q.dataset.l=s.id;const w=a.querySelector(".who");w.classList.remove("hop");void w.getBoundingClientRect();w.classList.add("hop");return true};
    if(say())box.append(el("div",{class:"say"},q,el("p",{class:"sayb"},el("button",{type:"button",class:"lnk",onclick:()=>{say();save()}},"換一句"),el("a",{class:"lnk",href:"#/cell"},"調他的個性"))));else box.append(el("div",{class:"say"},el("a",{class:"lnk",href:"#/cell"},"讓他說話")));
    a.querySelector(".who").onclick=()=>{say();save()};return box;
  },
  /* 個性設定 */
  page(){
    const C=this.set(),box=el("div",{class:"cellset"}),by=id=>this.L?.find(x=>x.id===id);
    const draw=()=>{save();const seg=(k,t)=>el("div",{class:"fld",role:"group","aria-label":t},el("span",{},t),el("div",{class:"seg3"},[0,1,2,3].map(i=>el("button",{type:"button","aria-pressed":String(C[k]===i),onclick(){C[k]=i;draw()}},k==="sprint"&&i===3?"魔鬼教官":TONE[i]))),el("p",{class:"mut"},k==="sprint"&&C[k]===3?"很兇，會罵人。詳解永遠在前面":TSAY[C[k]]));
      const rec=[...(S.said||[])].reverse().map(by).filter(Boolean).slice(0,8),act=x=>{const lk=C.like.includes(x.id),no=C.no.includes(x.id),tg=(a,b)=>{const i=C[a].indexOf(x.id);i<0?C[a].push(x.id):C[a].splice(i,1);C[b]=C[b].filter(y=>y!==x.id);draw()};return el("li",{},el("div",{},el("b",{},x.t.replaceAll("{n}","幾"))),el("span",{},el("button",{type:"button",class:"lnk","aria-pressed":String(lk),onclick:()=>tg("like","no")},lk?"常說":"喜歡"),el("button",{type:"button",class:"lnk","aria-pressed":String(no),onclick:()=>tg("no","like")},no?"已關掉，恢復":"別再說")))};
      const was=S.mode,demo=m=>{const o=S.mode;S.mode=m;const q=this.quip(m==="sprint"?["no","yes","pre"]:["home","no","yes"]);S.mode=o;return q||el("p",{class:"mut"},"（安靜）")};
      box.replaceChildren(el("div",{class:"two"},el("section",{},seg("calm","平時的他"),demo("calm")),el("section",{},seg("sprint","衝刺的他"),demo("sprint"))),
        el("div",{class:"fld",role:"group","aria-label":"做題時多常說話"},el("span",{},"做題時多常說話"),el("div",{class:"tabs"},[["some","幾題一次"],["often","每題都說"]].map(([k,t])=>el("button",{type:"button","aria-pressed":String(C.freq===k),onclick(){C.freq=k;draw()}},t)))),
        el("label",{class:"sw"},el("input",{type:"checkbox",role:"switch",checked:!!C.warm,onchange(){C.warm=this.checked;draw()}}),el("i",{"aria-hidden":"true"}),el("span",{},"偶爾也鼓勵我")),
        el("label",{class:"sw"},el("input",{type:"checkbox",role:"switch",checked:Dress.on(),onchange(){C.wear=this.checked;draw()}}),el("i",{"aria-hidden":"true"}),el("span",{},"跟著季節和節日換造型")),
        Dress.on()?el("details",{class:"unit"},el("summary",{},el("b",{},"他的衣櫃"),el("span",{class:"mut"},"　現在："+Dress.now().t)),el("ul",{class:"closet"},Dress.all.map(o=>el("li",{},rbc(0,o),el("b",{},o.t),el("small",{},o.w))))):"",
        rec.length?el("section",{},el("h2",{},"他最近說過的"),el("ul",{class:"wrongs"},rec.map(act))):"",
        C.no.length?el("details",{class:"unit"},el("summary",{},el("b",{},`關掉的 ${C.no.length} 句`)),el("ul",{class:"wrongs"},C.no.map(by).filter(Boolean).map(act))):"",
        el("p",{class:"mut"},"他只在首頁、答完題和結算時說話。題目、教材和詳解裡不會插話。"));
    };
    draw();return [el("p",{class:"mut"},el("a",{href:"#/"},"首頁")),el("h1",{},"小紅血球的個性"),box];
  },
  async start(){
    const l=S.log[S.log.length-1]?.[1];this.gone=l?(Date.now()-l)/DAY:0;
    try{this.L=await get("data/lines.json",1)}catch{return}
    document.querySelector("footer").append(el("a",{href:"#/cell"},"小紅血球"));
    for(const e of ["pointerdown","keydown","scroll"])addEventListener(e,()=>this.wake(),{passive:true,capture:true});
    addEventListener("hashchange",()=>this.hide());setInterval(()=>this.tick(),3e4);
    const near=Object.entries(S.exam).some(([k,t])=>subject(k)&&t>Date.now()&&t-Date.now()<DAY);
    /* 首頁已經有讀書桌在說話，浮動的提醒只在其他頁出現 */
    setTimeout(()=>{if(!/^#\/.+/.test(location.hash))return;if(near)this.once("soon");else if(this.gone>3)this.once("back")},2500);
  }
};
