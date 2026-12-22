"""把每科的小檔案包成一個 data/<科目>/all.json，網站只抓這一個。改過 data/ 就要重跑：python3 tools/bundle.py"""
import json, pathlib
R = pathlib.Path(__file__).resolve().parent.parent / "data"

def build(d):
    out = {}
    for f in sorted(d.iterdir()):
        if f.name == "all.json" or f.suffix not in (".json", ".txt", ".svg"): continue
        t = f.read_text(encoding="utf-8")
        out[f.name] = json.loads(t) if f.suffix == ".json" else t
    return json.dumps(out, ensure_ascii=False, separators=(",", ":"))

if __name__ == "__main__":
    for d in sorted(p for p in R.iterdir() if p.is_dir()):
        (d / "all.json").write_text(build(d), encoding="utf-8")
        print(d.name, (d / "all.json").stat().st_size // 1024, "KB")
