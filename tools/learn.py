"""把 zero.txt（從零開始）、gloss.txt（英文名詞）、gloss-zh.txt（中文名詞）、open.txt（開放教材）合成 data/learn.json：python3 tools/learn.py"""
import json, pathlib, re, sys
T = pathlib.Path(__file__).resolve().parent; R = T.parent
IX = json.loads((R/"data/index.json").read_text(encoding="utf-8"))
CH = {f'{s["id"]}/{c["id"]}': c["title"] for s in IX["subjects"] for c in s["chapters"]}
SUB = {s["id"] for s in IX["subjects"]}
bad = []
# 同一個字在同一科別章是別的意思，只在寫它的那一章點得到
ONE = set("receptor villus nucleus crypt spore capsid capsule induction reservoir host septum process graft vector".split())

def rows(n):
    p = T/n
    for i, l in enumerate(p.read_text(encoding="utf-8").splitlines() if p.exists() else [], 1):
        if l.strip(): yield i, l.rstrip()

def zero():
    out, k = {}, None
    for i, l in rows("zero.txt"):
        if l.startswith("# "):
            k = l[2:].strip() if re.fullmatch(r"# [a-z0-9-]+/[a-z0-9-]+", l) else None
            if k:
                if k not in CH: bad.append(f"zero.txt {i}：沒有這章 {k}")
                if k in out: bad.append(f"zero.txt {i}：重複 {k}")
                out[k] = {"pre": [], "t": []}
        elif l.startswith("< "):
            for p in l[2:].split(","):
                p = p.strip()
                if p not in CH or p == k: bad.append(f"zero.txt {i}：先讀的章不對 {p}")
                out[k]["pre"].append(p)
        elif k:
            a, _, b = l.partition("|")
            if not a or not b: bad.append(f"zero.txt {i}：少了說明")
            out[k]["t"].append([a, b])
    return out

def gloss(z):
    """{鍵: [[範圍…或空, 中文, 說明]…]}；從零開始裡寫了英文的名詞，在同一科也點得到"""
    out = {}
    for i, l in rows("gloss.txt"):
        if l[0] == "#": continue
        p = l.split("|")
        if len(p) != 3: bad.append(f"gloss.txt {i}：要三欄"); continue
        k, _, sc = p[0].partition("@"); sc = sc.split(",") if sc else []
        for x in sc:
            if x not in SUB and x not in CH: bad.append(f"gloss.txt {i}：範圍不對 {x}")
        for a in k.split(","):
            for old in out.get(a, []):
                if set(old[0]) & set(sc) or not sc and not old[0]: bad.append(f"gloss.txt {i}：重複 {a}")
            out.setdefault(a, []).append([sc, p[1], p[2]])
    # 中文名詞：詞[,別的寫法][@範圍]|英文|說明[|教它的章]。沒寫範圍就是大二下六科和病理、藥理
    blk = [s["id"] for s in IX["subjects"] if s.get("term") == "2-2" and s["id"] != "nat-1"] + [x for x in ("pathology", "pharmacology") if x in SUB]
    for i, l in rows("gloss-zh.txt"):
        if l[0] == "#": continue
        if l[0] == "!":  # 整個字跳過，免得切到中間（蛋白質裡的白質）
            for a in l[1:].split(","): out.setdefault(a, [])
            continue
        p = l.split("|")
        if len(p) not in (3, 4) or not all(p[:3]): bad.append(f"gloss-zh.txt {i}：要三或四欄"); continue
        k, _, sc = p[0].partition("@"); sc = sc.split(",") if sc else blk
        for x in sc + p[3:]:
            if x not in SUB and x not in CH: bad.append(f"gloss-zh.txt {i}：範圍不對 {x}")
        for a in k.split(","):
            if any(set(old[0]) & set(sc) for old in out.get(a, [])): bad.append(f"gloss-zh.txt {i}：重複 {a}")
            out.setdefault(a, []).append([sc, p[1], p[2], *p[3:]])
    for c, v in z.items():
        s = c.split("/")[0]
        for a, b in v["t"]:
            m = re.fullmatch(r"([^（]+)（([A-Za-z][A-Za-z \-]{3,})）", a)
            if m and not any(not x[0] or s in x[0] for x in out.get(m[2], [])): out.setdefault(m[2], []).append([[c if m[2] in ONE else s], m[1], b])
    for k in out: out[k].sort(key=lambda x: -max([len(y) for y in x[0]] or [0]))
    return out

def more():
    """每章的開放教材：{章: [[書的代號, 節名, 網址]…]}，書：{代號: [書名, 出版者, 授權]}"""
    bk, out, k = {}, {}, None
    for i, l in rows("open.txt"):
        if l.startswith("= "): a = l[2:].split("|"); bk[a[0]] = a[1:]
        elif l.startswith("# "):
            k = l[2:].strip() if l[2:].strip() in CH else None
            if k: out[k] = []
        elif k:
            a = l.split("|")
            if len(a) != 3 or a[0] not in bk or not a[2].startswith("https://"): bad.append(f"open.txt {i}：格式不對")
            out[k].append(a)
    return bk, out

if __name__ == "__main__":
    z = zero(); g = gloss(z); bk, mo = more()
    miss = [k for s in IX["subjects"] for c in s["chapters"] if c.get("teach") for k in [f'{s["id"]}/{c["id"]}'] if not z.get(k, {}).get("t")]
    if miss: bad.append(f"還沒有從零開始：{miss}")
    if bad: print("\n".join(bad)); sys.exit(1)
    (R/"data/learn.json").write_text(json.dumps({"zero": z, "gloss": g, "books": bk, "open": mo}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f'從零開始 {len(z)} 章、{sum(len(v["t"]) for v in z.values())} 則；名詞 {len(g)} 個；開放教材 {sum(map(len, mo.values()))} 條，{(R/"data/learn.json").stat().st_size//1024} KB')
