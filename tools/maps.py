"""知識地圖：tools/maps.txt → data/maps.json。檢查連結、挑出考這個病的題目。
用法：python3 tools/maps.py；加 -v 列出「句子和那一節不太像」的，要人看"""
import collections, json, math, pathlib, re, sys
sys.path.insert(0, str(pathlib.Path(__file__).parent))
import ref
R = pathlib.Path(__file__).resolve().parent.parent / "data"
STAGE = ["正常", "壞掉", "表現", "檢查", "治療"]

def sections():
    """{科/章: {第幾節: (標題, 內文)}}"""
    out = {}
    for s in json.loads((R/"index.json").read_text(encoding="utf-8"))["subjects"]:
        for c in s["chapters"]:
            p = R/s["id"]/(c["id"]+".teach.txt")
            if p.exists():
                out[f"{s['id']}/{c['id']}"] = {i: (re.sub(r"^\d+\. ", "", b.partition("\n")[0]), b.partition("\n")[2]) for i, b in enumerate(re.split(r"^## ", p.read_text(encoding="utf-8"), flags=re.M)[1:], 1)}
    return out
def read(path=pathlib.Path(__file__).parent/"maps.txt"):
    out, err = [], []
    for n, l in enumerate(path.read_text(encoding="utf-8").split("\n"), 1):
        if not l.strip() or re.match(r"# ", l): continue
        if l.startswith("## "):
            a = l[3:].split("|", 4)
            if len(a) < 5: err.append(f"第 {n} 行少欄位"); continue
            out.append({"id": a[0], "t": a[1], "en": a[2], "sys": a[3], "re": a[4], "story": "", "n": [], "rel": []})
        elif l.startswith("> "): out[-1]["story"] = l[2:]
        elif l.startswith("= "): out[-1]["rel"] = l[2:].split(",")
        else:
            a = l.split("|", 2)
            if len(a) < 3 or a[0] not in STAGE or "#" not in a[1]: err.append(f"第 {n} 行格式不對：{l[:40]}"); continue
            k, i = a[1].split("#"); out[-1]["n"].append([STAGE.index(a[0]), k, int(i), a[2]])
    return out, err
def questions():
    out = []
    for f in sorted(R.glob("*/*.questions.json")):
        for q in json.loads(f.read_text(encoding="utf-8")):
            if q.get("void") or q.get("fig"): continue
            a = q.get("answer"); a = a if isinstance(a, list) else [a] if a is not None else []
            o, z = q.get("options", []), q.get("ozh") or []
            out.append((f"{f.parent.name}/{f.name.split('.')[0]}/{q['id']}", " ".join([q["stem"], q.get("zh") or "", *[x[i] for x in (o, z) for i in a if isinstance(i, int) and i < len(x) and x[i]]])))
    return out
def build(verbose=False):
    M, err = read(); S = sections(); Q = questions(); ids = {m["id"] for m in M}; ch = {}
    if len(ids) != len(M): err.append("代號重複")
    for m in M:
        for x in m["rel"]:
            if x not in ids: err.append(f"{m['id']} 的相關地圖不存在：{x}")
        for s, k, i, t in m["n"]:
            if i not in S.get(k, {}): err.append(f"{m['id']}：找不到 {k} 第 {i} 節"); continue
            if S[k][i][0] in ("想深一層", "國考還會問"): err.append(f"{m['id']}：{k}#{i} 不是課文的節")
            ch.setdefault(k, [])
            if m["id"] not in ch[k]: ch[k].append(m["id"])
        if not {0, 1, 4} <= {x[0] for x in m["n"]}: err.append(f"{m['id']} 少了正常、壞掉或治療")
        r = re.compile(m.pop("re"), re.I); m["q"] = [k for k, t in Q if r.search(t)]
        if len(m["q"]) < 5: err.append(f"{m['id']} 只找到 {len(m['q'])} 題")
    if verbose:
        for m in M:
            for s, k, i, t in m["n"]:
                W = set(ref.words(t)); C = {j: collections.Counter(ref.words(a+" "+b)) for j, (a, b) in S[k].items()}
                sc = {j: sum(1/(1+sum(w in c for c in C.values())) for w in W if w in C[j]) for j in C}
                hit = sum(w in C[i] for w in W)/len(W)
                if hit < .3 or max(sc.values()) > 1.6*sc[i]: print(f"  {m['id']}｜{k}#{i} {S[k][i][0]}｜{hit:.0%}｜較像 #{max(sc, key=sc.get)} {S[k][max(sc, key=sc.get)][0]}｜{t}")
    for m in M: m["n"] = sorted(([*x, S.get(x[1], {}).get(x[2], ("",))[0]] for x in m["n"]), key=lambda x: x[0])
    return {"maps": M, "ch": ch}, err
if __name__ == "__main__":
    d, err = build("-v" in sys.argv)
    for e in err: print("✗", e)
    if err: sys.exit(1)
    (R/"maps.json").write_text(json.dumps(d, ensure_ascii=False, separators=(",", ":"))+"\n", encoding="utf-8")
    print(len(d["maps"]), "張地圖", sum(len(m["n"]) for m in d["maps"]), "格，連到", len(d["ch"]), "章；題目", "、".join(f"{m['t']} {len(m['q'])}" for m in d["maps"]))
