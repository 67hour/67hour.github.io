"""把每科的小檔案包成一個 data/<科目>/all.json，網站只抓這一個。改過 data/ 就要重跑：python3 tools/bundle.py"""
import datetime, functools, json, pathlib, subprocess, sys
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

if __name__ == "__main__":
    for d in sorted(p for p in R.iterdir() if p.is_dir()):
        (d / "all.json").write_text(build(d), encoding="utf-8")
        print(d.name, (d / "all.json").stat().st_size // 1024, "KB")
