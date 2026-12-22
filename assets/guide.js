/* 圖解課、考點卡、容易記反：資料在 data/<科目>/guide.json */
window.Guide=(()=>{
  const memo={},bold=t=>{const d=el("span");String(t).split(/\*\*(.+?)\*\*/).forEach((x,i)=>x&&d.append(i%2?el("b",{},x):x));return d};
  const load=s=>s.guide?memo[s.id]||=get("data/"+s.id+"/guide.json",1).catch(e=>{delete memo[s.id];throw e}):null;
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
  const card=(s,k)=>el("details",{class:"unit know"},el("summary",{},el("b",{},k.t),k.hot?el("small",{class:"k r"},k.who==="chung"?"說過會考":"期末考過"):null),
    el("h4",{},"考什麼"),el("ul",{class:"asked"},k.test.map(t=>el("li",{},el("span",{class:"k"},t[0])," ",t[1],t[2]?el("b",{class:"a"},(t[3]?"要選的（錯的或例外）：":"答：")+t[2]):null))),
    el("h4",{},"為什麼"),el("ol",{},k.w.map(x=>el("li",{},bold(x)))),
    k.b?el("div",{class:"tw md",tabindex:"0",role:"region","aria-label":"表格，可左右捲動"},el("table",{},el("thead",{},el("tr",{},k.b[0].map(c=>el("th",{scope:"col"},bold(c))))),el("tbody",{},k.b.slice(1).map(r=>el("tr",{},r.map(c=>el("td",{},bold(c)))))))):null,
    el("p",{class:"trap"},el("b",{},"易錯　"),bold(k.x)),k.m?el("p",{class:"tip"},el("b",{},"記法　"),bold(k.m)):null,
    el("div",{class:"tabs"},el("a",{class:"btn",href:`#/point/${s.id}/${k.id}`},"練這個考點"),el("a",{class:"btn",href:`#/guide/${s.id}/${k.l}`},`看圖解第 ${k.l} 課`)));
  const fixes=l=>l.length?el("section",{},el("h2",{},"容易記反"),el("ul",{class:"fixes"},l.map(x=>el("li",{},el("b",{},x.h),el("p",{class:"mut"},"常記成："+x.a),el("p",{},"正確："+x.b),el("p",{class:"a"},"考試："+x.e))))):null;
  const cards=(s,l)=>l.length?el("div",{},l.map(k=>card(s,k))):null;
  return {load,fig,lesson,cards,fixes};
})();
