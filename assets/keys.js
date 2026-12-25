/* 快捷鍵。答題的 A–G、1–7 由題目自己處理，這裡管換頁、課文和說明 */
const Keys=(()=>{
  const L={
    "做題時":[[["1","–","7"],"選答案（或按 A–G）"],[["Enter"],"下一題；多選題是確認"],[["→"],"下一題"],[["S"],"收藏這題"],[["T"],"換題目語言"],[["空白鍵"],"翻卡"],[["Esc"],"離開，回到剛才讀的地方"]],
    "讀課文時":[[["Enter"],"下一節，讀完就到下一章"],[["J"],"下一節"],[["K"],"上一節"],[["G"],"練現在這一節"],[["1","–","3"],"切換讀、背、練；再按一次換下一頁"],[["["],"上一章"],[["]"],"下一章"]],
    "模擬考":[[["1","–","4"],"選答案"],[["←"],"上一題"],[["Enter","→"],"下一題"],[["F"],"標記待檢查"]],
    "到處都能用":[[["/"],"搜尋"],[["H"],"首頁"],[["L"],"學習：所有科目"],[["N"],"隨便學一點新的"],[["P"],"練習"],[["R"],"複習"],[["X"],"模擬考"],[["V"],"實力"],[["D"],"深色或淺色"],[["?"],"打開這張表"]]};
  const GO={KeyH:"#/",KeyL:"#/learn",KeyN:"#/surprise",KeyP:"#/practice",KeyR:"#/review",KeyX:"#/exam",KeyV:"#/power"};
  const at=()=>document.querySelector(".exam")?"模擬考":document.querySelector(".drill,.qcard .ans")?"做題時":document.querySelector(".chnav")?"讀課文時":null;
  function help(){
    if(document.querySelector("dialog.keys"))return;const now=at(),g=el("dialog",{class:"keys","aria-label":"快捷鍵"}),k=Object.keys(L).sort((a,b)=>(b===now)-(a===now));
    g.append(el("h2",{tabindex:-1,autofocus:true},"快捷鍵"),...k.map(t=>el("section",{},el("h3",{},t,t===now?el("small",{},"現在這一頁"):null),el("dl",{},L[t].map(([a,b])=>el("div",{},el("dt",{},a.map(x=>x==="–"?"–":el("kbd",{},x))),el("dd",{},b)))))),el("div",{class:"cta"},el("button",{type:"button",class:"pri",onclick:()=>g.close()},"知道了")));
    g.onclose=()=>g.remove();g.onclick=e=>{if(e.target===g)g.close()};document.body.append(g);g.showModal();g.scrollTop=0;
  }
  const line=()=>($("header")?.getBoundingClientRect().bottom||0)+30;
  /* 現在讀到第幾節：標題已經捲過頂端的最後一個 */
  function sec(){const h=[...document.querySelectorAll(".teach>h2")];let i=-1;h.forEach((x,j)=>{if(x.getBoundingClientRect().top<=line()+4)i=j});return[h,i]}
  const move=d=>{const [h,i]=sec();if(!h.length)return false;const t=h[Math.max(0,Math.min(h.length-1,d>0?i+1:i>=0&&h[i].getBoundingClientRect().top<-40?i:i-1))];if(!t)return false;scrollBy({top:t.getBoundingClientRect().top-line()+20,behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"auto":"smooth"});return true};
  const side=async d=>{const [a,b]=location.hash.slice(2).split("/"),s=subject(a);if(!s)return;const l=chapters(s).filter(c=>c.ready&&!c.nat&&c.notes!==false),i=l.findIndex(c=>c.id===b),c=l[i+d];if(i>=0&&c)location.hash=`#/${a}/${c.id}`};
  addEventListener("keydown",e=>{
    if(e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey||e.isComposing||e.target.matches?.("input,textarea,select,[contenteditable]")||document.querySelector("dialog[open]"))return;
    const c=e.code,hit=()=>e.preventDefault();
    if(e.key==="?"||e.shiftKey&&c==="Slash"){hit();return help()}
    if(e.shiftKey)return;
    if(document.querySelector(".exam"))return;
    const run=document.querySelector(".drill,.qcard .ans");
    if(run){
      const n=document.querySelector(".nextbar .pri"),go=n&&!n.disabled;
      if(go&&(c==="ArrowRight"||e.key==="Enter"&&!onCtl(e))){hit();n.click()}
      else if(c==="KeyS"){const f=document.querySelector(".qcard .fav");if(f){hit();f.click()}}
      else if(c==="KeyT"){const z=[...document.querySelectorAll(".qcard .qlseg button")],i=z.findIndex(b=>b.getAttribute("aria-pressed")==="true");if(z.length){hit();z[(i+1)%z.length].click()}}
      else if(e.key==="Escape"&&/^#\/run\//.test(location.hash)){const b=document.querySelector("main .backa");if(b){hit();b.click()}}
      return;
    }
    if(document.querySelector("main .tri")){
      const d=/^(?:Digit|Numpad)([1-9])$/.exec(c);if(d){let t=document.querySelectorAll("main .tri :is(a,button)")[d[1]-1];if(t){if(t.matches("[aria-current]")){const l=[...document.querySelectorAll(".chtabs a")],i=l.findIndex(x=>x.hasAttribute("aria-current"));t=l[(i+1)%l.length]||t}hit();t.click()}return}
    }
    if(document.querySelector(".chnav")){
      if(e.key==="Enter"&&!onCtl(e)){const [h,i]=sec();if(h.length){hit();if(i>=h.length-1||scrollY+innerHeight>=document.documentElement.scrollHeight-6)return side(1);move(1)}return}
      if(c==="KeyJ"&&move(1)||c==="KeyK"&&move(-1))return hit();
      if(c==="KeyG"){const [h,i]=sec();let x=h[Math.max(0,i)];while(x&&!x.matches(".secbar"))x=x.nextElementSibling;const a=x?.querySelector('a[href^="#/sec/"]');if(a){hit();a.click()}return}
      if(c==="BracketLeft"||c==="BracketRight"){hit();return side(c==="BracketLeft"?-1:1)}
    }
    if(GO[c]){hit();location.hash=GO[c]}else if(c==="KeyD"){hit();$("#theme").click()}
  });
  document.querySelector("footer")?.append(el("button",{type:"button",class:"lnk kbtn",onclick:help},"快捷鍵"));
  return{help,L};
})();
