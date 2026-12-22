"""考點卡：tools/know/<科目>.txt → data/<科目>/guide.json。用法 python3 tools/know.py
#### 標題 | 章 | 題號,題號 | 找同類題的關鍵字（正規表示式） | 標籤（可省略）
1 為什麼（可多行）　|表頭|表頭（第一列是表頭）　x 易錯　m 記法"""
import json, pathlib, re
B = pathlib.Path(__file__).resolve().parent.parent; D = B / "data"
raw = (D / "index.json").read_text(); ix = json.loads(raw)
for f in sorted((B / "tools/know").glob("*.txt")):
    sid = f.stem; Q = {}
    for p in (D / sid).glob("*.questions.json"):
        for q in json.loads(p.read_text()): Q[q["id"]] = q
    g = json.loads((D / sid / "guide.json").read_text()) if (D / sid / "guide.json").exists() else {"lessons": [], "know": []}
    g["know"] = [k for k in g["know"] if not k.get("g")]
    for blk in re.split(r"(?m)^#### ", f.read_text())[1:]:
        h, *ls = blk.strip().split("\n"); t, ch, ids, rx, *tag = [x.strip() for x in re.split(r" \| ", h)]
        re.compile(rx); k = {"id": len(g["know"]), "g": 1, "ch": [ch], "t": t, "hot": 1 if tag else 0, "test": [], "w": [], "b": None, "x": "", "m": None, "re": rx}
        if tag: k["tag"] = tag[0]
        for i in ids.split(","):
            q = Q[i.strip()]; a = q["answer"]; a = a if isinstance(a, list) else [a]
            neg = bool(re.search(r"不正確|錯誤|何者為非|不是|不屬|無法|不會|NOT|not |incorrect|EXCEPT|except|FALSE|false|wrong|何者非|無關", q["stem"]))
            k["test"].append([re.sub(r"（.*|第.*", "", q.get("source", "")).strip() or "考古", q.get("zh") or q["stem"], "；".join((q.get("ozh") or q["options"])[x] or q["options"][x] for x in a), int(neg)])
        for l in ls:
            if l.startswith("1 "): k["w"].append(l[2:])
            elif l.startswith("|"): k["b"] = (k["b"] or []) + [[c.strip() for c in l.strip("|").split("|")]]
            elif l[:2] == "x ": k["x"] = l[2:]
            elif l[:2] == "m ": k["m"] = l[2:]
            else: raise SystemExit(f"{sid} 看不懂：{l}")
        assert k["w"] and k["x"], t
        if k["b"]: assert len({len(r) for r in k["b"]}) == 1, t
        g["know"].append(k)
    (D / sid / "guide.json").write_text(json.dumps(g, ensure_ascii=False, separators=(",", ":")))
    next(s for s in ix["subjects"] if s["id"] == sid)["know"] = True
    print(sid, sum(1 for k in g["know"] if k.get("g")))
(D / "index.json").write_text(json.dumps(ix, ensure_ascii=False, indent=1))
