"""每題對到上課頁的哪一節，答錯後可以直接回去讀。bundle.py 會呼叫，結果寫進 all.json 的 r：[路徑, 標題]"""
import json, math, pathlib, re, collections
R = pathlib.Path(__file__).resolve().parent.parent / "data"
TH, SC = .44, 22
TO = {"biochem": ["biochem1", "biochem"], "micro": ["micro-immuno"], "para": ["parasitology"], "ph": ["epidemiology"]}
BODY = ["intro-human", "musculoskeletal", "cardiopulmonary", "neuroscience", "digestive", "renal-endo-repro"]
def words(t):
    t = re.sub(r"[*=`|]", " ", t.lower()); w = [x for x in re.findall(r"[a-z][a-z0-9-]{2,}", t)]
    for s in re.findall(r"[\u4e00-\u9fff]{2,}", t): w += [s[i:i+2] for i in range(len(s)-1)]
    return w
def text(q):
    a = q.get("answer"); a = a if isinstance(a, list) else [a] if a is not None else []; o = q.get("options", [])
    return " ".join([q["stem"], q.get("zh") or "", *[o[i] for i in a if i < len(o)] * 2, q.get("explain") or ""])
SEC = {}  # 只對到整章的國考題，最接近的那一節（給「國考可能相關」用）
def build():
    idx = json.loads((R/"index.json").read_text(encoding="utf-8")); S = []; direct = {}; TT = {(s["id"], c["id"]): c["title"] for s in idx["subjects"] for c in s["chapters"]}
    for s in idx["subjects"]:
        for c in s["chapters"]:
            p = R/s["id"]/(c["id"]+".teach.txt")
            if not p.exists(): continue
            qs = {q["id"]: q for q in json.loads((R/s["id"]/(c["id"]+".questions.json")).read_text(encoding="utf-8"))}
            for i, b in enumerate(re.split(r"^## ", p.read_text(encoding="utf-8"), flags=re.M)[1:], 1):
                t, _, body = b.partition("\n"); t = re.sub(r"^\d+\. ", "", t)
                ids = [x.strip() for l in re.findall(r"^::q (.*)$", body, re.M) for x in l.split(",")]
                if t != "想深一層":
                    for x in ids: direct.setdefault((s["id"], x), (s["id"], c["id"], i, t))
                if t == "想深一層": continue
                near = " ".join(text(qs[x]) for x in ids if x in qs)
                S.append(((s["id"], c["id"], i, t), collections.Counter(words((c["title"]+" "+t+" ")*2+body)) + collections.Counter(set(words(near)))))
    df = collections.Counter(w for _, c in S for w in c); N = len(S); av = sum(sum(c.values()) for _, c in S)/N
    idf = {w: math.log(1+(N-n+.5)/(n+.5)) for w, n in df.items()}; L = [sum(c.values()) for _, c in S]
    def best(q, ok):
        W = sorted(set(words(text(q))) & idf.keys()); top = (0, None); full = sum(idf[w] for w in W) or 1  # 排序和四捨五入：不同電腦算出來要一樣
        for (k, c), n in zip(S, L):
            if not ok(k): continue
            sc = round(sum(idf[w]*c[w]*2.2/(c[w]+1.2*(.4+.6*n/av)) for w in W if w in c), 6)
            if sc > top[0]: top = (sc, k)
        return top[1], round(top[0]/full, 6), top[0]
    out = {}
    PIN, have = {}, {k: k for k, _ in S}
    for l in (R.parent/"tools/pins.txt").read_text(encoding="utf-8").splitlines():
        if l and l[0] != "#":
            s, i, p = l.split(); a, n = p.rsplit("/s", 1); k = next((x for x in have if x[0]+"/"+x[1] == a and x[2] == int(n)), None)
            if k: PIN[(s, i)] = k
    for f in sorted(R.glob("*/*.questions.json")):
        sid, cid = f.parent.name, f.name.split(".")[0]
        for q in json.loads(f.read_text(encoding="utf-8")):
            k = direct.get((sid, q["id"]))
            if not k and sid == "nat-1":
                to = TO.get(cid) or ([q["b"]] if q.get("b") in BODY else BODY)
                if cid in ("path", "pharm"): to = BODY+["micro-immuno"]
                k, r, sc = best(q, lambda k: k[0] in to)
                if r < (.75 if cid in ("path", "pharm") else TH) or sc < SC: SEC[q["id"]] = k and k[2]; k = (k[0], k[1], 0, TT[k[:2]]) if k and cid not in ("path", "pharm", "micro") and r > .27 and sc > 14 else None
            elif not k: k = PIN.get((sid, q["id"])) or best(q, lambda k: k[:2] == (sid, cid))[0]
            if k: out[(sid, q["id"])] = [f"{k[0]}/{k[1]}"+(f"/s{k[2]}" if k[2] else ""), k[3]]
    # 逐題讀過、確定課文有教的（tools/taught.txt），蓋掉用文字比對的結果。第三個值 1＝對過
    T = {f"{s}/{c}/s{i}": t for (s, c, i, t), _ in S}
    for l in (R.parent/"tools/taught.txt").read_text(encoding="utf-8").splitlines():
        if l.startswith("#") or ":" not in l: continue
        k, ids = l.split(":")
        for x in ids.split(): out[("nat-1", x)] = [k, T[k], 1]; SEC.pop(x, None)
    return out
if __name__ == "__main__":
    import random; o = build(); T = collections.Counter(k[0] for k in o); print(T)
    A = {(f.parent.name, q["id"]): (f.name, q) for f in R.glob("nat-1/*.questions.json") for q in json.loads(f.read_text(encoding="utf-8"))}
    print(collections.Counter(A[k][0].split(".")[0] for k in o if k in A)); random.seed(4)
    for k in random.sample([k for k in o if k in A], 45): print(A[k][0][:7], A[k][1]["stem"][:48].replace("\n", " "), "→", *o[k])
