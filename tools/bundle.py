"""把每科的小檔案包成一個 data/<科目>/all.json，網站只抓這一個。改過 data/ 就要重跑：python3 tools/bundle.py"""
import datetime, functools, json, pathlib, re, subprocess, sys
sys.path.insert(0, str(pathlib.Path(__file__).parent))
import ref, lang
R = pathlib.Path(__file__).resolve().parent.parent / "data"

LANG = functools.lru_cache(None)(lang.build)
REF = functools.lru_cache(None)(ref.build)

def updated(f):
    """上課頁最後改動的日期：還沒提交的算今天"""
    g = lambda *a: subprocess.run(["git", *a, "--", str(f)], cwd=R.parent, capture_output=True, text=True).stdout.strip()
    return datetime.date.today().isoformat() if g("status", "--porcelain") else g("log", "-1", "--format=%cs")

NAT = {}
def nat(sid):
    """國考題對到這一科哪一節：{章:{節:[題號…]}}。是用文字比對的，畫面會寫「可能相關」"""
    if not NAT:
        for (s, i), (path, *_) in REF().items():
            if s != "nat-1": continue
            a = path.split("/")
            if len(a) > 1: NAT.setdefault(a[0], {}).setdefault(a[1], {}).setdefault(a[2] if len(a) > 2 else f"s{ref.SEC[i]}" if ref.SEC.get(i) else "", []).append(NK[i])
    return NAT.get(sid, {})
NK = {q["id"]: f"nat-1/{f.name.split('.')[0]}/{q['id']}" for f in sorted((R / "nat-1").glob("*.questions.json")) for q in json.loads(f.read_text(encoding="utf-8"))}

def build(d):
    out = {}
    L = LANG()[0].get(d.name, {})
    for f in sorted(d.iterdir()):
        if f.name in ("all.json", "lang.json", "en.txt", "mx.txt") or f.suffix not in (".json", ".txt", ".svg"): continue
        t = f.read_text(encoding="utf-8")
        out[f.name] = json.loads(t) if f.suffix == ".json" else t
        if f.name.endswith(".questions.json"):
            for q in out[f.name]:
                # lk：原題是哪一種（en 全英文、mx 中文為主、x 英文題幹配中文選項）；en、mx：補上的版本
                q["lk"] = "x" if lang.kind(q) == "mx" and lang.stem_en(q) else lang.kind(q)
                q.update(L.get(f"{f.name.split('.')[0]}/{q['id']}", {}))
                if (d.name, q["id"]) in REF(): q["r"] = REF()[(d.name, q["id"])]
    if nat(d.name): out["~nat"] = nat(d.name)
    out["~upd"] = {f.name.split(".")[0]: updated(f) for f in sorted(d.glob("*.teach.txt"))}
    return json.dumps(out, ensure_ascii=False, separators=(",", ":"))

def brief():
    """首頁、學習頁、「接著讀」只要知道每章有哪些步驟、幾節、多長，不用抓整包。
    {科/章:{st:[步驟],q:題數,tl:課文字數,lead:開頭那一句,s:[[節名,字數],…]}}，算法要和 assets/app.js 的 stepsOf、assets/keep.js 的 secs 一樣（.redesign/tests/brief.py 會逐章比對）"""
    u16 = lambda t: len(t.encode("utf-16-le")) // 2
    plain = lambda t: re.sub(r"\*\*|==", "", t)
    out = {}
    for s in json.loads((R / "index.json").read_text(encoding="utf-8"))["subjects"]:
        for c in s["chapters"]:
            if not c.get("ready") or c.get("nat"): continue
            d, i = R / s["id"], c["id"]; rd = lambda n: (d / f"{i}.{n}").read_text(encoding="utf-8")
            t = rd("teach.txt") if c.get("teach") else ""; n = rd("notes.txt") if c.get("notes") is not False else ""
            qs = [q for q in json.loads(rd("questions.json")) if not q.get("void") and not q.get("fig")]
            has = dict(teach=t, read=n, flow=c.get("flow"), cards=any(re.search(r"【[^】]+】", l) and re.search(r"==.+?==", l) for l in n.split("\n")), fig=c.get("figures"), pics=any(q.get("photo") for q in qs), quiz=qs)
            o = {"st": [k for k, v in has.items() if v], "q": len(qs)}
            if t:
                m = re.search(r"^> (.+)$", t, re.M); o["tl"] = u16(t)
                if m: o["lead"] = plain(m[1])
                o["s"] = [[plain(re.sub(r"^\d+\. ", "", b.split("\n")[0])), u16(re.sub(r"[#*|:\s-]", "", re.sub(r"^::(real|img|svg|q|draw|fig|pic) .*$", "", b, flags=re.M)))] for b in re.split(r"^## ", t, flags=re.M)[1:]]
            out[f'{s["id"]}/{i}'] = o
    return json.dumps(out, ensure_ascii=False, separators=(",", ":"))

if __name__ == "__main__":
    for d in sorted(p for p in R.iterdir() if p.is_dir()):
        (d / "all.json").write_text(build(d), encoding="utf-8")
        print(d.name, (d / "all.json").stat().st_size // 1024, "KB")
    (R / "brief.json").write_text(brief(), encoding="utf-8")
    print("brief", (R / "brief.json").stat().st_size // 1024, "KB")
