#!/usr/bin/env python3
"""考點覆蓋：每一題的正解（反問題則看所有選項）用到的名詞，課文和重點裡有沒有出現。
這只是用詞比對，用來挑出「可能沒教到」的題目給人讀，不代表真的有教或沒教。
用法：cover.py            各科總表
      cover.py 科目 [章]  列出可能沒教到的題目"""
import json,re,sys,pathlib,collections
R=pathlib.Path(__file__).resolve().parent.parent/"data"
IX=json.loads((R/"index.json").read_text(encoding="utf-8"))
load=lambda p:json.loads(p.read_text(encoding="utf-8")) if p.exists() else []
NEG=re.compile(r"錯誤|不正確|有誤|不會|不屬|不包|何者非|何者不|並非|不是|最不|\bnot\b|\bexcept\b|incorrect|false|wrong",re.I)
STOP=set("the and of with from that which this are for not than into both only more less most following above correct incorrect true false all none their they has have been will can may when what during by in on at to is it as or an its".split())
STOPC=set("以上 皆是 皆非 下列 何者 正確 錯誤 敘述 關於 有關 主要 可以 不會 造成 導致 增加 減少 上升 下降 病人 可能 因為 所以 其中 最可 能為 或是 以及 位於 具有 同時 需要 經由 進入 產生 引起 發生".split())
def words(t):
    t=re.sub(r"<[^>]+>","",t);e={w.lower() for w in re.findall(r"[A-Za-z][A-Za-z0-9α-ω\-]{3,}",t)}-STOP
    z=set()
    for r in re.findall(r"[一-鿿]{2,}",t):z|={r[i:i+2] for i in range(len(r)-1)}
    return e,z-STOPC
DIC=[l.split("|")[:2] for l in (R.parent/"tools/terms.txt").read_text(encoding="utf-8").splitlines() if l.count("|")>=1 and not l.startswith("#")]
E2Z=collections.defaultdict(set)
for z,e in DIC:
    for w in re.findall(r"[a-z][a-z0-9\-]{3,}",e.lower()):E2Z[w].add(z.strip())
Z2E={z.strip():e.strip().lower() for z,e in DIC}
def stem_en(w):return re.sub(r"(ies|es|s|al|ar|ic|us|um|a|ous|ed|ing)$","",w)
def corpus(sid,cid=None):
    t=""
    for c in next(s for s in IX["subjects"] if s["id"]==sid)["chapters"]:
        if cid and c["id"]!=cid:continue
        for k in("teach.txt","notes.txt"):
            p=R/sid/f"{c['id']}.{k}"
            if p.exists():t+="\n"+p.read_text(encoding="utf-8")
    return re.sub(r"^::(q|img).*$",lambda m:m[0] if m[1]=="img" else "",t,flags=re.M).lower()
def score(q,C):
    """找正解裡的專有名詞；英文找不到就查中譯，中文只看對照表裡有的詞和四字以上的片段。"""
    a=q["answer"] if isinstance(q["answer"],list) else [q["answer"]]
    neg=bool(NEG.search(q["stem"]));o=q["options"]
    use=[x for i,x in enumerate(o) if neg or i in a]
    e,z=words(" ".join(map(str,use)));e2,z2=words(q["stem"]) if len(e)+len(z)<3 else (set(),set())
    e|=e2;z|=z2;n=len(e)*2+len(z)
    if not n:return 1,[]
    miss=[w for w in e if stem_en(w) not in C and not any(x in C for x in E2Z.get(w,()))]
    full=" ".join(map(str,use));mz=[w for w in z if w not in C and not any(w in k and v in C for k,v in Z2E.items() if k in full)]
    return 1-(2*len(miss)+len(mz))/n,miss+mz
def questions(sid):
    s=next(s for s in IX["subjects"] if s["id"]==sid);out=[]
    for c in s["chapters"]:
        for q in load(R/sid/f"{c['id']}.questions.json"):
            if q.get("options") and q.get("answer") is not None and "本站" not in q.get("source","") and "認圖" not in q.get("source",""):out.append((c["id"],q))
    for p in sorted((R/"nat-1").glob("*.questions.json")):
        for q in load(p):
            if q.get("b")==sid and q.get("answer") is not None and not q.get("void"):out.append(("國考 "+p.name.split(".")[0],q))
    return out
if __name__=="__main__":
    a=sys.argv[1:]
    if not a:
        for s in IX["subjects"]:
            if not any(c.get("teach") for c in s["chapters"]):continue
            C=corpus(s["id"]);n=collections.Counter()
            for c,q in questions(s["id"]):
                k="國考" if c.startswith("國考") else "校內";n[k]+=1;n[k+"低"]+=score(q,C)[0]<.6
            print(f"{s['title']:<14}{s['term']}  校內 {n['校內']:>4} 題，可能沒教到 {n['校內低']:>3}｜國考 {n['國考']:>4} 題，可能沒教到 {n['國考低']:>3}")
    else:
        C=corpus(a[0])
        for c,q in questions(a[0]):
            v,m=score(q,C)
            if v<.6 and (len(a)<2 or c==a[1] or a[1] in c):
                an=q["answer"] if isinstance(q["answer"],list) else [q["answer"]]
                print(f"[{q['id']}|{c}|{v:.1f}] {q['stem'][:170]} → {' / '.join(str(q['options'][i]) for i in an)[:130]} ｜缺：{' '.join(m[:8])}")
