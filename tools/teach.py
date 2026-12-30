#!/usr/bin/env python3
"""把補充內容放進課文，並記下每一段教到哪些國考題。
用法：teach.py 補充檔 科目
補充檔格式：
  # 章 節號            接著是要加的課文（放在該節第一個題目之前）
  # 章 節號 新標題     節號是最後一節的下一號時，新增一節（只能加在最後，前面的節號不變）
  @ 題號 題號          這一段教到的國考題（考的在這一節）
  + 【必背】…==…==…   加一張新的必背卡（只加新的行，舊卡不動）
  @ 章 節號: 題號…     寫在檔頭（第一個 # 以前），原本就有教的題目，可以寫「科目/章」指到別科"""
import sys,re,json,pathlib
R=pathlib.Path(__file__).resolve().parent.parent;D=R/"data";LED=R/"tools/taught.txt"
f,s=sys.argv[1:3];T=pathlib.Path(f).read_text(encoding="utf-8")
nat={q["id"] for p in (D/"nat-1").glob("*.questions.json") for q in json.loads(p.read_text(encoding="utf-8"))}
led={}
if LED.exists():
    for l in LED.read_text(encoding="utf-8").splitlines():
        if ":" in l and not l.startswith("#"):
            k,v=l.split(":");led.update({x:k for x in v.split()})
def mark(k,ids):
    p,n=k.rsplit("/s",1);b=(D/(p+".teach.txt")).read_text(encoding="utf-8")
    assert re.search(rf"^## {n}\. ",b,re.M),k
    for x in ids:
        assert x in nat,("沒有這題",x);led[x]=k
head,*B=re.split(r"^# (?=\S+ \d)",T,flags=re.M);later=[]
for l in head.splitlines():
    if l.startswith("@ "):
        a,ids=l[2:].split(":");c,n=a.split();later.append((f"{c if '/' in c else s+'/'+c}/s{n}",ids.split()))
for b in B:
    h,_,t=b.partition("\n");c,n,*title=h.split(None,2);n=int(n);p=D/s/(c+".teach.txt");o=p.read_text(encoding="utf-8")
    ls=t.strip("\n").split("\n");ids=[x for l in ls if l.startswith("@ ") for x in l[2:].split()];cards=[l[2:] for l in ls if l.startswith("+ ")];qs=[l for l in ls if l.startswith("::q ")]
    body="\n".join(l for l in ls if not re.match(r"@ |\+ |::q ",l)).strip()
    P=re.split(r"(?=^## )",o,flags=re.M);last=len(P)-1
    if title:
        i=next((i for i,x in enumerate(P) if x.startswith(f"## {n}. {title[0]}\n")),None)
        if i is None:
            assert n==last+1,(c,n,"只能加在最後",last)
            P[-1]=P[-1].rstrip("\n")+"\n\n";P.append(f"## {n}. {title[0]}\n{body}\n"+"".join(q+"\n" for q in qs))
    elif body:
        i=next(i for i,x in enumerate(P) if x.startswith(f"## {n}. "))
        if body.split("\n")[0] not in P[i]:
            k=re.search(r"^::q ",P[i],re.M);tail=re.search(r"\n*$",P[i])[0]
            m=re.search(r"^用這幾題確認你真的懂",P[i],re.M);k=m or k
            P[i]=P[i][:k.start()]+body+"\n"+P[i][k.start():] if k else P[i].rstrip("\n")+"\n"+body+(tail or "\n")
            if qs:P[i]=P[i].rstrip("\n")+"\n"+"\n".join(qs)+tail
    p.write_text("".join(P),encoding="utf-8")
    if cards:
        q=D/s/(c+".notes.txt");N=q.read_text(encoding="utf-8").split("\n")
        new=[x for x in cards if x not in N]
        if new:
            j=max(i for i,x in enumerate(N) if x.startswith("【"));N[j+1:j+1]=[y for x in new for y in("",x)];q.write_text("\n".join(N),encoding="utf-8")
    if ids:later.append((f"{s}/{c}/s{n}",ids))
for k,ids in later:mark(k,ids)
g={}
for x,k in led.items():g.setdefault(k,[]).append(x)
key=lambda k:(k.rsplit("/s",1)[0],int(k.rsplit("/s",1)[1]))
LED.write_text("# 考點對照帳：這一節教到了哪些國考題。逐題讀過才記，不是用字比對的\n"+"".join(f"{k}: {' '.join(sorted(g[k]))}\n" for k in sorted(g,key=key)),encoding="utf-8")
all_=[q for p in (D/"nat-1").glob("*.questions.json") for q in json.loads(p.read_text(encoding="utf-8")) if q.get("b")==s and q.get("answer") is not None]
miss=[q["id"] for q in all_ if q["id"] not in led]
print(s,"國考",len(all_),"題，已對到課文",len(all_)-len(miss),"｜還沒：",*miss)
