"use strict";
/* 全站答對率：登入的人每題第一次、第二次作答對不對，只上傳這個，不傳選了哪個選項。
   第一次＝這個帳號從來沒做過。第二次＝之後再做到；同一輪裡剛看過答案的重做不算。
   S.att[題]：1 第一次已記、2 兩次都記了。S.attq：還沒傳出去的（斷線也不會掉） */
const Crowd=(()=>{
  const C={},MIN=5;let timer=0,busy=false,off=false;
  const on=()=>Cloud.ready&&Cloud.user&&S.crowd!==0;
  function note(key,ok,again,fresh){
    if(!on()||again||off||isMine({key}))return;const a=S.att?.[key]||0,n=fresh&&!a?1:a===1?2:0;if(!n)return;
    (S.att||={})[key]=n;(S.attq||=[]).push([key,n,ok?1:0,Cloud.user.id]);clearTimeout(timer);timer=setTimeout(send,3e3);
  }
  async function send(){
    if(busy||!on()||!S.attq?.length)return;busy=true;
    /* 換帳號時，不把上一個人的作答算到這個人 */
    const id=Cloud.user.id;S.attq=S.attq.filter(x=>x[3]===id);const l=S.attq.slice(0,200);
    try{if(l.length){await Cloud.api("/rest/v1/attempts?on_conflict=user_id,key,n",{method:"POST",headers:{Prefer:"resolution=ignore-duplicates,return=minimal"},body:JSON.stringify(l.map(([key,n,ok])=>({key,n,ok:!!ok})))});S.attq=S.attq.slice(l.length)}/* 只存本機：呼叫 save() 會讓學習紀錄的同步重新倒數 */try{localStorage.setItem("bs",JSON.stringify(S))}catch{}}catch(e){/* 留著，下次再傳 */}finally{busy=false}
    if(l.length===200&&S.attq.length&&S.attq.length%200===0)send();
  }
  /* 一章一起抓，十分鐘內不重抓 */
  const load=ch=>{const c=C[ch];if(c&&Date.now()-c.t<6e5)return c.p;const p=Cloud.api("/rest/v1/rpc/question_stats",{method:"POST",body:JSON.stringify({prefix:ch+"/"})}).then(l=>Object.fromEntries((l||[]).map(x=>[x.key,x])));C[ch]={t:Date.now(),p};p.catch(()=>{delete C[ch]});return p};
  const pc=(a,b)=>Math.round(a/b*100);
  const part=(t,n,ok)=>n?el("div",{},el("span",{},t),el("i",{class:"track","aria-hidden":"true"},el("i",{style:`width:${pc(ok,n)}%`})),el("b",{},pc(ok,n)+"%"),el("small",{},n+" 人")):el("div",{class:"few"},el("span",{},t),el("small",{},`還不到 ${MIN} 人，先不顯示`));
  /* 作答後才出現，先看到會變成提示 */
  function line(x){
    if(!Cloud.ready||S.crowd===0||isMine(x))return null;
    if(!Cloud.user)return el("p",{class:"mut crowd0"},el("a",{href:"#/account"},"登入"),"後可以看這題全站的答對率。");
    const box=el("div",{class:"crowd",role:"group","aria-label":"全站答對率"},el("p",{class:"mut"},"全站答對率讀取中…"));
    const go=()=>load(x.key.split("/").slice(0,2).join("/")).then(m=>{const r=m[x.key];box.replaceChildren(...(r?[el("h4",{},"全站答對率"),part("第一次作答",r.n1,r.ok1),part("第二次作答",r.n2,r.ok2)]:[el("p",{class:"mut"},`全站答對率：做過這題的人還不到 ${MIN} 人，先不顯示。`)]))}).catch(()=>box.replaceChildren(el("p",{class:"mut"},"全站答對率讀不到。"),el("button",{type:"button",class:"lnk",onclick(){box.replaceChildren(el("p",{class:"mut"},"讀取中…"));go()}},"再試一次")));
    go();return box;
  }
  /* 考題分析頁：全站第一次最多人答錯的題目 */
  async function hard(s){
    if(!Cloud.ready||S.crowd===0)return null;if(!Cloud.user)return el("p",{class:"mut"},el("a",{href:"#/account"},"登入"),"後可以看全站最多人答錯的題目。");
    try{const l=(await Promise.all(chapters(s).filter(c=>c.ready&&!c.nat).map(c=>load(s.id+"/"+c.id)))).flatMap(m=>Object.values(m)).filter(r=>r.n1).sort((a,b)=>a.ok1/a.n1-b.ok1/b.n1||b.n1-a.n1).slice(0,10),q=[];for(const r of l){const x=await find(r.key).catch(()=>null);x&&q.push([x,r])}
      return el("section",{},el("h2",{},"全站最多人第一次答錯"),q.length?el("ol",{class:"exlist crowdl"},q.map(([x,r])=>el("li",{},el("b",{},(z=>z.length>90?z.slice(0,90).replace(/\s\S*$/,"")+"…":z)(String(ver(x,0)[0]?.textContent??ver(x,0)[0]??x.stem))),el("small",{},`第一次 ${pc(r.ok1,r.n1)}% 答對（${r.n1} 人）`+(r.n2?`，第二次 ${pc(r.ok2,r.n2)}%（${r.n2} 人）`:""))))):el("p",{class:"mut"},`還沒有題目累積到 ${MIN} 人作答。`),q.length?el("button",{type:"button",onclick:()=>goRun(q.map(([x])=>({q:x})),{title:"最多人答錯",back:["#/analysis/"+s.id,"回考題分析"]})},`做這 ${q.length} 題`):null)}
    catch{return el("p",{class:"mut"},"全站答對率讀不到，等一下再打開這一頁。")}
  }
  /* 帳號頁的開關：關掉就不再上傳，也可以把以前傳的刪掉 */
  function sw(){const say=el("span",{class:"mut",role:"status"}),box=el("section",{},el("h2",{},"全站答對率"));const draw=()=>{const a=S.crowd!==0;box.replaceChildren(el("h2",{},"全站答對率"),el("p",{},a?"你每題第一次和第二次作答的對錯，會不具名合計給登入的人看。不到 5 人不顯示，別人看不到你答對還是答錯。":"已經關掉。你的作答不會再加入合計，你也看不到全站答對率。"),el("div",{class:"tabs"},el("button",{type:"button",onclick(){S.crowd=a?0:1;save();draw()}},a?"不參加":"重新參加"),a?null:el("button",{type:"button",onclick:async e=>{e.target.disabled=true;try{await Cloud.api("/rest/v1/attempts?user_id=eq."+Cloud.user.id,{method:"DELETE",headers:{Prefer:"return=minimal"}});S.attq=[];save();say.textContent="以前傳的都刪掉了。"}catch{e.target.disabled=false;say.textContent="沒有刪成功，等一下再試。"}}},"刪掉以前傳的")),say)};draw();return box}
  addEventListener("online",send);
  return{note,send,line,hard,sw,quiet:f=>{off=true;try{f()}finally{off=false}}};
})();
