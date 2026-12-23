"""裁出標題用的字：平時是思源宋體 SemiBold，衝刺是思源黑體 Black。改了科目、章節名或首頁文案就重跑：python3 tools/font.py"""
import json, pathlib, re, subprocess, sys
R = pathlib.Path(__file__).resolve().parent.parent
SRC = pathlib.Path("/usr/share/fonts/opentype/noto")
OUT = {"serif": "NotoSerifCJK-SemiBold.ttc", "black": "NotoSansCJK-Black.ttc"}
def chars():
    ix = json.loads((R/"data/index.json").read_text(encoding="utf-8"))
    t = "".join(s["title"]+"".join(c["title"] for c in s["chapters"]) for s in ix["subjects"])
    t += "".join(m["title"] for m in ix.get("mocks", [])) + "".join(x["title"] for x in ix["terms"])
    # 考題主題會出現在衝刺首頁的大標
    for f in R.glob("data/*/*.questions.json"):
        for q in json.loads(f.read_text(encoding="utf-8")): t += "".join(q.get("tags") or [])
    # 首頁程式裡的中文字
    s = (R/"assets/app.js").read_text(encoding="utf-8")
    for a, b in re.findall(r"/\* 首頁文案開始 \*/(.*?)/\* 首頁文案結束 \*/()", s, re.S): t += a
    # 各頁的 h1、圖解課標題
    t += "".join(re.findall(r'el\("h1",\{[^}]*\},([^\n]{0,80})', s))
    # 實力頁和衝刺頁的標題是拼出來的，整份的中文字都收（註解除外）
    for f in ("passport.js", "sprint.js"):
        t += "".join(re.findall(r"[\u3400-\u9fff]", re.sub(r"/\*.*?\*/", "", (R/"assets"/f).read_text(encoding="utf-8"), flags=re.S)))
    # 首頁的語錄也用標題字，每次隨機一句
    t += "".join(x["t"] for x in json.loads((R/"data/lines.json").read_text(encoding="utf-8")))
    for f in R.glob("data/*/guide.json"): t += "".join(l["t"] for l in json.loads(f.read_text(encoding="utf-8")).get("lessons", []))
    for x in ix["subjects"]: t += "".join(y["title"] for y in x.get("sets") or [])
    t += "".join(map(chr, range(32, 127))) + "，。、：；？！（）「」．·—–…→−％０１２３４５６７８９一二三四五六日月年週天分題章節科學期考前後上下大中小"
    return sorted({c for c in t if c.isprintable()})
def lessons():
    """上課每一節的標題也用宋體"""
    t = "".join(l for f in R.glob("data/*/*.teach.txt") for l in f.read_text(encoding="utf-8").splitlines() if l.startswith("## "))
    return {c for c in t if c.isprintable()}
if __name__ == "__main__":
    B = set(chars()); A = B | lessons()
    for n, f in OUT.items():
        C = "".join(sorted(A if n == "serif" else B)); (R/f"assets/fonts/{n}.txt").write_text(C, encoding="utf-8")
        i = subprocess.run(["fc-scan", "--format", "%{index}|%{family[0]}\n", str(SRC/f)], capture_output=True, text=True).stdout.splitlines()
        k = next(x.split("|")[0] for x in i if x.endswith(" TC"))
        o = R/f"assets/fonts/{n}.woff2"
        subprocess.run([sys.executable, "-m", "fontTools.subset", str(SRC/f), f"--font-number={k}", f"--text-file={R/f'assets/fonts/{n}.txt'}", "--flavor=woff2", "--layout-features=kern,palt,halt,liga", "--desubroutinize", f"--output-file={o}"], check=True)
        print(n, len(C), "字", o.stat().st_size//1024, "KB")
