#!/usr/bin/env python3
"""題目的三種語言版本。原題不動，只補缺的版本，存成 data/<科目>/lang.json：{章/題號:{en:[題幹,選項…],mx:[…]}}
  en 全英文　　　　人工翻譯，放在 data/<科目>/en.txt，一行一題：章/題號<TAB>題幹<TAB>選項…（= 表示和原題一樣）
  mx 中文為主、專有名詞英文　　英文原題用：題幹取中譯並換回原題裡的英文名詞；選項是名詞就留英文，是句子才用中譯
中英對照由網站把英文和中文疊在一起，不另外存"""
import json,re,pathlib,sys,collections
R=pathlib.Path(__file__).resolve().parent.parent
HZ=re.compile("[\u4e00-\u9fff]");EN=re.compile("[A-Za-z]")
def kind(q):
    a=q["stem"]+" ".join(map(str,q.get("options",[])));h=len(HZ.findall(a));e=len(EN.findall(a));return "en" if h<=max(2,e*.04) else "mx"
def stem_en(q):return len(HZ.findall(q["stem"]))<=2 and len(EN.findall(q["stem"]))>8
def load():
    for f in sorted(R.glob("data/*/*.questions.json")):
        yield f.parent.name,f.name.split(".")[0],json.loads(f.read_text(encoding="utf-8"))
VERB=re.compile(r"\b(is|are|was|were|be|been|has|have|had|can|cannot|may|does|do|not|which|that|will|should|causes?|increases?|decreases?|occurs?|produces?|binds?|inhibits?|contains?|requires?|leads?|results?|makes?|becomes?|receives?|passes|enters?|to|by|because|when|if)\b",re.I)
def term(o):
    o=str(o).strip();return not HZ.search(o) and len(o.split())<=7 and not VERB.search(o)
def glossary():
    G=collections.defaultdict(collections.Counter)
    def put(z,e):
        z=re.sub(r"[（(].*?[)）]","",z).strip(" 。，、");e=re.sub(r"\(.*?\)","",e).strip(" .,;")
        if 2<=len(z)<=12 and HZ.search(z) and not re.search("[，。；、的和與是有]",z) and term(e) and 2<=len(e)<=48:G[z][e.lower()]+=1
    for s,c,l in load():
        for q in l:
            for a,b in zip(q.get("options") or [],q.get("ozh") or []):
                if b and term(a):put(str(b),str(a))
    for f in sorted(R.glob("data/*/*.notes.txt"))+sorted(R.glob("data/*/*.teach.txt")):  # 排好順序，不同電腦的結果才一樣
        t=f.read_text(encoding="utf-8")
        for z,e in re.findall(r"([\u4e00-\u9fff]{2,10})\s*[（(]\s*([A-Za-z][A-Za-z0-9 '\-]{2,40})\s*[)）]",t):
            for n in range(2,min(8,len(z))+1):put(z[-n:],e)
        for e,z in re.findall(r"([A-Za-z][A-Za-z0-9 '\-]{2,40})\s*[（(]([\u4e00-\u9fff]{2,10})[)）]",t):put(z,e)
    return G
# 從括號抓到、但意思不一樣的配對（例如「脂肪（Leptin）」），不能拿來替換
BAN='''情節記憶=episodic 下節=hypomere 反應=spontaneous 失智=dlb 失衡=dysbiosis 基因=operon 固醇=cholesterol 抗體=tsi 時間=duration 月經第一天=lnmp 核內=cowdry_type_a 標靶=tki 橫斷面=cross-sectional_study 世代=cohort_study 前瞻性世代=prospective_cohort_study 氧化=nadh 清醒=histamine 減速=variable 病毒=viral_infection 症候群=gbs 症狀=bpsd 症狀=negative 症狀=positive 白血病=cml 直接=conjugated 直腸=rectocele 神經=nervous_system 穿梭=glycerol-3-phosphate_shuttle 第一個=azt 細胞=cd3 細胞=parafollicular_cell 細胞=rod 纖維=bag 羧化=biotin 肌束=perimysium 肌纖維=endomysium 胃竇=gastrin 脂肪=leptin 腎上腺=addison 腫瘤=pancoast 腸胃=gastrointestinal_system 自體免疫=autoimmune_disease 蛋白=troponin 記憶=episodic_memory 路徑=ppp 過敏=allergic_disease 靜脈=venule 污染=contaminated_wound 單孔=sils 忽略=hemineglect 重鏈=heavy 次級濾泡=secondary 枕葉=occipital 額葉=frontal 顳葉=temporal 減毒活疫苗=attenuated'''
def build():
    G=glossary();zs=sorted(G,key=len,reverse=True);out=collections.defaultdict(dict);C=collections.Counter()
    hand={}
    for f in sorted(R.glob("data/*/en.txt")):
        for i,l in enumerate(f.read_text(encoding="utf-8").splitlines()):
            if l.strip() and not l.startswith("#"):p=l.split("\t");hand[(f.parent.name,p[0])]=p[1:]
    COMMON=set('cell cells muscle muscles bone bones nerve nerves blood heart brain drug drugs patient patients disease diseases infection infections acid normal increase decrease none all left right male female age time bacteria virus viruses protein proteins gene genes treatment diagnosis function structure water skin liver lung kidney stomach joint tissue child children'.split());NOT={tuple(x.replace('_',' ').split('=')) for x in BAN.split()}|{('控制','control'),('持續','continuous'),('重複感染','superinfection'),('第五病','parvovirus'),('玫瑰疹','hhv-6')}  # 括號裡是補充，不是同一個詞
    mh={}
    for f in sorted(R.glob("data/*/mx.txt")):
        for l in f.read_text(encoding='utf-8').splitlines():
            if l.strip() and not l.startswith('#'):a=l.split('\t');mh[(f.parent.name,a[0])]=a[1:]
    def fix(zh,src):
        n=0;low=src.lower();used=[]
        for z in zs:
            if z not in zh or re.search('[上下前後內外左右大小中]'+z,zh) or re.search(z+'[性炎症學腺管骨肌]',zh):continue
            for e in G[z]:
                if e in COMMON or any(e==b and a.endswith(z) for a,b in NOT):continue
                m=re.search(r"(?<![A-Za-z])"+re.escape(e)+r"(s|es)?(?![A-Za-z])",low)
                if m:
                    w=src[m.start():m.end()];w=w if w.isupper() or not m.start()==0 else w[0].lower()+w[1:] if len(w.split()[0])>3 and w.split()[0].lower() in ("the","which") else w
                    if any(u.lower().rstrip("s")==w.lower().rstrip("s") for u in used):continue  # 同一個英文不能代替兩個不同的中文詞
                    used.append(w);zh=zh.replace(z,f"\x00{len(used)-1}\x00");n+=1;break
        zh=re.sub("\x00(\\d+)\x00",lambda m:" "+used[int(m[1])]+" ",zh)
        return re.sub(r"\s+([，。？！、；：）])",r"\1",re.sub(r"([（，。、：；])\s+",r"\1",re.sub(" +"," ",zh))).strip(),n
    for s,c,l in load():
        for q in l:
            k=f"{c}/{q['id']}";o=[str(x) for x in q.get("options",[])];K=kind(q);C["全部"]+=1;r={}
            h=hand.get((s,k))
            if h:
                assert len(h) in (1,len(o)+1),(s,k,"選項數不符",len(h)-1,len(o))
                en=[h[0] if h[0]!="=" else q["stem"]]+[a if b=="=" else b for a,b in zip(o,h[1:]+["="]*(len(o)-len(h)+1))]
                assert len(en)==len(o)+1,(s,k,len(en),len(o));bad=[x for x in en if HZ.search(x)];assert not bad,(s,k,bad)
                r["en"]=en;C["英文版：翻譯"]+=1
            elif K=="en":C["英文版：原題"]+=1
            if K=="mx" and not stem_en(q):C["中文為主版：原題"]+=1
            elif (s,k) in mh:
                h=mh[(s,k)];r['mx']=[h[0]]+[a if b=='=' else b for a,b in zip(o,h[1:]+['=']*(len(o)-len(h)+1))];C['中文為主版：人工']+=1
            elif q.get("zh"):
                z=q.get("ozh") or [];st,n=fix(q["zh"],q["stem"]);op=[];ok=True
                for i,x in enumerate(o):
                    if term(x) or HZ.search(x) or not EN.search(x):op.append(x)
                    elif i<len(z) and z[i]:op.append(fix(z[i],x)[0])
                    else:ok=False;break
                if ok:r["mx"]=[st]+op;C["中文為主版：由中譯產生"]+=1
                else:C["缺中文為主版"]+=1
            elif HZ.search(q["stem"]):r["mx"]=[q["stem"]]+o;C["中文為主版：原題"]+=1  # 題幹很短、大多是英文名詞，本來就是中文題
            else:C["缺中文為主版"]+=1
            if r:out[s][k]=r
    for s in {x[0] for x in load()}:(R/f'data/{s}/lang.json').unlink(missing_ok=True)
    for s,d in out.items():(R/f"data/{s}/lang.json").write_text(json.dumps(d,ensure_ascii=False,separators=(",",":")),encoding="utf-8")
    return out,C
if __name__=="__main__":
    o,C=build();print(dict(C))
    if len(sys.argv)>1:
        import random;random.seed(int(sys.argv[1]));Q={(s,f"{c}/{q['id']}"):q for s,c,l in load() for q in l};P=[(s,k) for s in o for k in o[s] if "mx" in o[s][k]]
        for s,k in random.sample(P,16):print(s,k,"\n   原",Q[s,k]["stem"][:120],"\n   混",o[s][k]["mx"])
