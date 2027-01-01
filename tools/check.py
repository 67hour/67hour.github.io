"""檢查 data/ 的格式：python3 tools/check.py"""
import json, pathlib, sys
R = pathlib.Path(__file__).resolve().parent.parent / "data"
bad, n = [], 0
for s in json.loads((R / "index.json").read_text())["subjects"]:
    for c in s["chapters"]:
        if not c.get("ready") or c.get("nat"): continue
        d = R / s["id"]
        if c.get('notes') is not False and not (d / f'{c["id"]}.notes.txt').exists(): bad.append(f'缺少 {c["id"]}.notes.txt')
        for k in ("teach", "map") if c.get("teach") else ():
            if not (d / f'{c["id"]}.{k}.txt').exists(): bad.append(f'缺少 {c["id"]}.{k}.txt')
        ids = set()
        for q in json.loads((d / f'{c["id"]}.questions.json').read_text()):
            n += 1
            if q.get("accept"):
                ids.add(q["id"]); continue
            a = q["answer"] if isinstance(q["answer"], list) else [q["answer"]]
            if q["id"] in ids: bad.append(f'題號重複 {q["id"]}')
            ids.add(q["id"])
            if (not a and not q.get("void")) or any(not 0 <= i < len(q["options"]) for i in a): bad.append(f'答案超出範圍 {q["id"]}')
            if not q.get('void') and len(set(q["options"])) != len(q["options"]): bad.append(f'選項重複 {q["id"]}')
        for f in c.get("figures", []):
            j = json.loads((d / f"{f}.figure.json").read_text())
            if not (d / j["image"]).exists(): bad.append(f'缺少圖檔 {j["image"]}')
            if any(not (0 <= l["x"] <= 100 and 0 <= l["y"] <= 100) for l in j["labels"]): bad.append(f"標籤位置超出範圍 {f}")
import re as _re
occ = 0
draw = set(_re.findall(r"^  (\w+)\(\)\{", (R.parent/"assets/draw.js").read_text(encoding="utf-8"), _re.M)); pics = 0
for f in R.glob("*/*.teach.txt"):
    for l in f.read_text(encoding="utf-8").splitlines():
        m = _re.match(r"::(img|draw|real|svg) ([^|]+)\|(.*)", l)
        if not m: continue
        pics += 1
        if m[1] == "img" and not (R.parent/"assets/ax"/(m[2]+".webp")).exists(): bad.append(f"課文缺圖 {f.name} {m[2]}")
        if m[1] == "svg" and not (R.parent/"assets/pic"/(m[2]+".svg")).exists(): bad.append(f"課文缺示意圖 {f.name} {m[2]}")
        if m[1] == "draw" and m[2] not in draw: bad.append(f"沒有這張自繪圖 {f.name} {m[2]}")
        if m[1] == "real" and not _re.match(r"\d+x\d+@[^@|]+@(CC0|公有領域|CC BY(-SA)? ([234]\.0|2\.[15]))\|", m[3]): bad.append(f"照片沒有作者或授權 {f.name} {m[2]}")
        if not m[3].split("|")[-1].strip(): bad.append(f"圖沒有說明 {f.name} {m[2]}")
for f in R.glob("*/*.questions.json"):
    for q in json.loads(f.read_text(encoding="utf-8")):
        if q.get("source") == "切片認圖" and not (q.get("by") and q.get("lic") and q.get("page") and len(q["options"]) == len(q["why"]) == 4 and sum(not w for w in q["why"]) == 1): bad.append(f"切片題缺作者、授權或解析 {f.name} {q['id']}")
for f in R.glob("*/*.occ.json"):
    for o in json.loads(f.read_text(encoding="utf-8")):
        if not (R.parent/"assets/ax"/(o["n"]+".webp")).exists(): bad.append(f"認圖缺圖 {o['n']}")
        if len({l[0] for l in o["L"]}) != len(o["L"]) or len(o["L"]) < 4: bad.append(f"認圖選項不足或重複 {f.name} {o['n']}")
        for l in o["L"]:
            occ += l[5]
            if l[5] and not (l[4] and l[2] and l[3] and _re.fullmatch("[a-z0-9-]+", l[0])): bad.append(f"認圖標籤不完整 {o['n']} {l[1]}")
            if any(not (-1 <= b[0] <= 100 and -1 <= b[1] <= 100 and b[2] > 0 and b[3] > 0) for b in l[4]): bad.append(f"認圖標籤位置不對 {o['n']} {l[1]}")
for d in json.loads((R/"doubt.json").read_text(encoding="utf-8")):
    s, c, i = d["k"].split("/")
    if not any(q["id"] == i for q in json.loads((R/s/f"{c}.questions.json").read_text(encoding="utf-8"))): bad.append(f"疑問題找不到 {d['k']}")
from bundle import build
for d in R.iterdir():
    if d.is_dir() and (not (d / "all.json").exists() or (d / "all.json").read_text() != build(d)): bad.append(f"{d.name}/all.json 不是最新的，先跑 tools/bundle.py")
import re
for f in R.rglob("*"):
    if f.suffix in (".json", ".txt") and (m := re.search(r"學藝|組長|考古小隊|勘誤組員|逐字稿 ?\d{5}|[bB]1\d{8}\b", f.read_text())): bad.append(f"混進不該公開的內容 {f.name}：{m[0]}")
import shutil, subprocess
old = (R.parent/"assets/terms-data.js").read_text(); subprocess.run([sys.executable, str(R.parent/"tools/terms.py")], check=True, capture_output=True)
if (R.parent/"assets/terms-data.js").read_text() != old: bad.append("名詞對照不是最新的，已重新產生，請再跑一次")
if shutil.which("node"):
    for f in [*(R.parent/"assets").glob("*.js"), R.parent/"sw.js"]:
        r = subprocess.run(["node", "--check", str(f)], capture_output=True, text=True)
        if r.returncode: bad.append(f"程式語法錯誤 {f.name}：{r.stderr.splitlines()[-4:]}")
for f in R.glob("*/*.teach.txt"):
    t = f.read_text(encoding="utf-8")
    if m := re.search(r"^::order (.*)$", t, re.M):
        if sorted(m[1].split(","), key=int) != [str(i + 1) for i in range(len(re.findall(r"^## ", t, re.M)))]: bad.append(f"節的順序不對 {f.name}")
import learn
z = learn.zero(); g = learn.gloss(z); b, o = learn.more(); bad += learn.bad
if (R / "learn.json").read_text(encoding="utf-8") != json.dumps({"zero": z, "gloss": g, "books": b, "open": o}, ensure_ascii=False, separators=(",", ":")): bad.append("learn.json 不是最新的，先跑 tools/learn.py")
import maps
d, e = maps.build(); bad += e
if (R / "maps.json").read_text(encoding="utf-8") != json.dumps(d, ensure_ascii=False, separators=(",", ":"))+"\n": bad.append("maps.json 不是最新的，先跑 tools/maps.py")
import bundle, files
sw = (R.parent / "sw.js").read_text(encoding="utf-8"); N = re.search(r'N="(\d+)"', sw)[1]; F = files.build()
if set(re.findall(r"\?v=(\d+)", (R.parent / "index.html").read_text(encoding="utf-8"))) != {N}: bad.append("index.html 的 ?v= 和 sw.js 的 N 不一樣")
for u in json.loads(re.search(r"CORE=(\[.*?\])", sw, re.S)[1]):
    if u != "./" and u not in F: bad.append(f"sw.js 要存的 {u} 不在 files.json，新版會裝不起來")
if (R / "brief.json").read_text(encoding="utf-8") != bundle.brief(): bad.append("brief.json 不是最新的，先跑 tools/bundle.py")
if json.loads((R / "files.json").read_text(encoding="utf-8")) != F: bad.append("files.json 不是最新的，最後要跑 tools/files.py")
print("\n".join(bad) or f"通過，共 {n} 題，另有認圖 {occ} 題、課文圖 {pics} 張"); sys.exit(bool(bad))
