#!/usr/bin/env python3
"""小紅血球的語錄：原句、附件新句、情境句、本站新句合成 data/lines.json。
欄位：id、t 句子、e 情境、m 模式（空＝皆可）、s 科目、v 語氣（a 抽象 g 溫和 q 情勒 r 毒舌 x 教官）、w 條件句用到的數字"""
import json,sys,pathlib
R=pathlib.Path(__file__).resolve().parent.parent
EV={"首頁":"home","閱讀":"read","深夜":"night","考前":"pre","明天考":"eve","時間選擇":"time","Block考後":"after","摸底":"probe","答錯":"no","答對":"yes","錯題重逢":"again","回測答對":"retest","結算":"end","收工":"off"}
SB={"免疫":["micro-immuno"],"微免":["micro-immuno"],"生化":["biochem","biochem1"],"寄生蟲":["parasitology"],"流病":["epidemiology"],"解剖":["intro-human","musculoskeletal","cardiopulmonary","neuroscience","digestive","renal-endo-repro"],"心肺":["cardiopulmonary"]}
MD={"平時":"calm","衝刺":"sprint"}
out=[];seen=set()
def add(id,t,e,v="a",m="",s=None,w=None):
    if t in seen: return
    seen.add(t);x={"id":id,"t":t,"e":e,"v":v}
    if m:x["m"]=m
    if s:x["s"]=s
    if w:x["w"]=w
    out.append(x)
old=json.load(open(R/"data/lines.json")) if (R/"data/lines.json").exists() else []
kit=R/".redesign/kit/67Hour-quotes.json"
if kit.exists():
    k=json.load(open(kit));k=k if isinstance(k,list) else next(v for v in k.values() if isinstance(v,list))
    for q in k:add(q["id"],q["text"],EV[q["event"]],"a",MD.get(q["mode"],""),SB.get(q["subject"]))
else:
    for x in old:
        if x["id"].startswith(("orig-","new-")):seen.add(x["t"]);out.append(x)
WARM=["你已經打開網站了","慢慢讀","考試是一時的","你不需要很厲害","錯的題目都是免費","謝謝今天","期末會過去","深呼吸","現在讀的每一頁","把難的事切小","給自己拍拍","手機先放下","坐下來的那一刻","不會的先跳過","把書打開就成功"]
for i,t in enumerate(json.load(open(R/"data/quotes.json"))):
    add(f"q{i:02}",t,"home","g" if any(t.startswith(w) for w in WARM) else "a")
for e,d in json.load(open(R/"data/cell.json")).items():
    for v,l in d.items():
        for i,t in enumerate(l):add(f"{e}-{v}{i}",t,e,v,"sprint" if v=="x" else "")
# 本站新句：一本正經、平靜、結尾出乎意料。醫學內容都要是對的
N={
"home":["我沒有細胞核，所以我沒辦法改變自己。你有。先不要跟我炫耀。","我一生大約 120 天，其中一部分現在正在陪你看目錄。","我把今天要讀的都列出來了。列完覺得好像讀過了。","椅子已經坐熱了。這是今天的第一個成果。","我查了一下，沒有人是準備好才開始的。包括心跳。"],
"read":["這一段我看了三遍。第一遍用眼睛，第二遍用眼睛，第三遍也是。","我剛剛點了頭。不確定是懂了，還是頸部肌肉自己的決定。","課本說「顯而易見」。我看了一下四周。"],
"night":["凌晨的冰箱很亮。我們對看了一下，都沒有答案。","我現在不是清醒，是還沒有人通知我下班。","這個時間的字會自己移動。我尊重它們。"],
"pre":["讀書計畫我重排了三次。它現在非常完整，完整到不需要執行。","我把範圍分成會考的跟不會考的。現在它們是同一堆。"],
"eve":["明天這個時候，我就什麼都不用知道了。","我把鉛筆削好了。今晚有明確進展的只有它。"],
"time":["十分鐘可以做很多事。我剛剛用了其中一分鐘在想這件事。"],
"after":["剛剛那科現在還在我體內。代謝需要一點時間。"],
"probe":["摸底的意思是，先確認有沒有底。","這不是考試，是幫記憶點名。目前很安靜。"],
"no":["這個答案我也很喜歡。只是出題老師有別的想法。","我們離正解很近。它在隔壁。","我剛剛非常篤定。篤定跟正確原來是兩個系統。","題目沒有騙我。它只是看著我自己走過去。"],
"yes":["對了。我先不要動，怕它反悔。","答對了。先不要問我為什麼，我們正在慶祝。","這題是我自己會的。我需要一位證人。"],
"again":["這題又來了。它比我朋友還常聯絡我。","上次在這裡跌倒。這次我認得那塊地板，然後又跌了一次。"],
"retest":["隔了幾天它還在。我覺得這就是感情。"],
"end":["今天的知識已經入庫。庫存管理的部分我不敢保證。"],
"off":["今天先到這裡。剩下的交給睡著的那個我，他比較不會抱怨。"],
"ok5":["連對五題。我開始懷疑這份題目認識我。"],"ok10":["連對十題。現在換題目緊張了。"],
"bad3":["連錯三題。我們正在用排除法排除我。","連錯三題。至少我的誤差很穩定，流病說這叫 bias。"],
"idle":["你剛剛去哪裡我不問。我在原地流了一下。"],"back":["我以為你去念別的科系了。也不是不能理解。"],
"rest":["你坐了快一小時。我在小腿排隊，前面還有很多人。"],"soon":["考試快到了。我突然覺得房間的牆壁很有意思。"],
"high":["這個分數，我想拿回去給我的骨髓看。","幾乎都對。我確認過這不是夢，夢裡我寫不完。"],
"mid":["會的會，不會的不會。這份考卷非常公平。","一半會，一半不會。我目前以疊加態存在。"],
"low":["這份成績單我先代為保管。","分數不高，但資訊量很大。這句話我也對自己說過。"],
"free":["今天沒有東西到期。這句話我讀了兩遍，不敢動。"],"none":["這一頁不存在。我有時候也覺得自己是。"],
"stamp":["這節入境了。請在海馬迴右手邊排隊。","蓋章了。它現在是有身分的知識。"],
"pnone":["本人尚未與這個知識有任何私人往來。"],"pagain":["有入境紀錄。查不到目前住址。"],
"pkey":["它今天又來了。我開始考慮給它一副鑰匙。"],
"start":["我已經站在起跑線上了。鞋帶的部分再給我一點時間。"],
"timeup":["時間到了。它每次都很準時，這點我一直不太適應。"],
}
for e,l in N.items():
    for i,t in enumerate(l):add(f"n-{e}{i}",t,e,"a","sprint" if e in("pre","eve","time","after","start","timeup") else "")
S={"cardiopulmonary":["我每天都經過心臟。考試問它哪一瓣先關，我還是會停一下。","右心把我送去肺，肺把我送回來。沒有人問過我想去哪裡。"],
"neuroscience":["大部分的神經元不會再分裂了。請大家省著用，後面還有好幾章。"],
"digestive":["胃每天分泌鹽酸，還要保護自己不被消化。我也在努力做後面那件事。"],
"renal-endo-repro":["腎臟一天過濾約 180 公升，把需要的留下來。我讀了一天，留下來的是螢光筆。"],
"musculoskeletal":["肌肉沒有 ATP 就放不開。我懂，我也抓著這一頁很久了。"],
"micro-immuno":["大腸桿菌條件好的時候二十分鐘分裂一次。我的條件也很好，我找到了筆。"],
"parasitology":["絛蟲沒有消化道，直接用體表吸收。我把講義貼在臉上試過了，沒有。","有些寄生蟲要換三個宿主才長大。我換了三間咖啡廳。"],
"epidemiology":["我把讀書時間和成績畫成散佈圖。看起來像星空。","樣本數只有我一個人，但結論已經很明顯了。"],
"orgo":["我現在是椅形，沒有張力。請不要叫我翻面。","電子多的去找電子少的。我是電子少的那個，快來找我講重點。"],"chem":["我是限量試劑。書還有很多，先用完的是我。","讀書這件事 ΔG 小於零，只是活化能很高。"],"phys":["我現在是靜力平衡。合力是零，合力矩是零，進度也是零。","慣性定律說，躺著的會一直躺著。我是在尊重物理。"],"psych":["桌上有零食，我就坐在這裡。Skinner 會很滿意。","我的本我想睡，超我想讀書，自我在滑手機。"],"biostat":["我和及格之間的差異沒有達到統計顯著。樣本數是一，檢力很低。","平均值會被極端值拉走。我們班的平均是被我拉走的。"],
"biochem":["糖解作用走十步，淨賺兩個 ATP。我走十步，到了冰箱。"],"biochem1":["蛋白質會自己折好。我的棉被不會，我們的差別大概就在這裡。"],
"genbio":["細胞週期有檢查點。我的沒有，我直接到了期末。"],"intro-human":["人體要很多系統一起合作。今天有出席的只有消化系統。"],"nat-1":["國考會把全部再考一次。我以為我們已經和平分手了。"]}
for s,l in S.items():
    for i,t in enumerate(l):add(f"s-{s}{i}",t,"read","a","",[s])
# 條件句：數字都來自真實紀錄，條件不成立就不會出現
W=[("reopen","home","這組題目你開了第 {n} 次。它已經認得你的腳步聲。"),("missed","no","這題你錯過 {n} 次了。它應該付你房租。"),("hour","night","現在凌晨 {n} 點。我們兩個至少要有一個去睡覺。"),
("days","pre","還有 {n} 天。我算過了，扣掉吃飯、睡覺和算這件事，還是 {n} 天。"),("wrongs","home","錯題本有 {n} 題。它現在比我的聯絡人還多。"),("today","home","你今天做了 {n} 題。牆上的正字是我畫的，我的手有點痠。"),
("dawn","home","早上 {n} 點就開始讀書。我先確認一下，你還好嗎。"),("streak","home","連續第 {n} 天了。習慣正在形成，請不要驚動它。"),("due","home","有 {n} 項到期。它們在門口，我先假裝沒人在家。"),("away","back","你離開了 {n} 天。我的壽命大約 120 天，這個比例不算小。"),("stamped","home","護照上有 {n} 個章了。再多幾個，我們可以假裝是交換學生。")]
for w,e,t in W:add("w-"+w,t,e,"a","",None,w)
ids=[x["id"] for x in out];assert len(ids)==len(set(ids))
json.dump(out,open(R/"data/lines.json","w"),ensure_ascii=False,separators=(",",":"))
import collections;print(len(out),"句",dict(collections.Counter(x["v"] for x in out)))
