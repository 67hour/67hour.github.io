"use strict";
/* 沒學過也讀得下去：每章最前面的「從零開始」、課文裡點一下就看得到的名詞、最後的開放教材。資料在 data/learn.json（tools/learn.py 產生） */
const Learn=(()=>{
  let P=null,D=null,KEY=null,card=null,from=null;
  const load=()=>P||=get("data/learn.json",1).then(d=>D=d).catch(()=>{P=null;return null});
  const title=p=>{const [a,b]=p.split("/"),s=subject(a);return s?.chapters.find(c=>c.id===b)?.title};
  /* 沒讀完過的章先打開，讀完過的收起來 */
  function zero(k){
    const z=D?.zero[k];if(!z)return null;
    const pre=z.pre.filter(title);
    return el("details",{class:"zero",open:S.step[k]?.teach?null:true},el("summary",{},el("b",{},"從零開始"),el("span",{},`沒學過的話，先懂這 ${z.t.length} 件事`)),
      el("dl",{},z.t.map(([a,b])=>el("div",{},el("dt",{},a),el("dd",{},Guide.inl(b))))),
      pre.length?el("p",{class:"mut"},"這章會用到：",pre.flatMap((p,i)=>[i?"、":"",el("a",{href:"#/"+p},title(p)),S.step[p]?.teach?"（讀過了）":""])):null);
  }
  /* 名詞：同一個縮寫在不同科意思不同，先看這章，再看這科，最後才用通用的 */
  const hit=(w,k)=>{const L=D.gloss[w]||D.gloss[w.toLowerCase()];return L?.find(x=>!x[0].length||x[0].includes(k)||x[0].includes(k.split("/")[0]))};
  /* 中文名詞：第四欄是哪一章在教。每章只標第一次，教它的那章不標 */
  const ZH=/^[\u4e00-\u9fff]/;
  const build=()=>{if(KEY)return KEY;const l=Object.keys(D.gloss).flatMap(w=>/^[a-z]{4}/.test(w)?[w,w[0].toUpperCase()+w.slice(1)]:[w]).sort((a,b)=>b.length-a.length).map(s=>s.replace(/[.*+?^${}()|[\]\\]/g,"\\$&"));return KEY=new RegExp("("+l.join("|")+")","g")};
  const EDGE=/[A-Za-z0-9α-ωκ₀-₉⁰-⁹⁺⁻\-–/′]/;
  const close=()=>{if(!card)return;card.remove();card=null;from?.setAttribute("aria-expanded","false");from=null};
  function open(b,w,g){
    if(from===b){close();return}close();from=b;b.setAttribute("aria-expanded","true");
    card=el("div",{class:"glcard",role:"status"},el("b",{},w),g[1]!==w?el("span",{class:"mut"},g[1]):null,el("p",{},Guide.inl(g[2])),g[3]&&title(g[3])?el("p",{class:"mut"},"在這裡教：",el("a",{href:"#/"+g[3]},title(g[3]))):null);document.body.append(card);
    const r=b.getBoundingClientRect(),c=card.getBoundingClientRect(),W=document.documentElement.clientWidth,x=Math.max(12,Math.min(r.left+r.width/2-c.width/2,W-c.width-12)),up=r.bottom+c.height+90>innerHeight&&r.top>c.height+80;
    card.style.left=x+scrollX+"px";card.style.top=(up?r.top-c.height-8:r.bottom+8)+scrollY+"px";
  }
  addEventListener("click",e=>{if(card&&!e.target.closest?.(".gl"))close()});
  addEventListener("keydown",e=>{if(e.key==="Escape"&&card){const b=from;close();b?.focus();e.stopPropagation()}},true);
  addEventListener("hashchange",close);addEventListener("resize",close);
  const SKIP="a,button,h1,h2,h3,summary,small,dt,svg,.zero,.route,.pastqs,.secbar,.drw,.katex";
  /* 每一節裡，每個名詞只標第一次 */
  function mark(root,k){
    if(!D||!root)return;const re=build(),w=document.createTreeWalker(root,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT,{acceptNode:n=>n.nodeType===1?(n.matches("h2")?NodeFilter.FILTER_ACCEPT:n.matches(SKIP)?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_SKIP):NodeFilter.FILTER_ACCEPT});
    let seen=new Set();const jobs=[],once=new Set();
    for(let n;(n=w.nextNode());){
      if(n.nodeType===1){seen=new Set();continue}
      if(n.parentElement.closest("h2")||/^依據/.test(n.parentElement.closest("p")?.textContent||""))continue;
      const t=n.data;let out=null,at=0;re.lastIndex=0;
      for(let m;(m=re.exec(t));){const i=m.index,j=i+m[0].length;
        if(ZH.test(m[0])){const g=hit(m[0],k);if(!g||g[3]===k||once.has(g[1])||seen.has(g[1])||t[i-1]==="（"&&(at===i-1&&out||i===1&&n.previousSibling?.className==="gl"))continue;once.add(g[1]);
          (out||=[]).push(t.slice(at,i),el("button",{type:"button",class:"gl","aria-expanded":"false",onclick(e){e.stopPropagation();e.preventDefault();open(this,m[0],g)}},m[0]));at=j;continue}
        if(i&&EDGE.test(t[i-1])||j<t.length&&EDGE.test(t[j])||/第 ?$/.test(t.slice(0,i))||/^[IVX]+$/.test(m[0])&&/[A-Za-z] $/.test(t.slice(0,i))&&!t.slice(0,i).endsWith("CN ")){re.lastIndex=i+1;continue}
        const g=hit(m[0],k);if(!g||seen.has(g[1]))continue;seen.add(g[1]);
        const b=el("button",{type:"button",class:"gl","aria-expanded":"false",onclick(e){e.stopPropagation();e.preventDefault();open(this,m[0],g)}},m[0]);
        (out||=[]).push(t.slice(at,i),b);at=j}
      if(out){out.push(t.slice(at));jobs.push([n,out])}
    }
    for(const [n,o] of jobs)n.replaceWith(...o.filter(x=>x!==""));
  }
  function more(k){
    const l=D?.open[k];if(!l?.length)return null;const by={};for(const [b,t,u] of l)(by[b]||=[]).push([t,u]);
    return el("details",{class:"unit more"},el("summary",{},el("b",{},"想讀更多"),`${l.length} 篇免費的開放教材`),
      el("p",{class:"mut"},"英文，都是大學或公家機關公開的。這一章的課文是另外寫的，對不起來時先看老師的講義。"),
      Object.entries(by).map(([b,x])=>el("div",{class:"mbook"},el("p",{},el("b",{},D.books[b][0]),el("small",{},`${D.books[b][1]}．${D.books[b][2]}`)),el("ul",{},x.map(([t,u])=>el("li",{},el("a",{href:u,target:"_blank",rel:"noopener"},t)))))));
  }
  return{load,zero,mark,more,close};
})();
