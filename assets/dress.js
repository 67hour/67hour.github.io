"use strict";
/* 小紅血球的衣櫃：跟著季節和節日換造型。圖都是手寫的 SVG。
   座標用小圖那一套（0–100，身體是中心 50,54 的橢圓），讀書桌上放大 1.87 倍套上去，兩邊同一張圖。
   衝刺的他綁頭帶、長刺，不換裝；睡覺和考前那兩個姿勢頭上已經有東西，只換身上和窗外 */
window.Dress=(()=>{
  const p=(d,f="none",w=1.4)=>`<path d="${d}" style="fill:${f};stroke-width:${w}"/>`,c=(x,y,r,f)=>`<circle cx="${x}" cy="${y}" r="${r}" style="fill:${f}"/>`,e=(x,y,a,b,f)=>`<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" style="fill:${f}"/>`,s=(d,k,w=1.4)=>`<path d="${d}" style="fill:none;stroke:${k};stroke-width:${w}"/>`,g=(t,x)=>`<g transform="${t}">${x}</g>`;
  const CR="#f6edd8",GN="#2f7a5f",GD="#e9b949",RD="#a3201c",OR="#dd7f2a";
  const flower=(x,y,r,f,m=GD)=>g(`translate(${x} ${y})`,[0,72,144,216,288].map(a=>`<ellipse cx="0" cy="${-r*.72}" rx="${r*.5}" ry="${r*.68}" transform="rotate(${a})" style="fill:${f};stroke-width:1"/>`).join("")+c(0,0,r*.34,m)),
    leaf=(x,y,a,f=GN)=>g(`translate(${x} ${y}) rotate(${a})`,p("M0 0q6-7 15-3-5 9-15 3z",f,1)),
    maple=(x,y,k,a,f=OR)=>g(`translate(${x} ${y}) rotate(${a}) scale(${k})`,p("M0 12L-9 9-7 5-13 1-9-1-10-6-4-4 0-13 4-4 10-6 9-1 13 1 7 5 9 9z",f,1/k)+p("M0 12V18","none",1.4/k)),
    lantern=(x,y,t="")=>g(`translate(${x} ${y})`,`<path d="M0-24V-13M0 13V24M-3 24v7M0 24v8M3 24v7" style="stroke-width:2"/>`+e(0,0,17,13,"#c9382b")+`<path d="M-8-12q-6 12 0 24M8-12q6 12 0 24" style="stroke-width:1.4"/>`+`<path d="M-7-14h14M-7 14h14" style="stroke:${GD};stroke-width:4"/>`+(t?`<text x="0" y="5" text-anchor="middle" font-size="14" style="fill:${GD}">${t}</text>`:"")),
    bowl=(a,b)=>e(0,-20,19,6,CR)+c(-8,-22,5,a)+c(3,-24,5,b)+c(10,-20,4.5,a)+c(-1,-19,4.5,b)+p("M-19-20q1 18 11 20h16q10-2 11-20-19 8-38 0z","#4f7f95",2.2);
  /* 頭上、身上 */
  const HAT={
    flowers:p("M13 34Q50 8 87 34",'none',3).replace("stroke-width:3","stroke-width:3;stroke:"+GN)+leaf(20,27,-60)+leaf(78,26,20)+flower(17,32,8,"#fbe3e4")+flower(33,21,9.5,"#f3a9b5")+flower(51,16,10.5,"#fffdf6")+flower(69,21,9.5,"#f3a9b5")+flower(84,32,8,"#fbe3e4"),
    straw:g("rotate(-7 50 22)",e(50,23,49,9.5,"#ecca7c")+p("M27 21Q27-2 50-2T73 21Q50 29 27 21z","#ecca7c")+p("M27 15Q50 23 73 15V21Q50 29 27 21z",GN)+s("M34 6q16 5 32 0M31 11q19 6 38 0","#b98f3e",1)),
    beret:g("rotate(-9 50 20)",p("M16 25Q10 3 45 1 82 0 88 17 89 28 72 27 50 20 28 29 18 31 16 25z","#7d4f34")+p("M45 1q-1-5 3-7","none",2.4)+s("M26 14q16-9 36-7","#a87350",1.6))+maple(75,14,.72,24),
    beanie:p("M17 32Q14 3 50 2T83 32z","#34705c")+s("M31 9Q27 18 28 28M50 3V25M69 9q4 9 3 19",CR,2.2)+p("M10 33Q50 10 90 33q3 6-2 11Q50 22 12 44 7 39 10 33z",CR)+s("M23 28l2 9M36 22l1 10M50 20v10M64 22l-1 10M77 28l-2 9","#cdbf9f",1.3)+c(50,-1,7.5,CR),
    party:g("rotate(-10 50 20)",p("M32 21L52-20 70 21Q51 28 32 21z","#4f7f95")+s("M39 8l21-6M35 17l31-6",GD,3.4)+c(52,-20,5,GD)),
    cap:p("M16 31Q16 3 50 3T84 31Q50 12 16 31z","#26324a")+s("M34 7Q30 14 30 21M66 7q4 7 4 14","#4c5c80",1.4)+p("M14 33Q50 10 86 33l1 6Q50 17 13 39z",GD)+c(50,1,5,"#d8322a")+p("M46 17h8v8h-8z","#fffdf6",1),
    zong:p("M22 31Q33 6 50-10 67 6 78 31 50 14 22 31z","#6c9a45")+p("M50-10Q44 10 34 23L22 31Q33 6 50-10z","#86b257")+s("M29 17q21-9 42 0M36 7q14-5 28 0",CR,2)+s("M57 13q8 4 12 10M57 13q3 7 1 12",CR,1.8),
    pomelo:p("M15 36Q8 2 50 0T85 36Q77 38 73 25 65 33 58 19 50 30 42 19 35 33 27 25 23 38 15 36z","#c8d062")+s("M50 3V13M33 7q-6 6-7 13M67 7q6 6 7 13","#93a03a",1.3)+p("M50 0q-2-6 4-9","none",2.4)+leaf(53,-7,-10),
    witch:g("rotate(-6 50 20)",e(50,24,50,8.5,"#3d3157")+p("M30 22Q40 0 52-24 62-20 74-13 65-12 62-9L70 22Q50 29 30 22z","#3d3157")+p("M32 14Q50 22 68 13L70 22Q50 29 30 22z",OR)+p("M45 16h10v9H45z","none",2).replace("stroke-width:2","stroke-width:2;stroke:"+GD)),
    santa:p("M15 31Q18 2 52-2 86 0 96 30 84 16 76 17 82 24 82 31 50 12 15 31z",RD)+s("M60 5q12 4 18 12","#d0544c",1.6)+p("M10 33Q50 10 88 32q4 6-1 11Q50 21 12 44 7 39 10 33z","#fffdf6")+c(96,33,7,"#fffdf6"),
    mirror:p("M8 39Q50 12 92 39l1 6Q50 19 7 45z","#4a4f57")+c(56,17,14,"#dfe8ea")+c(56,17,4,"#3a1512")+s("M47 11q4-6 11-5","#fffdf6",2),
    carnation:leaf(66,22,30)+leaf(64,24,160)+p("M68 22l-6 10","none",2.4)+[0,40,80,120,160,200,240,280,320].map(a=>g(`translate(71 15) rotate(${a})`,p("M0 0Q-6-7-4-12L-1-10 1-13 3-10 5-12Q6-6 0 0z","#f28b9b",.9))).join("")+c(71,15,3.6,"#d9546b")
  },BODY={
    scarf:p("M8 68Q50 104 92 68q3 7-3 14Q50 113 11 82 5 75 8 68z","#34705c")+s("M22 79l-4 9M37 86l-2 10M63 86l2 10M78 79l4 9",CR,3)+p("M69 86l14-6 7 24-14 4z","#34705c")+s("M74 95l13-4M76 101l13-4",CR,2.4),
    steth:s("M10 66Q22 97 50 98T90 66","#26324a",3.4)+s("M68 93q7 4 6 12","#26324a",3)+c(74,107,5.4,"#dfe8ea")
  };
  /* 桌上的小東西（底邊在 y＝0）、吊在上面的、窗外 */
  const PROP={
    ice:p("M-11-32h22l-3 32H-8z","#dff0f2",2.2)+p("M-9.500-20h19L8 0H-8z",OR,1.6)+p("M2-30l7-16 7 2","none",2.4)+p("M-5-17h7v7h-7z","#fbd9a6",1.2),
    leaves:g("translate(-7 -7)",maple(0,0,.8,-30))+g("translate(9 -8)",maple(0,0,.7,40,GD)),
    cocoa:p("M9-24q14-1 11 10T7-6","none",2.4)+p("M-14-28h25l-3 28h-19z","#b9412e",2.2)+e(-1.500,-28,12.500,4,"#6b3f26")+c(-5,-29,3,"#fffdf6")+c(2,-28,3,"#fffdf6"),
    vase:p("M-7-20h14l3 12q0 8-10 8t-10-8z","#8fb7bd",2.2)+s("M0-20V-34M0-24l8-8M0-22l-8-10",GN,2.2)+flower(0,-38,6,"#f3a9b5")+flower(10,-33,5,"#fffdf6")+flower(-10,-33,5,"#fbe3e4"),
    red:g("rotate(-12)",p("M-13-38H9V-2H-13z","#d8322a",2.2)+p("M-13-28Q-2-20 9-28","none",1.6)+c(-2,-22,4,GD)),
    tang:bowl("#fffdf6","#f3a9b5"),
    zong:p("M-16 0L0-30 16 0Q0 5-16 0z","#6c9a45",2.2)+s("M-11-10q11 5 22 0M-6-19q6 3 12 0",CR,2.2)+p("M0-30q2-8 8-10","none",2),
    moon:e(0,-4,20,5,"#dfe8ea")+p("M-14-16h28v11q-14 5-28 0z","#c98a3c",2.2)+e(0,-16,14,5,"#e0a656")+s("M-6-16q6-4 12 0M0-19v6","#9a5a12",1.4),
    pump:p("M-2-26q0-6 6-8","none",3)+e(-9,-13,9,12.500,OR)+e(9,-13,9,12.500,OR)+e(0,-13,10,13.500,OR)+p("M-8-15l3-5 3 5zM3-15l3-5 3 5z","#3a1512",.8)+p("M-9-9q9 8 18 0-4 9-9 9t-9-9z","#3a1512",.8),
    tree:p("M-3-6h6V0h-6z","#7d4f34",2)+p("M0-46L-9-31h5L-13-19h5L-17-6h34L8-19h5L4-31h5z","#2f7a5f",2.2)+c(-5,-13,2.4,"#d8322a")+c(5,-20,2.4,GD)+c(7,-10,2.4,"#d8322a")+c(-1,-29,2.2,GD)+p("M0-54l2.500 5 5.500 1-4 4 1 5.500-5-2.500-5 2.500 1-5.500-4-4 5.500-1z",GD,1.2),
    card:g("rotate(-8)",p("M-15-30h26V0h-26z","#fffdf6",2.2)+p("M-2-8q-9-7-5-12 4-3 5 2 2-5 6-2 3 5-6 12z","#d9546b",1.4)),
    popper:g("rotate(24)",p("M-6 0L-9-20H9L6 0z","#4f7f95",2.2)+s("M-6-7h12M-8-14h16",GD,2.4))+`<path d="M4-30l3-8M14-26l8-4M16-16h8M-2-30l-3-6" style="stroke:${OR};stroke-width:2.6"/>`
  },HANG={
    lan:()=>lantern(36,28,"春")+lantern(78,20,"福"),lan1:()=>lantern(42,28)+lantern(82,20),
    lights:()=>`<path d="M190 12q22 18 45 4t45 0" style="fill:none;stroke-width:2"/>`+[[200,19,"#d8322a"],[216,23,GD],[233,20,GN],[250,18,"#d8322a"],[268,20,GD]].map(([x,y,f])=>c(x,y+3,3.6,f)).join("")
  },WIN={
    spring:()=>[[206,30],[222,60],[250,26],[262,52],[240,70]].map(([x,y],i)=>`<ellipse cx="${x}" cy="${y}" rx="3.600" ry="2.200" transform="rotate(${i*40} ${x} ${y})" style="fill:#f3a9b5;stroke:none"/>`).join(""),
    autumn:()=>maple(208,58,.36,20)+maple(251,34,.34,-40,GD)+maple(262,66,.38,60)+maple(222,28,.3,120,"#b9412e"),
    winter:()=>`<path d="M204 24l-3 9M220 40l-3 9M244 24l-3 9M262 40l-3 9M208 60l-3 9M248 60l-3 9M228 66l-3 9M268 20l-3 9" style="stroke:#6f93a0;stroke-width:1.800"/>`,
    works:n=>!n?"":[[212,36,GD],[258,44,"#e8705c"]].map(([x,y,f])=>[0,45,90,135,180,225,270,315].map(a=>`<path d="M${x} ${y}m${(5*Math.cos(a/57.3)).toFixed(1)} ${(5*Math.sin(a/57.3)).toFixed(1)}l${(8*Math.cos(a/57.3)).toFixed(1)} ${(8*Math.sin(a/57.3)).toFixed(1)}" style="stroke:${f};stroke-width:2.2"/>`).join("")).join(""),
    full:n=>n?c(253,34,12,"#f6e3a1"):""
  };
  /* 農曆節日換算成國曆：春節、端午、中秋（用兩套曆法程式核對過，2045 年以後要再補） */
  const MOON={2026:"021706190925",2027:"020606090915",2028:"012605281003",2029:"021306160922",2030:"020306050912",2031:"012306241001",2032:"021106120919",2033:"013106010908",2034:"021906200927",2035:"020806100916",2036:"012805301004",2037:"021506180924",2038:"020406070913",2039:"012405271002",2040:"021206140920",2041:"020106030910",2042:"012206220928",2043:"021006110917",2044:"013005311005",2045:"021706190925"};
  const md=(y,s)=>new Date(y,+s.slice(0,2)-1,+s.slice(2)),lunar=(y,i)=>MOON[y]?md(y,MOON[y].substr(i*4,4)):null;
  const SEASON=[{id:"spring",t:"春天",w:"3 到 5 月",a:"戴著花圈",hat:"flowers",prop:"vase",win:"spring"},{id:"summer",t:"夏天",w:"6 到 8 月",a:"戴著草帽",hat:"straw",prop:"ice"},{id:"autumn",t:"秋天",w:"9 到 11 月",a:"戴著貝雷帽和楓葉",hat:"beret",prop:"leaves",win:"autumn"},{id:"winter",t:"冬天",w:"12 到 2 月",a:"戴著毛帽和圍巾",hat:"beanie",body:"scarf",prop:"cocoa",win:"winter"}];
  /* on(年) 給出「哪一天」，a、b 是提早幾天、延後幾天 */
  const FEST=[
    {id:"newyear",t:"跨年、元旦",w:"12/31 到 1/1",a:"戴著派對帽",hat:"party",prop:"popper",win:"works",on:y=>new Date(y,0,1),from:-1,to:0},
    {id:"cny",t:"農曆新年",w:"除夕前一天到初五",a:"戴著瓜皮帽",hat:"cap",body:"scarf",prop:"red",hang:"lan",on:y=>lunar(y,0),from:-2,to:4},
    {id:"lantern",t:"元宵節",w:"農曆 1/15",a:"戴著毛帽，桌上有湯圓",hat:"beanie",body:"scarf",prop:"tang",hang:"lan1",on:y=>lunar(y,0),from:14,to:14},
    {id:"mother",t:"母親節",w:"5 月第二個星期日",a:"別著康乃馨",hat:"carnation",prop:"card",win:"spring",on:y=>new Date(y,4,14-(new Date(y,4,7).getDay())),from:-1,to:0},
    {id:"dragon",t:"端午節",w:"農曆 5/5",a:"戴著粽葉帽",hat:"zong",prop:"zong",on:y=>lunar(y,1),from:-2,to:0},
    {id:"moon",t:"中秋節",w:"農曆 8/15",a:"戴著柚子帽",hat:"pomelo",prop:"moon",hang:"lan1",win:"full",on:y=>lunar(y,2),from:-2,to:0},
    {id:"ween",t:"萬聖節",w:"10/29 到 10/31",a:"戴著巫師帽",hat:"witch",prop:"pump",on:y=>new Date(y,9,31),from:-2,to:0},
    {id:"doctor",t:"醫師節",w:"11/12",a:"戴著額鏡和聽診器",hat:"mirror",body:"steth",prop:"card",on:y=>new Date(y,10,12),from:0,to:0},
    {id:"solstice",t:"冬至",w:"12/21 或 12/22",a:"戴著毛帽，桌上有湯圓",hat:"beanie",body:"scarf",prop:"tang",win:"winter",on:y=>new Date(y,11,Math.floor(y%100*.2422+21.94)-Math.floor(y%100/4)),from:0,to:0},
    {id:"xmas",t:"聖誕節",w:"12/23 到 12/25",a:"戴著聖誕帽",hat:"santa",body:"scarf",prop:"tree",hang:"lights",win:"winter",on:y=>new Date(y,11,25),from:-2,to:0}
  ];
  const day=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n).getTime();
  const at=d=>{const t=day(d,0);for(const f of FEST)for(const y of[d.getFullYear(),d.getFullYear()+1]){const x=f.on(y);if(x&&t>=day(x,f.from)&&t<=day(x,f.to))return f}return SEASON[Math.floor((d.getMonth()+10)%12/3)]};
  const on=()=>S.cell?.wear!==false,now=()=>on()?at(new Date()):null,W=x=>x?`<g class="dr">${x}</g>`:"";
  return{at,now,on,all:[...SEASON,...FEST],
    /* 小圖：帽子和身上的 */
    small:(o=now())=>o?W((BODY[o.body]||"")+(HAT[o.hat]||"")):"",
    /* 讀書桌：身上的跟著身體一起動 */
    big:(o,hat=1)=>o?`<g transform="translate(129.5 61) scale(1.87)">${W((BODY[o.body]||"")+(hat?HAT[o.hat]||"":""))}</g>`:"",
    prop:o=>o&&PROP[o.prop]?`<g transform="translate(116 232)">${W(PROP[o.prop])}</g>`:"",
    hang:o=>o&&HANG[o.hang]?W(HANG[o.hang]()):"",win:(o,n)=>o&&WIN[o.win]?W(WIN[o.win](n)):""};
})();
