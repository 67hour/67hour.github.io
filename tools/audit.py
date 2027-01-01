#!/usr/bin/env python3
"""題庫與教材的自動檢查：python3 tools/audit.py [--write]
--write 會更新 data/review.json（網站「教材查核」頁用的數字）和 docs/QUESTION_BANK_AUDIT.md。
這支程式只能抓格式和前後不一致，抓不到醫學錯誤；全部通過不代表內容正確。"""
import json,re,sys,pathlib,datetime,collections
R=pathlib.Path(__file__).resolve().parent.parent;D=R/"data";J=lambda p:json.loads(p.read_text(encoding="utf-8"))
IX=J(D/"index.json");SRC=J(D/"sources.json");ERR=J(D/"errata.json");DBT={x["k"] for x in J(D/"doubt.json")}
A=collections.OrderedDict((k,[]) for k in ["題號重複","沒有題幹","缺答案","答案超出範圍","單選題卻有多個答案","空白選項","選項重複","選項少於兩個","缺題目來源","翻譯選項數量不符","逐選項解析數量不符","正解被寫成錯的理由","錯誤選項沒寫理由","詳解寫的答案和正解不同","缺圖","課文引用不存在的題目","連結的章節不存在","引用不存在的來源","案例格式不完整","不可能的配分","有爭議題找不到","重複題的答案互相矛盾","缺詳解（校內）","缺詳解（國考）","題目重複收錄"])
FATAL=set(list(A)[:9])|{"逐選項解析數量不符","正解被寫成錯的理由","缺圖","課文引用不存在的題目","連結的章節不存在","引用不存在的來源","案例格式不完整","不可能的配分","有爭議題找不到","重複題的答案互相矛盾","翻譯選項數量不符"}
ans=lambda q:q["answer"] if isinstance(q.get("answer"),list) else [] if q.get("answer") is None else [q["answer"]]
subs={s["id"]:s for s in IX["subjects"]};chaps={(s["id"],c["id"]) for s in IX["subjects"] for c in s["chapters"]};allc={c for _,c in chaps}
Q={};ch=[];norm=lambda t:re.sub(r"[\W_]+","",t).lower();same=collections.defaultdict(list)
for s in IX["subjects"]:
    for c in s["chapters"]:
        f=D/s["id"]/f'{c["id"]}.questions.json'
        if not c.get("ready") or not f.exists():continue
        ids=set();L=J(f)
        for q in L:
            k=f'{s["id"]}/{c["id"]}/{q["id"]}';Q[k]=q;add=lambda t,x="":A[t].append(k+(f"：{x}" if x else ""))
            if q["id"] in ids:add("題號重複")
            ids.add(q["id"])
            if not (q.get("stem") or "").strip():add("沒有題幹")
            if not q.get("source"):add("缺題目來源")
            if q.get("image") and not re.match("https?:",q["image"]) and not (R/q["image"]).exists():add("缺圖",q["image"])
            if q.get("accept"):continue
            o=q.get("options") or [];a=q.get("answer");a=a if isinstance(a,list) else [] if a is None else [a]
            if len(o)<2:add("選項少於兩個")
            if not a and not q.get("void"):add("缺答案")
            if any(not isinstance(i,int) or not 0<=i<len(o) for i in a):add("答案超出範圍",a);continue
            if len(a)>1 and not q.get("any") and not re.search(r"複選|多選|選出所有|哪些|何者.*（多|all that apply",q["stem"]+q["source"]+str(q.get("note",""))+str(q.get("tags"))):add("單選題卻有多個答案",a)
            if any(not str(x).strip() for x in o):add("空白選項")
            if len({x.strip() for x in o})<len(o) and not q.get("void"):add("選項重複")
            for z in ("ozh",):
                if q.get(z) and len(q[z])!=len(o):add("翻譯選項數量不符",f"{z} {len(q[z])}/{len(o)}")
            w=q.get("why")
            if w:
                if len(w)!=len(o):add("逐選項解析數量不符",f"{len(w)}/{len(o)}")
                elif not q.get("void"):
                    if len(a)==1 and len(w)>2 and (w[a[0]] or "").strip() and sum(not (x or "").strip() for x in w)==1:add("正解被寫成錯的理由")
                    if any(not (w[i] or "").strip() for i in range(len(o)) if i not in a):add("錯誤選項沒寫理由")
            e=q.get("explain") or ""
            if not e.strip():add("缺詳解（國考）" if s["id"]=="nat-1" else "缺詳解（校內）")
            m=re.search(r"(?:答案(?:是|為|選)?|正解(?:是|為)?|故選|所以選|應選)\s*[（(]?([A-E])[)）]?(?![A-Za-z])",e)
            if m and len(a)==1 and "ABCDE".index(m[1])!=a[0]:add("詳解寫的答案和正解不同",m[0])
            same[norm(q["stem"])+"|"+"|".join(sorted(norm(x) for x in o))].append(k)
        ch.append((s,c,L))
for v in same.values():
    if len(v)>1:
        A["題目重複收錄"].append("、".join(v))
        aa={tuple(sorted(norm(Q[k]["options"][i]) for i in ans(Q[k]))) for k in v if Q[k].get("options")}
        if len(aa)>1:A["重複題的答案互相矛盾"].append("、".join(v))
for k in DBT:
    if k not in Q:A["有爭議題找不到"].append(k)
for e in ERR:
    for x in e["src"]:
        if x not in SRC:A["引用不存在的來源"].append(e["id"]+" "+x)
sent=vary=ncase=csrc=0
for s,c,L in ch:
    f=D/s["id"]/f'{c["id"]}.teach.txt'
    if not f.exists():continue
    ids={q["id"] for q in L};t=f.read_text(encoding="utf-8");at=f'{s["id"]}/{c["id"]}'
    for l in t.splitlines():
        if l.startswith("::q "):
            for x in l[4:].split(","):
                if x.strip() not in ids:A["課文引用不存在的題目"].append(f"{at}：{x.strip()}")
        if l.startswith("::vary "):
            vary+=1;P=dict(x.strip().split("|",1) for x in l[7:].split("||"))
            for x in P.get("來源","").split(","):
                if x.strip() and x.strip() not in SRC:A["引用不存在的來源"].append(f"{at}：{x.strip()}")
            if not {"現行"}&set(P) and not {"另一套"}&set(P):A["引用不存在的來源"].append(f"{at}：並列說法沒有寫現行")
        if l.startswith("::case "):
            ncase+=1;P=[x.strip() for x in l[7:].split("||")];ks=[x.strip() for x in P[-1].partition("|")[2].split(",") if x.strip()];csrc+=bool(ks)
            if len(P)!=5 or not all(P) or P[2].count(" > ")<2 or not P[-1].startswith("來源|"):A["案例格式不完整"].append(at)
            for x in ks:
                if x not in SRC:A["引用不存在的來源"].append(f"{at}：{x}")
        sent+=len([x for x in re.split("[。；;]",re.sub(r"^(::\w+|## .*|依據.*)","",l)) if len(x.strip())>5]) if not l.startswith(("::case","::q","::img","::real","::draw","::pic","::svg")) else 0
    for m in re.findall(r"\[\[([^\]]+)\]\]",t):
        p=m.split("/")
        if (len(p)>1 and tuple(p[-2:]) not in chaps) or (len(p)==1 and p[0] not in allc):A["連結的章節不存在"].append(f"{at}：{m}")
for m in IX.get("mocks",[]):
    p=sum(x["points"] for x in m["sections"]);n=sum(x["n"] for x in m["sections"])
    if any(x["points"]<=0 or x["n"]<=0 for x in m["sections"]) or not 0<p<=200:A["不可能的配分"].append(f'{m["title"]}：{p} 分 {n} 題')
taught=[(s,c,L) for s,c,L in ch if s["id"]!="nat-1" and (D/s["id"]/f'{c["id"]}.teach.txt').exists()]
READ=J(D/"read.json");touch=collections.defaultdict(lambda:[0,0,0])
for e in ERR:
    for a in {x["at"].split(".")[0] for x in e["edits"]}:touch[a][0]+=1;touch[a][1]+=bool(e["src"])
per=[]
for s in IX["subjects"]:
    L=[(c,q) for x,c,q in ch if x["id"]==s["id"]]
    if not L:continue
    T=[c for x,c,_ in taught if x["id"]==s["id"]];ks=[f'{s["id"]}/{c["id"]}' for c in T];nq=sum(len(q) for _,q in L)
    per.append({"id":s["id"],"t":s["title"],"ch":len(T),"read":sum(k in READ for k in ks),"q":nq,"ex":sum(bool((q.get("explain") or "").strip()) for _,l in L for q in l),"fix":sum(any(x["at"].startswith(s["id"]+"/") for x in e["edits"]) for e in ERR),"src":sum(bool(e["src"]) and any(x["at"].startswith(s["id"]+"/") for x in e["edits"]) for e in ERR),"vary":sum((D/s["id"]/f'{c["id"]}.teach.txt').read_text(encoding="utf-8").count("::vary") for c in T),"doubt":sum(k.startswith(s["id"]+"/") for k in DBT)})
tot={k:sum(p[k] for p in per) for k in ("ch","read","q","ex","vary","doubt")};tot.update(fix=len(ERR),src=sum(bool(e["src"]) for e in ERR),human=0,sent=sent,cases=ncase,casesrc=csrc,sources=len(SRC),subjects=len([p for p in per if p["id"]!="nat-1"]))
bad={k:v for k,v in A.items() if k in FATAL and v}
if "--write" in sys.argv:
    old=J(D/"review.json") if (D/"review.json").exists() else {}
    out={"at":str(datetime.date.today()),"total":tot,"subjects":per,"read":READ,"touch":touch,"audit":{k:len(v) for k,v in A.items()}}
    (D/"review.json").write_text(json.dumps(out,ensure_ascii=False,separators=(",",":")),encoding="utf-8")
    M=["# 題庫自動檢查報告","",f"產生日期：{out['at']}。由 `python3 tools/audit.py --write` 實際跑出來，請不要手改。","","**這份報告只檢查格式和前後是否一致。全部通過也不代表醫學內容正確。**","",f"檢查範圍：{len(Q)} 題（校內 {len(Q)-next(p['q'] for p in per if p['id']=='nat-1')} 題、國考 {next(p['q'] for p in per if p['id']=='nat-1')} 題），{len(taught)} 章課文。","","| 檢查項目 | 數量 | 一定要修 |","|---|---|---|"]
    M+=[f"| {k} | {len(v)} | {'是' if k in FATAL else '否，列出來人工看'} |" for k,v in A.items()]
    for k,v in A.items():
        if v:M+=["",f"## {k}（{len(v)}）",""]+[f"- `{x}`" for x in v[:40]]+([f"- 另外 {len(v)-40} 筆，跑工具可以看全部"] if len(v)>40 else [])
    (R/"docs").mkdir(exist_ok=True);(R/"docs/QUESTION_BANK_AUDIT.md").write_text("\n".join(M)+"\n",encoding="utf-8")
for k,v in A.items():
    if v:print(("✗ " if k in FATAL else "· ")+f"{k} {len(v)}："+"；".join(v[:4]))
print(json.dumps(tot,ensure_ascii=False));sys.exit(bool(bad))
