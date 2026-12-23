"""把每科的小檔案包成一個 data/<科目>/all.json，網站只抓這一個。改過 data/ 就要重跑：python3 tools/bundle.py"""
import datetime, functools, json, pathlib, subprocess, sys
sys.path.insert(0, str(pathlib.Path(__file__).parent))
import ref
R = pathlib.Path(__file__).resolve().parent.parent / "data"

REF = functools.lru_cache(None)(ref.build)

def updated(f):
    """上課頁最後改動的日期：還沒提交的算今天"""
    g = lambda *a: subprocess.run(["git", *a, "--", str(f)], cwd=R.parent, capture_output=True, text=True).stdout.strip()
    return datetime.date.today().isoformat() if g("status", "--porcelain") else g("log", "-1", "--format=%cs")

def build(d):
    out = {}
    for f in sorted(d.iterdir()):
        if f.name == "all.json" or f.suffix not in (".json", ".txt", ".svg"): continue
        t = f.read_text(encoding="utf-8")
        out[f.name] = json.loads(t) if f.suffix == ".json" else t
        if f.name.endswith(".questions.json"):
            for q in out[f.name]:
                if (d.name, q["id"]) in REF(): q["r"] = REF()[(d.name, q["id"])]
    out["~upd"] = {f.name.split(".")[0]: updated(f) for f in sorted(d.glob("*.teach.txt"))}
    return json.dumps(out, ensure_ascii=False, separators=(",", ":"))

if __name__ == "__main__":
    for d in sorted(p for p in R.iterdir() if p.is_dir()):
        (d / "all.json").write_text(build(d), encoding="utf-8")
        print(d.name, (d / "all.json").stat().st_size // 1024, "KB")
