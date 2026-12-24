"""tools/terms.txt（中文|English|範圍=另一個說法）＋ tools/terms-en.txt（English|中文）→ assets/terms-data.js"""
import json
from pathlib import Path
R = Path(__file__).resolve().parent
zh, en, sc = {}, {}, {}
for n, l in enumerate((R/"terms.txt").read_text().splitlines(), 1):
    if not l.strip() or l[0] == "#": continue
    p = l.split("|"); assert len(p) in (2, 3) and p[0], (n, l)  # 英文留空＝這個詞保持中文
    assert p[0] not in zh, f"重複 {p[0]}"
    zh[p[0]] = p[1]
    if len(p) == 3: sc[p[0]] = dict(x.split("=") for x in p[2].split(";"))
for z, e in zh.items():
    if len(e) > 4 and e.lower() not in en: en[e.lower()] = z
for l in (R/"terms-en.txt").read_text().splitlines():
    if not l.strip() or l[0] == "#": continue
    e, z = l.split("|"); en[e if len(e) <= 4 else e.lower()] = z
(R.parent/"assets"/"terms-data.js").write_text("/* 由 tools/terms.py 產生，不要手改 */\nconst TERM_ZH=" + json.dumps(zh, ensure_ascii=False, separators=(",", ":")) + ",TERM_SCOPE=" + json.dumps(sc, ensure_ascii=False, separators=(",", ":")) + ",TERM_EN=" + json.dumps(en, ensure_ascii=False, separators=(",", ":")) + ";\n")
print("名詞", len(zh), "英文補中文", len(en))
