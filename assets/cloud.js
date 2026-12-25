/* 雲端同步（選用）：Supabase。data/cloud.json 沒填就完全不連線 */
const Cloud=(()=>{
  let R=null,C={},T=null,timer=0,busy=false,last=0,on=()=>{},state="off";
  const LS="bs-auth",say=s=>{state=s;on()};
  const call=async(p,o={},auth=true)=>{const r=await fetch(C.url+p,{...o,headers:{apikey:C.key,"Content-Type":"application/json",...(auth&&T?{Authorization:"Bearer "+T.access_token}:{}),...o.headers}});const t=await r.text();let j=null;try{j=t?JSON.parse(t):null}catch{}if(!r.ok){const e=Error(j?.msg||j?.message||j?.error_description||"連線失敗 "+r.status);e.status=r.status;e.code=j?.error_code||j?.code;throw e}return j};
  const keep=j=>{T=j?.access_token?{access_token:j.access_token,refresh_token:j.refresh_token,exp:Date.now()+j.expires_in*1e3,email:j.user?.email,id:j.user?.id}:null;if(!T){R=null;try{localStorage.removeItem("bs-role")}catch{}}try{T?localStorage.setItem(LS,JSON.stringify(T)):localStorage.removeItem(LS)}catch{}};
  const fresh=async()=>{if(T&&T.exp-Date.now()<6e4){try{keep(await call("/auth/v1/token?grant_type=refresh_token",{method:"POST",body:JSON.stringify({refresh_token:T.refresh_token})},false))}catch(e){if(e.status===400||e.status===401||e.status===403)keep(null);throw e}}};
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
    const u=(x,y,f)=>[...new Map([...(y||[]),...(x||[])].map(v=>[f(v),v])).values()];
    o.log=u(a.log,b.log,v=>v[0]+v[1]).sort((x,y)=>x[1]-y[1]).slice(-5000);o.exh=u(a.exh,b.exh,v=>v.t).sort((x,y)=>y.t-x.t).slice(0,40);return o;
  }
  const strip=s=>{const {ex,cram,run,runs,rounds,ret,said,stn,attq,...r}=s;return r};
  async function pull(S){await fresh();if(!T)return null;const r=await call("/rest/v1/progress?select=state,updated_at&user_id=eq."+T.id);return r[0]?merge(S,r[0].state):null}
  async function push(S){await fresh();if(!T)return;await call("/rest/v1/progress?on_conflict=user_id",{method:"POST",headers:{Prefer:"resolution=merge-duplicates,return=minimal"},body:JSON.stringify({user_id:T.id,state:strip(S),updated_at:new Date().toISOString()})})}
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
    init(c,cb){C={url:(c.url||"").replace(/\/+$/,""),key:c.key||""};on=cb||on;if(!this.ready)return;try{T=JSON.parse(localStorage.getItem(LS));R=T&&localStorage.getItem("bs-role")}catch{}state=T?"idle":"out"},
    async sign(kind,email,password){const j=await call(kind==="up"?"/auth/v1/signup":"/auth/v1/token?grant_type=password",{method:"POST",body:JSON.stringify({email,password})},false);if(!j.access_token)return"confirm";keep(j);say("idle")},
    async out(){try{await call("/auth/v1/logout",{method:"POST"})}catch{}keep(null);say("out")},
    async sync(S,use){if(!this.ready||!T||busy)return;busy=true;say("busy");try{const m=await pull(S);if(m)use({...m,ex:S.ex,cram:S.cram});await push(m||S);last=Date.now();say(T?"ok":"out")}catch(e){say(T?"err":"out");throw e}finally{busy=false}},
    /* 自動上傳也要先抓雲端再合併：直接蓋上去會弄丟另一台剛做的紀錄 */
    later(get,use,ms=8e3){if(!this.ready||!T)return;clearTimeout(timer);timer=setTimeout(async()=>{if(busy)return this.later(get,use);busy=true;try{const m=await pull(get());if(m)use(m);await push(get());last=Date.now();say(T?"ok":"out")}catch{say(T?"err":"out")}finally{busy=false}},ms)},
    /* 切回頁面、網路恢復：超過一分鐘沒同步就補一次 */
    wake(get,use){if(this.ready&&T&&(state==="err"||Date.now()-last>6e4))this.later(get,use,600)}
  }
})();
