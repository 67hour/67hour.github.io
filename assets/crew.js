"use strict";
/* 身分、題目修正、回報。真正的權限由資料庫的 RLS 決定，這裡只負責畫面 */
const ROLE={owner:"擁有者",editor:"協作者",user:"一般使用者"};
window.Crew={
  fix:{},
  get role(){return Cloud.user?Cloud.role||"user":null},
  get staff(){return this.role==="owner"||this.role==="editor"},
  /* 開站時抓題目修正，最多等 1.5 秒，抓不到就用上次存的 */
  async start(){
    try{this.set(JSON.parse(localStorage.getItem("bs-fix")||"[]"))}catch{}
    if(!Cloud.ready)return;
    const p=Cloud.open("/rest/v1/fixes?select=id,key,patch,at&order=id.asc&limit=5000").then(l=>{this.set(l);try{localStorage.setItem("bs-fix",JSON.stringify(l))}catch{}}).catch(()=>{});
    await Promise.race([p,new Promise(r=>setTimeout(r,1500))]);
  },
  set(l){this.fix={};for(const x of l)this.fix[x.key]=x},
  F:["stem","options","answer","explain","note","zh","ozh"],
  apply(q){
    q.raw||=Object.fromEntries(this.F.map(k=>[k,q[k]]));Object.assign(q,q.raw);delete q.fixed;
    const x=this.fix[q.key],p=x?.patch;
    if(p){const n=(p.options||q.options||[]).length,s=v=>typeof v==="string",a=v=>Array.isArray(v)&&v.length===n&&v.every(s);
      for(const k of ["stem","explain","note","zh"])if(s(p[k]))q[k]=p[k];
      if(p.options&&a(p.options)&&(p.options.length===q.raw.options?.length))q.options=p.options;if(p.ozh&&a(p.ozh))q.ozh=p.ozh;
      if(Array.isArray(p.answer)&&p.answer.length&&p.answer.every(i=>Number.isInteger(i)&&i>=0&&i<n))q.answer=p.answer;
      q.fixed=x.at}
    q.ans=[].concat(q.answer??[]);return q;
  },
  /* 每題詳解下面的小工具 */
  tools(x,label="回報這題"){
    const box=el("div",{class:"qtool"});if(x.fixed)box.append(el("span",{class:"mut"},"協作者 "+new Date(x.fixed).toLocaleDateString("zh-TW")+" 修正過"));
    if(this.staff)box.append(el("button",{type:"button",class:"lnk",onclick:()=>this.edit(x)},"修改這題"));
    if(!Cloud.ready||!Cloud.user)box.append(el("a",{class:"rep",target:"_blank",rel:"noopener",href:"https://github.com/67hour/67hour.github.io/issues/new?title="+encodeURIComponent((x.key.endsWith("~page")?"內容回報 ":"題目回報 ")+x.key)+"&body="+encodeURIComponent("編號："+x.key+"\n問題類型（醫學內容、答案、題目、翻譯、圖片、和老師教的不同、來源、排版、其他）：\n哪裡有問題：\n正確的應該是，根據什麼：\n")},label));
    else if(this.role==="user"){const b=el("button",{type:"button",class:"lnk",onclick:()=>{const t=el("input",{type:"text",maxlength:500,placeholder:"哪裡有問題？","aria-label":"回報內容",onkeydown:e=>{e.stopPropagation();if(e.key==="Enter"){e.preventDefault();s.click()}}}),ty=el("select",{"aria-label":"哪一種問題"},["醫學內容有誤","答案有誤","題目不清楚","翻譯問題","圖片有誤","和老師教的不同","來源有誤","排版跑掉","其他"].map(z=>el("option",{},z))),s=el("button",{type:"button",onclick:async()=>{const w=t.value.trim(),v=w.length<2?w:`【${ty.value}】${w}`.slice(0,500);if(v.length<2)return t.focus();s.disabled=true;try{await Cloud.api("/rest/v1/reports",{method:"POST",headers:{Prefer:"return=minimal"},body:JSON.stringify({key:x.key,note:v})});f.replaceWith(el("span",{class:"mut",role:"status"},"收到，協作者會看。"))}catch(e){s.disabled=false;t.setCustomValidity("");f.append(el("span",{class:"mut",role:"alert"},"送不出去，等一下再試。"))}}},"送出"),f=el("span",{class:"repf"},ty,t,s);b.replaceWith(f);t.focus()}},label);box.append(b)}
    return box;
  },
  edit(x,done){
    const ta=(v,r,l)=>{const t=el("textarea",{rows:r,"aria-label":l});t.value=v||"";return t},stem=ta(x.stem,3,"題目"),zh=ta(x.zh,2,"中文翻譯"),ex=ta(x.explain,5,"詳解"),nt=ta(x.note,2,"備註"),
      ops=(x.options||[]).map((o,i)=>[el("input",{type:"checkbox",checked:x.ans.includes(i),"aria-label":`${"ABCDEFGH"[i]} 是正解`}),ta(o,1,`選項 ${"ABCDEFGH"[i]}`)]),msg=el("p",{class:"msg",role:"alert"});
    const d=el("dialog",{class:"edit"},el("h2",{},"修改這題"),el("p",{class:"mut"},x.key+"。儲存後所有人下次打開網站就會看到。"),
      el("label",{},"題目",stem),el("label",{},"中文翻譯",zh),ops.length?el("fieldset",{},el("legend",{},"選項（打勾的是正解）"),ops.map(([c,t],i)=>el("div",{class:"eo"},c,el("b",{},"ABCDEFGH"[i]),t))):"",el("label",{},"詳解（**粗體**）",ex),el("label",{},"備註",nt),msg,
      el("div",{class:"tabs"},el("button",{type:"button",class:"pri",onclick:async e=>{
        const p={},r=x.raw||x,put=(k,v,o)=>{if(JSON.stringify(v)!==JSON.stringify(o))p[k]=v};
        put("stem",stem.value.trim(),r.stem);put("zh",zh.value.trim(),r.zh||"");put("explain",ex.value.trim(),r.explain||"");put("note",nt.value.trim(),r.note||"");
        if(ops.length){const o=ops.map(([,t])=>t.value.trim()),a=ops.flatMap(([c],i)=>c.checked?[i]:[]);if(!a.length){msg.textContent="至少勾一個正解。";return}if(o.some(v=>!v)||new Set(o).size!==o.length){msg.textContent="選項不能空白或重複。";return}put("options",o,r.options);put("answer",a,[].concat(r.answer??[]))}
        if(!p.stem&&"stem" in p){msg.textContent="題目不能空白。";return}
        e.target.disabled=true;try{await Cloud.api("/rest/v1/fixes",{method:"POST",headers:{Prefer:"return=minimal"},body:JSON.stringify({key:x.key,patch:p})});this.fix[x.key]={key:x.key,patch:p,at:new Date().toISOString()};this.apply(x);d.close();done?.()}catch(er){e.target.disabled=false;msg.textContent=er.status===403||er.code==="42501"?"你的帳號沒有修改權限。":"沒有存成功："+er.message}}},"儲存"),el("button",{type:"button",onclick:()=>d.close()},"取消")));
    d.addEventListener("keydown",e=>e.stopPropagation());d.onclose=()=>d.remove();document.body.append(d);d.showModal();
  },
  async page(){
    if(!Cloud.user)return [el("h1",{},"管理"),el("a",{class:"btn",href:"#/account"},"先登入")];await Cloud.me();
    if(!this.staff)return [el("h1",{},"管理"),el("p",{},"這一頁只給協作者和擁有者。")];
    const own=this.role==="owner",[rs,fs,ps]=await Promise.all([Cloud.api("/rest/v1/reports?select=id,key,note,at,done&done=is.false&order=id.desc&limit=100"),Cloud.api("/rest/v1/fixes?select=id,key,patch,at&order=id.desc&limit=50"),own?Cloud.api("/rest/v1/profiles?select=id,email,name,role,created_at&order=created_at.asc&limit=500"):[]]);
    const date=t=>new Date(t).toLocaleDateString("zh-TW"),q=async k=>{const [s,c]=k.split("/");return (await chapter(s,c)).all.find(x=>x.key===k)};
    const row=(k,...c)=>{const li=el("li",{},el("p",{class:"mut"},k),...c);q(k).then(x=>{if(x){li.firstChild.textContent=x.stem.slice(0,70);li.append(el("button",{type:"button",class:"lnk",onclick:()=>this.edit(x)},"打開修改"))}}).catch(()=>{});return li};
    const out=[el("h1",{},"管理"),el("p",{},"你的身分：",el("b",{},ROLE[this.role])),el("section",{},el("h2",{},`待處理的回報（${rs.length}）`),rs.length?el("ul",{class:"adm"},rs.map(r=>{const li=row(r.key,el("p",{},r.note),el("button",{type:"button",class:"lnk",onclick:async()=>{await Cloud.api("/rest/v1/reports?id=eq."+r.id,{method:"PATCH",headers:{Prefer:"return=minimal"},body:'{"done":true}'});li.remove()}},"處理好了"));return li})):el("p",{class:"mut"},"目前沒有。")),
      el("section",{},el("h2",{},"最近的修改"),fs.length?el("ul",{class:"adm"},fs.map(f=>{const N={stem:"題目",options:"選項",answer:"答案",explain:"詳解",note:"備註",zh:"翻譯",ozh:"選項翻譯"},li=row(f.key,el("p",{},date(f.at)+"："+(Object.keys(f.patch).map(k=>N[k]||k).join("、")||"還原成原版")),own?el("button",{type:"button",class:"lnk",onclick:async e=>{const b=e.target;if(b.dataset.ok!=="1"){b.dataset.ok="1";b.textContent="再按一次撤回";return}await Cloud.api("/rest/v1/fixes?id=eq."+f.id,{method:"DELETE"});li.remove()}},"撤回這次修改"):"");return li})):el("p",{class:"mut"},"還沒有人改過題目。"))];
    if(own){const msg=el("p",{class:"msg",role:"status"});out.push(el("section",{},el("h2",{},`成員（${ps.length}）`),el("p",{class:"mut"},"對方要先登入過一次才會出現在這裡。"),el("ul",{class:"adm mem"},ps.map(p=>el("li",{},el("span",{},el("b",{},p.name||p.email||"（沒有名字）"),el("span",{class:"mut"},p.name?p.email:"")),p.role==="owner"?el("span",{},ROLE.owner):el("select",{"aria-label":(p.email||"")+" 的身分",onchange:async e=>{const v=e.target.value;try{await Cloud.api("/rest/v1/profiles?id=eq."+p.id,{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify({role:v})});msg.textContent=`${p.name||p.email} 現在是${ROLE[v]}。`;p.role=v}catch{e.target.value=p.role;msg.textContent="沒有改成功。"}}},["user","editor"].map(r=>el("option",{value:r,selected:r===p.role},ROLE[r])))))),msg))}
    return out;
  }
};
