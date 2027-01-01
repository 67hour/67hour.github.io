"""網站會用到的每個檔案和它的內容指紋（data/files.json）。換版時瀏覽器只抓指紋不一樣的檔案。
改過任何檔案、換過版本號，最後都要跑一次：python3 tools/files.py（check.py 會檢查有沒有忘記）"""
import hashlib, json, pathlib, re
R = pathlib.Path(__file__).resolve().parent.parent
def build():
    l = [R / "index.html", R / "privacy.html", R / "manifest.webmanifest", *(f for f in (R / "assets").rglob("*") if f.suffix != ".txt"), *(f for f in (R / "data").glob("*.json") if f.name != "files.json")]
    # 每科只用得到 all.json 和圖片，其他小檔已經包在 all.json 裡
    l += [f for f in (R / "data").glob("*/*") if f.name == "all.json" or f.suffix not in (".json", ".txt")]
    # ~v：這份清單屬於哪一版，sw.js 會核對，拿到別版的清單就不安裝
    return {"~v": re.search(r'N="(\d+)"', (R / "sw.js").read_text(encoding="utf-8"))[1]} | {f.relative_to(R).as_posix(): hashlib.sha256(f.read_bytes()).hexdigest()[:10] for f in sorted(l) if f.is_file()}
if __name__ == "__main__":
    d = build(); p = R / "data/files.json"; p.write_text(json.dumps(d, separators=(",", ":"), ensure_ascii=False), encoding="utf-8")
    print(len(d), "個檔案", p.stat().st_size // 1024, "KB")
