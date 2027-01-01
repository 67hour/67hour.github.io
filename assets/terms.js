/* 解說裡的專有名詞寫成「英文（中文）」。只在顯示時換，原本的解析、題目和搜尋都不動。
   同一段第一次出現寫全，之後只寫英文；括號裡、連結裡、公式裡不動。 */
const Terms=(()=>{
  const esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,"\\$&"),long=o=>Object.keys(o).sort((a,b)=>b.length-a.length).map(esc).join("|");
  const HZ=/[\u4e00-\u9fff]/,norm=s=>s.toLowerCase().replace(/[^a-z0-9]/g,"");
  /* 前後接著這些字，多半是更長的名詞（例：上｜腎動脈、腮腺｜炎），整個不動 */
  const PRE="性型抗類前後上下左右內外大小副深淺總次初原偽假反去多單半雙亞極腹背旁蛋宿母胰胃肝腎巴盤枕殖州淨廓貓豬犬牛羊鼠",POST="炎症瘤癌酶素體膜管孔核節支叢根腺縫溝窩結肌骨角柄嵴樣性型期病化原科屬菌酸板區壁門端緣頭頸部線系臟絲徑弓翼粗幹竇旁腔梳粒";
  let Z,E;const built=()=>{if(Z)return;Z=new RegExp(`(${long(TERM_ZH)})(\\*\\*)?(?: ?（([^（）]*)）)?`,"g");E=new RegExp(`(${long(TERM_EN)})(s?)(\\*{0,2})(?![A-Za-z0-9\\-’'₀-₉])`,"gi")};
  /* 不能動的區段：連結、行內程式、公式、括號 */
  const holes=s=>{const h=[];for(const m of s.matchAll(/\[\[[^\]]*\]\]|!?\[[^\]]*\]\([^)]*\)|`[^`]*`|\$[^$]+\$|https?:\S+/g))h.push([m.index,m.index+m[0].length]);let d=0,b=0;for(let i=0;i<s.length;i++){if(s[i]==="（"||s[i]==="("){if(!d++)b=i}else if((s[i]==="）"||s[i]===")")&&d&&!--d)h.push([b,i+1])}return h},inH=(h,i)=>h.some(([a,b])=>i>=a&&i<b);
  const fix=(s,key="",seen=new Set(),row="")=>{
    if(!s||typeof s!=="string")return s;built();
    const h=holes(s);
    let out=s.replace(Z,(m,z,b0,p,at)=>{
      if(inH(h,at))return m;
      /* 後面的 ** 是開頭不是結尾，或作者自己已經寫了英文，就整個留著 */
      const bold=b0||"";if(bold&&s.slice(0,at).split("**").length%2)return m;
      let en=TERM_ZH[z];for(const[k,v]of Object.entries(TERM_SCOPE[z]||{}))if(key.startsWith(k))en=v;
      if(!en||row.includes(en.toLowerCase()))return m;
      const a=s[at-1]||"",n=s[at+z.length]||"",near=s.slice(at+z.length,at+z.length+en.length+8);
      if(p==null&&(/^\*{0,2} ?[（(]?[A-Za-z]/.test(near)||near.toLowerCase().includes(en.toLowerCase())||new RegExp("(^|[^a-z])"+esc(en.toLowerCase())).test(s.slice(Math.max(0,at-en.length-6),at).toLowerCase())))return m;
      /* 「膈神經管橫膈」的管是動詞 */if(z==="神經管"&&/(條|運動|[^的從由與和時因給在層成連是閉受中是。，、：；「（|>\s*→－／]體?|由體|主)$/.test(s.slice(Math.max(0,at-3),at)))return m;
      if(PRE.includes(a)&&a||n&&POST.includes(n)||/^(囊|動脈|靜脈|神經|韌帶|淋巴結|切跡)/.test(s.slice(at+z.length,at+z.length+3)))return m;
      const lead=HZ.test(s.slice(0,at).replace(/\*\*$/,"").slice(-1))&&!s.slice(0,at).endsWith("**")||/[A-Za-z0-9）]$/.test(s.slice(0,at))?" ":"";
      const q=p==null?"":p,isEn=q&&/[A-Za-z]/.test(q)&&!HZ.test(q),same=isEn&&(norm(q)===norm(en)||norm(q).startsWith(norm(en))||norm(en).startsWith(norm(q))&&q.length>4);
      const first=!seen.has(z);seen.add(z);
      if(q&&!isEn)return`${lead}${en}${bold}（${first?z+"；":""}${q}）`;
      if(isEn&&!same)return`${lead}${en}${bold}（${first?z+"，":""}${q}）`;
      if(same)return first?`${lead}${q.length>en.length?q:en}${bold}（${z}）`:lead+en+bold;
      return first?`${lead}${en}${bold}（${z}）`:`${lead}${en}${bold}${HZ.test(n)?" ":""}`});
    /* 兩個名詞緊接著：alveolus（肺泡） capillary（微血管）→ alveolus capillary（肺泡微血管） */
    for(let i=0;i<2;i++)out=out.replace(/([A-Za-z][A-Za-z '’\-–]*)（([\u4e00-\u9fff]+)） ([A-Za-z][A-Za-z '’\-–]*)（([\u4e00-\u9fff]+)）/g,"$1 $3（$2$4）");
    out=out.replace(/([A-Za-z])  +(?=[A-Za-z])/g,"$1 ");
    const h2=holes(out),src=out;
    return src.replace(E,(m,e,pl,b,at)=>{
      /* 不用 lookbehind：舊的 iPhone 看不懂 */
      if(inH(h2,at)||/[A-Za-z0-9α-ω\-.’']$/.test(src.slice(0,at)))return m;
      /* 有機的 –OR 是官能基，不是勝算比 */if(e==="OR"&&key.startsWith("orgo"))return m;
      /* APC 在免疫是抗原呈現細胞，在大腸癌是基因 */if(e==="APC"&&!/^(micro-immuno|genbio\/immu|nat-1\/micro)/.test(key))return m;
      const z=TERM_EN[e]||(e.length>4?TERM_EN[e.toLowerCase()]:0),before=src.slice(0,at),after=src.slice(at+m.length);
      if(!z||seen.has(z)||row.includes(z)||/^\s?[（(]/.test(after)||/^ ?(?!==)[A-Za-z+=]/.test(after)||/[A-Za-z][.,]? \*{0,2}$/.test(before)||before.slice(-14).includes(z)||after.slice(0,8).includes(z))return m;
      seen.add(z);return`${m}（${z}）`}).replace(/） (?=[\u4e00-\u9fff])/g,"）").replace(/([\u4e00-\u9fff])\*\*(?=[A-Za-z])/g,(m,c,at,all)=>all.slice(0,at+1).split("**").length%2?c+" **":c+"** ")};
  /* 課文：一行就是一段，每段第一次寫全；表格一列算一段，同一列已經有英文就不動。標題、圖號、題號、依據不動 */
  const lesson=(src,key)=>{return src.split("\n").map(l=>{
    if(!l.trim()||/^(## |依據|\|[\s|:-]+$)/.test(l))return l;
    if(l[0]==="|"){return safe(l,key,new Set(),l.toLowerCase())}
    const m=/^::(\w+) ?/.exec(l);if(!m)return safe(l,key);
    if(m[1]==="img"||m[1]==="real"||m[1]==="svg"){const p=l.split("|");return p.length>3?p.slice(0,3).join("|")+"|"+safe(p.slice(3).join("|"),key):l}
    if(m[1]==="vary"||m[1]==="case"){const i=l.indexOf("|| 來源|");return i<0?safe(l,key):safe(l.slice(0,i),key)+l.slice(i)}
    if(m[1]==="draw"){const p=l.split("|");return p.slice(0,2).join("|")+"|"+safe(p.slice(2).join("|"),key)}
    return["flow","vs","story","because","ask","pts"].includes(m[1])?m[0]+safe(l.slice(m[0].length),key):l}).join("\n")};
  /* 換名詞出錯也不能讓解析打不開 */
  const safe=(...a)=>{try{return fix(...a)}catch(e){console.warn("名詞對照",e);return a[0]}};
  return{fix:(s,k)=>/\/my-/.test(k||"")?s:safe(s,k),lesson}})();
