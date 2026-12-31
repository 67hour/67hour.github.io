#!/usr/bin/env python3
"""新教材進來時的第一步：挑對版本、把字抽出來、比對課文，列出「教材有、網站沒教」的地方。
只列給人（或 AI）讀，不會自動改課文。原文只留在 .intake/（不進 git，不會公開）。

  intake.py pick 清單.json…      Google Drive 搜尋結果 → 每個主題挑最新的一版，跳過做過的、標出不能外傳的
  intake.py read 檔案… [-s 科目] [-c 章]   pptx pdf docx txt md srt vtt → 逐頁文字＋缺口報告
  intake.py done 科目/章 檔案…   課文補完以後記帳，下次同一份就跳過
"""
import argparse, collections, datetime, hashlib, json, math, pathlib, re, shutil, subprocess, sys, tempfile
T = pathlib.Path(__file__).resolve().parent; R = T.parent; OUT = R/".intake"; LOG = T/"intake.txt"
sys.path.insert(0, str(T))
import cover

LOCK = re.compile(r"請勿(分享|外傳|轉傳|散布|公開)|不要外傳|禁止(外傳|轉載|散布)|勿外流|僅供.{0,20}(參考|使用)")
PRIV = re.compile(r"(組長|組員|製稿|審稿|審核|勘誤組?員?|學藝|授課老師|授課教師|講師|共筆組?)[ \t]*[:：][一-鿿、,，/／:：|&· \t]{2,80}|\b[bBmM]\d{9}\b|[\w.+-]+@[\w-]+\.[\w.]+|09\d{2}-?\d{3}-?\d{3}|[一-鿿]{2,4}\s*(老師|教授|醫師)(?=[^一-鿿]|$)")
# 網站擁有者說可以放的（2026-12-30）：113 生化考古那個資料夾，以及 114-1、114-2、115-1 的教材。姓名一樣要遮
OKAY = re.compile(r"1132\s*考古|114\s*-?\s*[12](?!\d)|115\s*-?\s*1(?!\d)")
EXT = {"pptx", "pdf", "docx", "txt", "md", "srt", "vtt"}

def log():
    return {l.split("|")[0]: l.split("|") for l in LOG.read_text(encoding="utf-8").splitlines() if l and l[0] != "#"} if LOG.exists() else {}
def sha(p): return hashlib.sha256(pathlib.Path(p).read_bytes()).hexdigest()[:12]

# ── 挑版本
def topic(t):
    t = re.sub(r"\.(pptx|pdf|docx|txt|md)$", "", t, flags=re.I)
    t = re.sub(r"[（(【\[]?(未審|終審版?|已審|審核?\s*v?\d*|初稿|定稿|更新?版?|最終版?|\d{3,4}\s*更新?)[)）】\]]?", "", t)
    return re.sub(r"[\s\-_／/、，.()（）]+", "", t).lower()
def rank(t, m):
    """終審 > 已審 > 沒寫 > 初稿、未審；同級看修改時間"""
    r = 0 if re.search(r"未審|初稿|草稿", t) else 3 if re.search(r"終審|定稿|最終", t) else 2 if re.search(r"審", t) else 1
    return r, m
def pick(files, since=""):
    seen, G = log(), collections.defaultdict(list); lock = []; other = []
    names = {}
    for f in files: names.update({x["id"]: x["title"] for x in json.loads(pathlib.Path(f).read_text(encoding="utf-8")).get("files", [])})
    for f in files:
        for x in json.loads(pathlib.Path(f).read_text(encoding="utf-8")).get("files", []):
            if x["mimeType"].endswith("folder"):
                if LOCK.search(x["title"]) and not OKAY.search(x["title"]): lock.append("資料夾：" + x["title"])
                continue
            if LOCK.search(w := x["title"] + " " + names.get(x.get("parentId", ""), "")) and not OKAY.search(w): lock.append(x["title"]); continue
            if x["modifiedTime"][:10] < since: continue
            e = x.get("fileExtension", "").lower()
            if e not in EXT: other.append(x["title"]); continue
            G[topic(x["title"])].append((rank(x["title"], x["modifiedTime"]), {"pptx": 2, "docx": 1}.get(e, 0), x))
    todo = []
    for k, v in sorted(G.items()):
        v.sort(key=lambda a: (a[0], a[1])); x = v[-1][2]
        key = hashlib.sha256(x["id"].encode()).hexdigest()[:12]
        if key in seen and seen[key][3] >= x["modifiedTime"][:10]: continue
        todo.append(x); print(f'{x["modifiedTime"][:10]}  {x["title"]}  [{x["id"]}]' + (f'  （{len(v)} 份，取這份）' if len(v) > 1 else ""))
        if rank(x["title"], "")[0] == 0: print("            ↑ 還沒審過，內容可能會改")
    print(f"\n要處理 {len(todo)} 份")
    if other: print("另外看（表格、文件、圖片）：" + "、".join(other[:20]))
    if lock: print("寫明不能外傳，要先問擁有者：" + "、".join(sorted(set(lock))))

# ── 抽文字
def ocr(img):
    return subprocess.run(["tesseract", str(img), "-", "-l", "chi_tra+eng", "--psm", "6"], capture_output=True, text=True).stdout if shutil.which("tesseract") else ""
def pages(p):
    e = p.suffix.lower()[1:]
    if e == "pptx":
        from pptx import Presentation
        def walk(sh):
            for s in sh:
                if s.shape_type == 6: yield from walk(s.shapes); continue
                if s.has_text_frame and s.text_frame.text.strip(): yield s.text_frame.text
                if getattr(s, "has_table", False) and s.has_table:
                    for r in s.table.rows: yield " | ".join(c.text for c in r.cells)
        for s in Presentation(p).slides:
            t = "\n".join(walk(s.shapes))
            if s.has_notes_slide and s.notes_slide.notes_text_frame and s.notes_slide.notes_text_frame.text.strip(): t += "\n〔備忘稿〕" + s.notes_slide.notes_text_frame.text
            yield t, False
    elif e == "pdf":
        P = subprocess.run(["pdftotext", "-layout", str(p), "-"], capture_output=True, text=True).stdout.split("\f")[:-1]
        for i, t in enumerate(P, 1):
            if len(re.sub(r"\s", "", t)) >= 40: yield t, False; continue
            with tempfile.TemporaryDirectory() as d:
                subprocess.run(["pdftoppm", "-r", "200", "-f", str(i), "-l", str(i), "-png", str(p), d + "/a"], capture_output=True)
                g = list(pathlib.Path(d).glob("*.png")); yield (ocr(g[0]) if g else t), True
    elif e == "docx":
        import docx
        d = docx.Document(p); b = []
        for x in d.element.body.iterchildren():
            if x.tag.endswith("}p"): b.append("".join(n.text or "" for n in x.iter() if n.tag.endswith("}t")))
            elif x.tag.endswith("}tbl"):
                for r in x.iter():
                    if r.tag.endswith("}tr"): b.append(" | ".join("".join(n.text or "" for n in c.iter() if n.tag.endswith("}t")) for c in r if c.tag.endswith("}tc")))
        b = [x for x in b if x.strip()]
        for i in range(0, len(b), 25): yield "\n".join(b[i:i + 25]), False
    else:
        t = p.read_text(encoding="utf-8", errors="replace")
        if e in ("srt", "vtt"): t = "\n".join(l for l in t.splitlines() if l.strip() and not re.match(r"\d+$|.*-->|WEBVTT", l))
        L = [x for x in t.splitlines() if x.strip()]
        for i in range(0, len(L), 40): yield "\n".join(L[i:i + 40]), False

# ── 和課文比對
LESS = [(s, c) for s in cover.IX["subjects"] for c in s["chapters"] if c.get("teach")]
TXT = {}
def body(k):
    if k not in TXT: TXT[k] = cover.corpus(*k.split("/"))
    return TXT[k]
COMMON = None
def common(w):
    """一般的醫學英文（headache、vomiting）：在題庫裡三科以上都出現過，或全站課文很多章都有，就不算新名詞"""
    global COMMON
    if COMMON is None:
        COMMON = collections.Counter()
        for s in cover.IX["subjects"]:
            if s["id"] == "nat-1": continue
            t = "".join(p.read_text(encoding="utf-8") for p in (cover.R/s["id"]).glob("*.questions.json")).lower() if (cover.R/s["id"]).is_dir() else ""
            COMMON.update(set(re.findall(r"[a-z][a-z\-]{2,}", t)))
    return COMMON[w.lower()] >= 3
def names(t):
    """這頁的專有名詞：英文字、縮寫，和對照表裡有的中文名詞"""
    t = re.sub(r"https?:\S+|www\.\S+", "", t)
    e = {w for w in re.findall(r"(?<![A-Za-z\-])[A-Za-z][A-Za-z0-9α-ω\-]{2,}(?<!-)", t) if w.lower() not in cover.STOP and not re.fullmatch(r"[a-z]{3}", w)}
    return e, {z for z in cover.Z2E if len(z) >= 2 and z in t}
def known(w, C):
    l = w.lower()
    return l in C or cover.stem_en(l) in C or any(z in C for z in cover.E2Z.get(l, ()))
def glossed(w, t, C):
    """同一頁寫成「中文（英文）」，而且那個中文課文有"""
    for m in re.finditer(r"([一-鿿]{2,8})\s*[（(][^（）()]{0,40}?" + re.escape(w), t):
        z = m[1]
        if any(z[i:] in C for i in range(len(z) - 1)): return True
    return False
def guess(P, sid):
    """整份最像哪幾章，以及每一頁各自像哪一章。在很多章都出現的字不算數；字太少的頁跟著前一頁"""
    ks = [f'{s["id"]}/{c["id"]}' for s, c in LESS if not sid or s["id"] == sid]
    N = [collections.Counter({x.lower() for x in e} | z) for e, z in map(names, P)]; W = sum(N, collections.Counter())
    hit = {w: [k for k in ks if w in body(k)] for w in W}; val = {w: math.log(1 + len(ks) / len(h)) for w, h in hit.items() if h}
    def score(C, cap):
        r = collections.Counter()
        for w, n in C.items():
            for k in hit[w]: r[k] += min(n, cap) * val[w]
        return r
    tot = score(W, 4); top = tot.most_common(6); mx = top[0][1] if top else 1; each = []
    for C in N:
        r = score(C, 1)
        for k in r: r[k] *= .7 + .3 * tot[k] / mx
        m = r.most_common(1); each.append(m[0][0] if m and m[0][1] >= 6 else each[-1] if each else top[0][0] if top else None)
    return top, each
def spans(each):
    o = []
    for i, k in enumerate(each, 1):
        if o and o[-1][2] == k: o[-1][1] = i
        else: o.append([i, i, k])
    return o
def read(files, sid, cid):
    done = log()
    for f in map(pathlib.Path, files):
        if f.suffix.lower()[1:] not in EXT: print(f"{f.name}：不支援這種檔案"); continue
        h = sha(f)
        if h in done: print(f"{f.name}：做過了（{done[h][1]}，{done[h][2]}）"); continue
        raw = list(pages(f)); P = []; hid = 0
        for t, _ in raw:
            t2, n = PRIV.subn("〔略〕", t); hid += n; P.append(t2)
        g, each = guess(P, sid); main = f"{sid}/{cid}" if sid and cid else None
        share = collections.Counter(each).most_common(1)[0] if each else (None, 0)
        if not main and g and (share[1] >= .6 * len(P) or g[0][1] > 2.5 * (g[1][1] if len(g) > 1 else 0)): main = g[0][0]
        if main: each = [main] * len(P)
        k = main or (g[0][0] if g else None)
        d = OUT/h; d.mkdir(parents=True, exist_ok=True)
        (d/"text.txt").write_text("".join(f"\n===== 第 {i} 頁{'（文字辨識，要對原圖）' if o else ''} =====\n{t.strip()}\n" for i, (t, (_, o)) in enumerate(zip(P, raw), 1)), encoding="utf-8")
        o = [f"# {f.name}", "", f"共 {len(P)} 頁，文字辨識 {sum(x[1] for x in raw)} 頁，遮掉姓名或聯絡方式 {hid} 處。", f"最像的章：" + "、".join(f"{a}（{b:.0f}）" for a, b in g[:3]), "比對的章：" + (main or "一份跨很多章，每頁各自比對"), "全文：" + str((d/"text.txt").relative_to(R)), ""]
        if LOCK.search(f.name + "\n" + "\n".join(P[:3])): o += ["**這份寫明不能外傳：擁有者說可以才放。**", ""]
        if k:
            if not main: o += ["## 每頁像哪一章", ""] + [f"- 第 {a}{f'–{b}' if b > a else ''} 頁：{c}" for a, b, c in spans(each)] + [""]
            S = body  # 同科別章也找一次，免得重複補
            sib = "\n".join(S(f'{s["id"]}/{c["id"]}') for s, c in LESS if s["id"] == k.split("/")[0] and (not main or f'{s["id"]}/{c["id"]}' != k)); rows = []; seen = set()
            for i, t in enumerate(P, 1):
                e, z = names(t); C = body(each[i - 1])
                miss = [w for w in sorted(e) if not known(w, C) and not common(w) and not glossed(w, t, C)]
                miss += [w for w in sorted(z) if w not in C and not known(cover.Z2E[w], C) and sum(w in body(f'{s["id"]}/{c["id"]}') for s, c in LESS) < 6]
                new = [w for w in miss if w.lower() not in seen and cover.stem_en(w.lower()) not in seen]; seen |= {w.lower() for w in new} | {cover.stem_en(w.lower()) for w in new}
                if new: rows.append((i, [w for w in new if not known(w, sib)], [w for w in new if known(w, sib)]))
            o += [f"## 全科都沒出現過的名詞（{sum(len(r[1]) for r in rows)} 個）", "", "用字比對，只是提醒去讀那一頁；寫法不同也會列進來。", ""]
            top = lambda w: bool(re.search(r"[A-Z0-9一-鿿]", w))
            o += [f"- 第 {i} 頁：" + "、".join(x for x in n if top(x)) for i, n, _ in rows if any(map(top, n))]
            low = [x for _, n, _ in rows for x in n if not top(x)]
            if low: o += ["", "一般英文字，多半不用補：" + "、".join(low)]
            if any(r[2] for r in rows): o += ["", "## 這一章沒有、同科別章有", ""] + [f"- 第 {i} 頁：" + "、".join(n) for i, _, n in rows if n]
            q = [i for i, t in enumerate(P, 1) if len(set(re.findall(r"(?m)^\s*[(（]?([A-E])\s*[)）.、]", t))) >= 4 and len(re.findall(r"[?？]|何者|下列|which of|except", t, re.I)) >= 2]
            if q: o += ["", f"## 像考題的頁：{'、'.join(map(str, q))}", "", "來源照實寫。學校考古是回憶版，有錯直接改對並寫 note；國考照抄。"]
            hot = [(i, l.strip()[:80]) for i, t in enumerate(P, 1) for l in t.splitlines() if re.search(r"會考|必考|考過|考古|愛考|常考|要記|要背|不考|不會考|老師(說|強調|提醒|特別)|★|※|[!！]{2}", l)]
            if hot: o += ["", "## 老師或共筆標的重點", ""] + [f"- 第 {i} 頁：{l}" for i, l in hot[:60]]
        (d/"report.md").write_text("\n".join(o) + "\n", encoding="utf-8"); print(f"{f.name}\n  → {main or '跨章：' + '、'.join(dict.fromkeys(each))}，{len(P)} 頁，報告 {(d/'report.md').relative_to(R)}")

def done(k, files):
    assert k in {f'{s["id"]}/{c["id"]}' for s, c in LESS}, "沒有這章 " + k
    if not LOG.exists(): LOG.write_text("# 處理過的教材：代碼|科目/章|處理日期|教材日期。只記代碼，不記檔名和人名\n", encoding="utf-8")
    L = log(); day = datetime.date.today().isoformat()
    with LOG.open("a", encoding="utf-8") as o:
        for f in files:
            p = pathlib.Path(f); h = sha(p) if p.exists() else hashlib.sha256(f.split("@")[0].encode()).hexdigest()[:12]
            o.write(f"{h}|{k}|{day}|{f.split('@')[1] if '@' in f else day}\n")
    print("記好", len(files), "份")

if __name__ == "__main__":
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter); a.add_argument("cmd", choices=["pick", "read", "done"]); a.add_argument("x", nargs="+"); a.add_argument("-s"); a.add_argument("-c"); a.add_argument("--since", default="", help="只看這天以後改過的，例如 2027-02-01"); v = a.parse_args()
    pick(v.x, v.since) if v.cmd == "pick" else read(v.x, v.s, v.c) if v.cmd == "read" else done(v.x[0], v.x[1:])
