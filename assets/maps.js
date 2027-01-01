"use strict";
/* 知識地圖：一個病，從正常構造一路串到治療。資料在 data/maps.json（tools/maps.txt → tools/maps.py 產生） */
const Maps=(()=>{
  const STAGE=[["正常","本來怎麼運作"],["壞掉","哪裡出了問題"],["表現","病人會怎樣"],["檢查","怎麼確定"],["治療","怎麼處理"]];
  let D=null,P=null;
  const load=()=>P||=get("data/maps.json",1).then(d=>D=d).catch(e=>{P=null;throw e});
  const ch=k=>{const [a,b]=k.split("/"),s=subject(a);return [s,s?.chapters.find(c=>c.id===b)]};
  const read=k=>!!S.step[k]?.teach,chs=m=>[...new Set(m.n.map(x=>x[1]))],subs=m=>new Set(m.n.map(x=>x[1].split("/")[0])).size;
  const link=m=>el("a",{class:"btn",href:"#/maps/"+m.id},m.t);
  async function list(){
    await load();const sys=[...new Set(D.maps.map(m=>m.sys))];
    return [el("p",{class:"mut"},el("a",{href:"#/learn"},"學習")),el("h1",{},"知識地圖"),el("p",{},"一個病用到的知識散在很多科。這裡把它串成一條線：本來怎麼運作、哪裡壞掉、病人會怎樣、怎麼確定、怎麼治療。"),
      ...sys.map(y=>el("section",{},el("h2",{},y),el("ul",{class:"mplist"},D.maps.filter(m=>m.sys===y).map(m=>{const c=chs(m),r=c.filter(read).length;
        return el("li",{},el("a",{href:"#/maps/"+m.id},el("b",{},m.t),el("span",{},m.en),el("small",{},`${subs(m)} 科・${m.q.length} 題`+(r?`・讀過 ${r} / ${c.length} 章`:""))))}))))];
  }
  /* 題目分散在各章，按了才載入 */
  async function quiz(m,n,b){
    const old=b.textContent;b.disabled=true;b.textContent="找題目…";
    try{const by={};for(const k of m.q){const a=k.split("/");(by[a.slice(0,2).join("/")]||=new Set).add(k)}
      const l=(await Promise.all(Object.entries(by).map(async([k,v])=>{const [a,c]=k.split("/");return (await chapter(a,c)).qs.filter(q=>v.has(q.key))}))).flat();
      goRun(byNeed(l).slice(0,n).map(q=>({q})),{title:"知識地圖："+m.t,back:["#/maps/"+m.id,"回知識地圖"]})}
    catch(e){b.disabled=false;b.textContent=old;b.after(el("p",{class:"msg err"},"題目載入失敗："+e.message+"。請確認網路後再按一次。"))}
  }
  async function page(id){
    await load();const m=D.maps.find(x=>x.id===id);if(!m)return V.none();
    const nat=m.q.filter(k=>k.startsWith("nat-1/")).length,box=el("ol",{class:"mpath"},STAGE.map(([t,d],i)=>{const l=m.n.filter(x=>x[0]===i);return l.length?el("li",{},el("div",{class:"mst"},el("b",{},t),el("span",{},d)),el("ul",{},l.map(([,k,n,x,h])=>{const [s,c]=ch(k),say=el("p",{},Guide.inl(x)),see=el("button",{type:"button",class:"msee",onclick(){li.classList.add("up");say.tabIndex=-1;say.focus({preventScroll:true});keep()}},"想好了，掀開"),
      li=el("li",{style:`--sub:${Art.color(s.id)}`},say,see,el("a",{href:`#/${k}/s${n}`},el("small",{},s.title),el("span",{},`${c.title}：${h}`),read(k)?el("i",{},"讀過了"):null));return li}))):null}));
    const hide=el("button",{type:"button","aria-pressed":"false",onclick(){const on=box.classList.toggle("hid");box.querySelectorAll(".up").forEach(x=>x.classList.remove("up"));this.setAttribute("aria-pressed",String(on));this.textContent=on?"全部打開":"遮住，自己說一遍";keep()}},"遮住，自己說一遍");
    /* 遮住和掀開了哪幾句，記在這一筆瀏覽紀錄上：點去課文再按上一頁還在，另外打開的地圖重新開始 */
    const all=()=>[...box.querySelectorAll("li li")],keep=()=>{const up=all().flatMap((x,i)=>x.classList.contains("up")?[i]:[]);history.replaceState({...history.state,map:box.classList.contains("hid")?[id,up]:null},"")},was=history.state?.map;
    if(was?.[0]===id){box.classList.add("hid");hide.setAttribute("aria-pressed","true");hide.textContent="全部打開";all().forEach((x,i)=>was[1].includes(i)&&x.classList.add("up"))}
    const go=n=>el("button",{type:"button",class:n===10?"pri":null,onclick(){quiz(m,n,this)}},`練 ${n} 題`),N=m.q.length,rel=m.rel.map(x=>D.maps.find(y=>y.id===x)).filter(Boolean);
    return [el("p",{class:"mut"},el("a",{href:"#/maps"},"知識地圖"),"・"+m.sys),el("h1",{},m.t),el("p",{class:"mut mpen"},m.en),el("p",{class:"mstory"},m.story),el("div",{class:"tabs"},hide),box,
      el("h2",{},"考這個主題"),el("p",{},`從各科找到 ${N} 題`+(nat?`，其中國考 ${nat} 題`:"")+"。題目是用關鍵字找的，少數可能只是提到。"),el("div",{class:"tabs"},go(Math.min(10,N)),N>=20?go(20):null),
      rel.length?el("h2",{},"常一起考"):null,rel.length?el("div",{class:"tabs"},rel.map(link)):null,
      el("p",{class:"mut src"},"由 AI 整理各章內容寫成，還沒有老師或醫師審過。用藥和診斷標準會更新，臨床以最新指引為準。")];
  }
  /* 課文最後：這一章出現在哪些地圖 */
  async function foot(k){await load().catch(()=>{});const l=(D?.ch[k]||[]).map(i=>D.maps.find(m=>m.id===i));return l.length?el("section",{class:"mpfoot"},el("h2",{},"這一章用在哪些病"),el("p",{class:"mut"},"打開知識地圖，看它怎麼接到其他科。"),el("div",{class:"tabs"},l.map(link))):null}
  return{list,page,foot,load,get all(){return D?.maps||[]}};
})();
