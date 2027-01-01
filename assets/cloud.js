/* 雲端同步（選用）：Supabase。data/cloud.json 沒填就完全不連線 */
const Cloud=(()=>{
  /* OK1：憑證真的存進瀏覽器過。存不了的時候（無痕），不能把「讀不到」當成登出 */
  let OK1=false,R=null,C={},T=null,timer=0,busy=false,last=0,on=()=>{},mark=()=>{},ep=0,state="off";
  const LS="bs-auth",say=s=>{state=s;on()};
  const call=async(p,o={},auth=true)=>{const r=await fetch(C.url+p,{...o,headers:{apikey:C.key,"Content-Type":"application/json",...(auth&&T?{Authorization:"Bearer "+T.access_token}:{}),...o.headers}});const t=await r.text();let j=null;try{j=t?JSON.parse(t):null}catch{}if(!r.ok){const e=Error(j?.msg||j?.message||j?.error_description||"連線失敗 "+r.status);e.status=r.status;e.code=j?.error_code||j?.code;throw e}return j};
  const keep=j=>{T=j?.access_token?{access_token:j.access_token,refresh_token:j.refresh_token,exp:Date.now()+j.expires_in*1e3,email:j.user?.email,id:j.user?.id}:null;if(!T){R=null;try{localStorage.removeItem("bs-role")}catch{}}try{T?(localStorage.setItem(LS,JSON.stringify(T)),OK1=true,localStorage.removeItem("bs-out")):localStorage.removeItem(LS)}catch{}};
  /* 換新憑證。每一把只能用一次，用過的再拿去換，伺服器會當成被盜用，把這台登出。
     所以同一台電腦的分頁要排隊，輪到時先看別的分頁是不是已經換好了 */
  const peek=()=>{try{return JSON.parse(localStorage.getItem(LS))}catch{return null}},/* 收下瀏覽器裡存的那一份；讀得到就代表存得住，之後讀不到才算登出 */take=s=>{T=s;OK1=true},old=()=>T&&T.exp-Date.now()<6e4;
  const renew=async()=>{const s=peek();if(s?.refresh_token&&T&&s.refresh_token!==T.refresh_token&&(s.exp>T.exp||s.id!==T.id))take(s);if(!old())return;const t=T.refresh_token;
    try{const j=await call("/auth/v1/token?grant_type=refresh_token",{method:"POST",body:JSON.stringify({refresh_token:t})},false);if(T?.refresh_token===t)keep(j)}
    catch(e){if([400,401,403].includes(e.status)){const s=peek();if(s?.refresh_token&&s.refresh_token!==t){take(s);return old()?renew():undefined}if(T?.refresh_token===t)keep(null)}throw e}};
  /* 排隊最多等 8 秒：別的分頁可能被手機暫停，不能一直卡住 */
  const line=async()=>{if(!navigator.locks)return renew();const c=new AbortController(),t=setTimeout(()=>c.abort(),8e3);
    try{return await navigator.locks.request("bs-auth",{signal:c.signal},()=>{clearTimeout(t);return renew()})}catch(e){if(e.name!=="AbortError")throw e;return renew()}finally{clearTimeout(t)}};
  let going=null;const fresh=async()=>{if(old())await(going||=line().finally(()=>{going=null}))};
  /* 兩台裝置的紀錄合併：作答取次數多的，卡片取較晚複習的，天數取大的 */
  function merge(a,b){
    const o={...b,...a};o.q={...b.q};for(const k in a.q||{})if(!o.q[k]||a.q[k].n>=o.q[k].n)o.q[k]=a.q[k];
    const last=c=>+new Date(c?.f?.last_review||0);o.cards={...b.cards};for(const k in a.cards||{})if(!o.cards[k]||last(a.cards[k])>=last(o.cards[k]))o.cards[k]=a.cards[k];
    o.step={...b.step};for(const k in a.step||{})o.step[k]={...o.step[k],...a.step[k]};
    o.day={...b.day};for(const k in a.day||{}){const x=o.day[k]||[0,0];o.day[k]=[Math.max(x[0],a.day[k][0]),Math.max(x[1],a.day[k][1])]}
    o.fav={...b.fav,...a.fav};o.exam={...b.exam,...a.exam};o.guess={...b.guess,...a.guess};o.conf={...b.conf,...a.conf};if(a.att||b.att){o.att={...b.att};for(const k in a.att||{})o.att[k]=Math.max(a.att[k],o.att[k]||0)}if(a.rgd||b.rgd)o.rgd={...b.rgd,...a.rgd};
    /* 收藏、猜測、考試日期：看最後一次是加上還是拿掉，拿掉的不會被另一台救回來 */
    for(const k in b.tg||{})if(k.startsWith("fav:")&&b.tg[k]>Math.abs(a.tg?.[k]||0)){const i=k.slice(4);if(b.fav?.[i])o.fav[i]=b.fav[i]}/* 不熟程度取最後改的 */
    o.tg={...b.tg};for(const k in a.tg||{})if(Math.abs(a.tg[k])>=Math.abs(o.tg[k]||0))o.tg[k]=a.tg[k];for(const k in o.tg)if(o.tg[k]<0){const i=k.indexOf(":");delete o[k.slice(0,i)]?.[k.slice(i+1)]}
    /* 考試取最後改的那份，刪除也算一次修改；護照的章取最早那天 */
    if(a.tour||b.tour)o.tour=Math.max(a.tour||0,b.tour||0);
    const E={};for(const x of [...(b.exams||[]),...(a.exams||[])])if(!E[x.id]||(x.up||0)>=(E[x.id].up||0))E[x.id]=x;o.exams=Object.values(E);o.pass={...b.pass};for(const k in a.pass||{})o.pass[k]=Math.min(a.pass[k],o.pass[k]||1/0);
    /* 讀到哪裡：位置看最後讀的那台，讀完的節合在一起。閱讀秒數每台分開記，同一台取大的，兩台各讀的加起來才對，重複同步也不會重算。筆記看最後改的，刪掉也算一次修改。說一遍看最後一次 */
    if(a.rd||b.rd){o.rd={...b.rd};for(const k in a.rd||{}){const x=o.rd[k],y=a.rd[k];if(!x){o.rd[k]=y;continue}const s={...x.s};for(const n in y.s||{})s[n]=Math.max(s[n]||0,y.s[n]);o.rd[k]={...((y.t||0)>=(x.t||0)?y:x),s}}}
    if(a.rt||b.rt){o.rt={...b.rt};for(const k in a.rt||{}){const x={...o.rt[k]};for(const d in a.rt[k])x[d]=Math.max(a.rt[k][d],x[d]||0);o.rt[k]=x}}
    if(a.nt||b.nt){o.nt={...b.nt};for(const k in a.nt||{})if(!o.nt[k]||(a.nt[k].up||0)>=(o.nt[k].up||0))o.nt[k]=a.nt[k]}
    if(a.rc||b.rc){o.rc={...b.rc};for(const k in a.rc||{})if(!o.rc[k]||a.rc[k][0]>=o.rc[k][0])o.rc[k]=a.rc[k]}
    const u=(x,y,f)=>[...new Map([...(y||[]),...(x||[])].map(v=>[f(v),v])).values()];
    o.log=u(a.log,b.log,v=>v[0]+v[1]).sort((x,y)=>x[1]-y[1]).slice(-5000);o.exh=u(a.exh,b.exh,v=>v.t).sort((x,y)=>y.t-x.t).slice(0,40);return o;
  }
  const strip=s=>{const {ex,cram,run,runs,rounds,ret,said,stn,attq,_sv,...r}=s;return r};
  /* 內容的指紋：和鍵的順序無關（資料庫會重排鍵的順序），只用來判斷「有沒有變」 */
  const txt=(s,h=2166136261)=>{for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return h>>>0};
  const mix=(a,b)=>{let h=Math.imul(a^(b>>>15)^b,2246822507);h^=h>>>13;h=Math.imul(h,3266489909);return(h^(h>>>16))>>>0};
  const print=v=>{if(v===null||v===undefined||typeof v==="number"&&!isFinite(v))return 7;if(v.toJSON)v=v.toJSON();if(typeof v!=="object")return txt(typeof v+v);
    if(Array.isArray(v)){let h=11;for(const x of v)h=mix(h,print(x));return h}let h=13,n=0;for(const k in v)if(v[k]!==undefined){h=(h+mix(txt(k),print(v[k])))>>>0;n++}return mix(h,n)};
  const ROW="/rest/v1/progress",
    /* 雲端版本：一定比上一版晚，後面再加三位亂數。裝置時鐘不準或兩台同一毫秒也不會撞號 */
    now=v=>new Date(Math.max(Date.now(),(v&&Date.parse(v)||0)+1)).toISOString().replace("Z",String(Math.random()*1e3|0).padStart(3,0)+"Z");
  /* 兩台會合併的欄位；其他的（外觀、排序、讀到哪）各裝置自己的，不一樣也不用為它上傳 */
  const DATA=["q","cards","step","day","fav","exam","guess","conf","att","rgd","tg","tour","exams","pass","log","exh","rd","rt","nt","rc"],
    data=(s,on=1)=>Object.fromEntries(Object.entries(s).filter(([k])=>DATA.includes(k)===!!on)),has=v=>v!==undefined&&v!==null&&(typeof v!=="object"||Object.keys(v).length>0),
    core=s=>print(Object.fromEntries(Object.entries(data(s)).filter(x=>has(x[1]))));
  /* 同步一次。S._sv=[誰, 雲端版本, 上次同步完的指紋]，和紀錄存在一起，代表「這份紀錄已經包含雲端的那一版」。
     沒有新作答：只問雲端版本（幾十個字）。有新作答：直接上傳，但只在雲端還是那一版時才寫得進去。
     等回應的時候紀錄被換掉（還原備份，ep 會加一）就不能記版本，要重新抓回來合併。
     雲端是別台寫的新版本：整份抓回來合併，再上傳。這樣不用每題都下載整份，也不會蓋掉另一台 */
  async function once(get,use){
    await fresh();if(!T)return;const id=T.id,mine=ROW+"?user_id=eq."+id;
    for(let i=0;i<5&&T?.id===id;i++){
      const e=ep,s=get(),v=s._sv&&s._sv[0]===id?s._sv:null,up=strip(s),h=print(up);
      if(v){
        if(h===v[2]){const r=await call(mine+"&select=updated_at");if(r[0]?.updated_at===v[1])return}
        else{const r=await call(mine+"&updated_at=eq."+encodeURIComponent(v[1])+"&select=updated_at",{method:"PATCH",headers:{Prefer:"return=representation"},body:JSON.stringify({state:up,updated_at:now(v[1])})});if(r?.[0]){if(e!==ep)continue;mark([id,r[0].updated_at,h]);return}}
      }
      const r=await call(mine+"&select=state,updated_at");
      if(r[0]){const a=get(),b=strip(r[0].state),c=a._sv,clean=c&&c[0]===id&&print(strip(a))===c[2];
        /* 這台從上次同步到現在都沒有動：同一題兩邊不同時聽雲端的，兩台才會一致，不會輪流互相覆蓋 */
        const m=clean?{...merge(b,a),...data(a,0)}:merge(a,b),done=core(m)===core(b);m._sv=[id,r[0].updated_at,done?print(strip(m)):0];use(m);if(done)return}
      else{const e=ep,s=get(),up=strip(s),h=print(up),n=await call(ROW+"?on_conflict=user_id&select=updated_at",{method:"POST",headers:{Prefer:"resolution=ignore-duplicates,return=representation"},body:JSON.stringify({user_id:id,state:up,updated_at:now()})});if(n?.[0]){if(e!==ep)continue;mark([id,n[0].updated_at,h]);return}}
    }
    if(T)throw Error("另一台裝置也在同步，等一下再試。");
  }
  const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
  return{
    /* open 不帶身分，api 帶登入身分 */
    open:p=>call(p,{},false),api:async(p,o)=>{await fresh();return call(p,o)},get role(){return R},
    async me(){await fresh();if(!T)return null;const r=await call("/rest/v1/profiles?select=role&id=eq."+T.id);R=r[0]?.role||"user";try{localStorage.setItem("bs-role",R)}catch{}return R},
    providers:()=>call("/auth/v1/settings",{},false).then(j=>j.external||{}).catch(()=>({})),
    /* Google 登入：PKCE，回來時網址帶 ?code= */
    async google(){const v=b64(crypto.getRandomValues(new Uint8Array(48)));localStorage.setItem("bs-pkce",v);const h=b64(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(v)));
      location.href=C.url+"/auth/v1/authorize?"+new URLSearchParams({provider:"google",redirect_to:location.origin+location.pathname,code_challenge:h,code_challenge_method:"s256"})},
    async back(){const u=new URL(location.href),c=u.searchParams.get("code"),e=u.searchParams.get("error_description");if(!c&&!e)return null;history.replaceState(null,"",u.pathname+"#/account");if(e)return e;
      const v=localStorage.getItem("bs-pkce");localStorage.removeItem("bs-pkce");if(!v||!this.ready)return "登入逾時，再按一次。";
      try{keep(await call("/auth/v1/token?grant_type=pkce",{method:"POST",body:JSON.stringify({auth_code:c,code_verifier:v})},false));say("idle");return ""}catch(x){return x.message}},
    merge,get ready(){return!!(C.url&&C.key)},get user(){return T},get state(){return state},
    /* 這台的紀錄被整份換掉：之前記的雲端版本不算數 */
    forget(){ep++},
    init(c,cb,mk){if(mk)mark=mk;C={url:(c.url||"").replace(/\/+$/,""),key:c.key||""};on=cb||on;if(!this.ready)return;try{T=JSON.parse(localStorage.getItem(LS));OK1=!!T;R=T&&localStorage.getItem("bs-role")}catch{}state=T?"idle":"out"},
    async sign(kind,email,password){const j=await call(kind==="up"?"/auth/v1/signup":"/auth/v1/token?grant_type=password",{method:"POST",body:JSON.stringify({email,password})},false);if(!j.access_token)return"confirm";keep(j);say("idle")},
    /* 只登出這台，其他裝置不動 */
    async out(){try{await call("/auth/v1/logout?scope=local",{method:"POST"})}catch{}keep(null);this.quiet();say("out")},
    /* 以前同步過、現在沒登入，又不是自己按登出的 */
    lost(s){let q=null;try{q=localStorage.getItem("bs-out")}catch{}return this.ready&&!T&&!!s._sv&&!q},quiet(){try{localStorage.setItem("bs-out","1")}catch{}},
    /* 同一台的另一個分頁存了紀錄：併進來，外觀和正在做的事維持這個分頁自己的 */
    join:(s,o)=>({...s,...data(merge(s,o))}),
    /* 另一個分頁登入、登出或換了憑證 */
    other(){const s=peek();if(s?.refresh_token){if(s.refresh_token===T?.refresh_token)return;const was=T?.id;take(s);if(was!==s.id){try{R=localStorage.getItem("bs-role")}catch{}say("idle")}}else if(T&&OK1){T=R=null;say("out")}},LS,
    async sync(get,use){if(!this.ready||!T||busy)return;busy=true;say("busy");try{await once(get,use);last=Date.now();say(T?"ok":"out")}catch(e){say(T?"err":"out");throw e}finally{busy=false}},
    /* 做完題 8 秒後自動同步 */
    later(get,use,ms=8e3){if(!this.ready||!T)return;clearTimeout(timer);timer=setTimeout(async()=>{if(busy)return this.later(get,use);busy=true;try{await once(get,use);last=Date.now();say(T?"ok":"out")}catch{say(T?"err":"out")}finally{busy=false}},ms)},
    /* 切回頁面、網路恢復：超過一分鐘沒同步就補一次 */
    wake(get,use){if(this.ready&&T&&(state==="err"||Date.now()-last>6e4))this.later(get,use,600)}
  }
})();
