#!/usr/bin/env python3
"""套用醫學內容修正，並留下勘誤紀錄 data/errata.json。
修正檔格式（一筆之間空一行）：
  @ 科目/章[.notes|.map|.q|.occ] | 類別 | 來源代號,來源代號
  - 原文（要和檔案裡的某一段完全一樣，而且只出現一次；開頭用 -* 表示全部取代）
  + 改成（可以接多行 +）
  ! 為什麼改
一筆可以有多組 -/+，也可以有多個 @（同一個錯誤出現在好幾個檔案）。已經套用過的會跳過。"""
import json,re,sys,pathlib,datetime
R=pathlib.Path(__file__).resolve().parent.parent;D=R/"data";LOG=D/"errata.json"
S=json.loads((D/"sources.json").read_text(encoding="utf-8"))
log=json.loads(LOG.read_text(encoding="utf-8")) if LOG.exists() else []
key=lambda e:json.dumps(e["edits"],ensure_ascii=False,sort_keys=True)
have={key(e) for e in log};bad=[];n=0
def target(t):
    m=re.match(r"([\w-]+)/([\w-]+)(?:\.(notes|map|teach|q|occ))?$",t);s,c,k=m.groups();k=k or "teach"
    return D/s/(f"{c}.questions.json" if k=="q" else f"{c}.occ.json" if k=="occ" else f"{c}.{k}.txt")
for fn in sys.argv[1:]:
    for b in re.split(r"\n\s*\n",pathlib.Path(fn).read_text(encoding="utf-8")):
        L=[l for l in b.split("\n") if l.strip() and l[0]!="#"]
        if not L:continue
        ed=[];cur=None;typ=src=why=""
        for l in L:
            if l[0]=="@":
                p=[x.strip() for x in l[1:].split("|")];cur=p[0]
                if len(p)>1:typ=p[1]
                if len(p)>2:src=p[2]
            elif l.startswith("- "):ed.append({"at":cur,"old":l[2:],"new":""})
            elif l.startswith("-* "):ed.append({"at":cur,"old":l[3:],"new":"","all":1})
            elif l.startswith("+"):e=ed[-1];e["new"]+=("\n" if e["new"] else "")+l[2:]
            elif l[0]=="!":why=l[1:].strip()
        so=[x.strip() for x in src.split(",") if x.strip()]
        for x in so:
            if x not in S:bad.append(f"沒有這個來源 {x}：{L[0]}")
        e={"id":f"E{len(log)+1:03d}","date":str(datetime.date.today()),"type":typ,"why":why,"src":so,"edits":ed}
        if key(e) in have:
            for x in log:
                if key(x)==key(e):x.update(type=typ,why=why,src=so)
            continue
        if not why or not ed:bad.append("缺原因或內容："+L[0]);continue
        T={};ok=1
        for x in ed:
            f=target(x["at"]);t=T.get(f) or f.read_text(encoding="utf-8");o,w=x["old"],x["new"]
            if f.suffix==".json":o,w=json.dumps(o,ensure_ascii=False)[1:-1],json.dumps(w,ensure_ascii=False)[1:-1]
            c=t.count(o)
            if c==0 and "**" not in o:  # 原文裡有粗體記號：忽略記號再找一次
                m=list(re.finditer(r"\*{0,2}".join(map(re.escape,o)),t))
                if len(m)==1:
                    a,b=m[0].span()
                    if t[a:b].count("**")%2:
                        if t[b:b+2]=="**":b+=2
                        elif t[a-2:a]=="**":a-=2
                    if t[a:b].count("**")%2==0:o=t[a:b];c=1
            if c==0 or (c>1 and not x.get("all")):bad.append(f"{x['at']} 找到 {c} 處：{x['old'][:46]}");ok=0;continue
            T[f]=t.replace(o,w)
        if ok:
            for f,t in T.items():
                if f.suffix==".json":json.loads(t)
                f.write_text(t,encoding="utf-8")
            log.append(e);have.add(key(e));n+=1
LOG.write_text("[\n"+",\n".join(json.dumps(e,ensure_ascii=False) for e in log)+"\n]\n",encoding="utf-8")
print(f"新套用 {n} 筆，累計 {len(log)} 筆")
if bad:print("沒套用：\n"+"\n".join(bad));sys.exit(1)
