#!/usr/bin/env python3
"""由資料產生 docs/MEDICAL_ERRATA.md 和 docs/MEDICAL_REVIEW.md，數字不要手改：python3 tools/report.py"""
import json,re,pathlib,collections
R=pathlib.Path(__file__).resolve().parent.parent;D=R/"data";J=lambda n:json.loads((D/n).read_text(encoding="utf-8"))
E,S,V,B,IX=J("errata.json"),J("sources.json"),J("review.json"),J("doubt.json"),J("index.json");T=V["total"]
name={f'{s["id"]}/{c["id"]}':f'{s["title"]}・{c["title"]}' for s in IX["subjects"] for c in s["chapters"]}
c=lambda t:re.sub(r"\s*(?:>|\|\|)\s*$","",re.sub(r"^::vary .*$","（加上兩種說法的對照）",t,flags=re.M)).replace("**","").replace("==","").replace("\n","<br>").replace("|","／").strip() or "（刪掉）"
cite=lambda k:f'[{S[k]["publisher"]}《{S[k]["title"]}》{S[k].get("section","")}]({S[k]["url"]})'
M=["# 醫學內容勘誤紀錄","",f"共 {len(E)} 筆，已全部修正。{T['src']} 筆附上打開對照過的來源，{T['fix']-T['src']} 筆來源待補。沒有任何一筆經過老師或真人確認。","","由 `python3 tools/report.py` 從 `data/errata.json` 產生。網站上在「教材查核 → 勘誤紀錄」可以搜尋。",""]
for e in E:
    at=sorted({x["at"].split(".")[0] for x in e["edits"]});M+=[f'## {e["id"]}　{"、".join(name.get(a,a) for a in at)}',"",f'{e["date"]}　{e["type"]}　狀態：已修正','',"| 原本 | 改成 |","|---|---|"]+[f'| {c(x["old"])} | {c(x["new"])} |' for x in e["edits"]]+["",f'- 為什麼：{e["why"]}',"- 根據："+("；".join(map(cite,e["src"])) or "**來源待補**"),""]
(R/"docs/MEDICAL_ERRATA.md").write_text("\n".join(M),encoding="utf-8")
M=["# 醫學教材審查紀錄","",f"更新日期：{V['at']}。表格由 `python3 tools/report.py` 產生。","","## 這次審查做了什麼，沒做什麼","",
f"- 做了：AI 讀完 {T['read']} 章課文全文（大一上到大四下所有有課文的章節，沒有抽樣；大三的疾病科目和大四共 99 章是 2027-01-01 新寫，另外請 GPT 看過一遍），專門找說得太絕對、過時、前後矛盾、因果講錯的句子。",
"- 做了：把重點、心智圖和校內題目詳解裡含有「一定、只有、唯一、全部、都是、不可能」等字的句子列出來逐句看，共 558 句。",
"- 做了：比對題幹相同但答案文字不同的 43 組題目（多半是「下列何者正確」這種共用題幹），沒有發現互相矛盾。",
f"- **沒做**：沒有把每一句都拿去對來源。課文約 {T['sent']} 個句子，實際對過來源的只有 {T['src']} 筆修正相關的句子。",
"- **沒做**：校內題目的答案沒有逐題重新驗證；一階國考 2,400 題的答案照考選部公告，沒有另外審查。",
"- **沒做**：沒有任何老師、醫師或其他真人查核過。","- 資料來源以可以公開打開的開放教科書（OpenStax）、同儕審查論文和官方文件為主，沒有對照 Guyton、Robbins 等付費教科書。","",
"## 各科進度","","| 科目 | 章 | AI 通讀 | 真人查核 | 修正 | 有來源 | 兩種說法並列 | 爭議題 |","|---|---|---|---|---|---|---|---|"]
M+=[f'| {p["t"]} | {p["ch"]} | {p["read"]} | 0 | {p["fix"]} | {p["src"]} | {p["vary"]} | {p["doubt"]} |' for p in V["subjects"] if p["id"]!="nat-1"]
M+=[f'| 合計 | {T["ch"]} | {T["read"]} | 0 | {T["fix"]} | {T["src"]} | {T["vary"]} | {T["doubt"]} |',"","一筆修正可能同時改到兩科，所以各科相加會比合計多。","","## 每章紀錄","","| 章 | AI 通讀日期 | 修正筆數 | 有來源 | 真人查核 |","|---|---|---|---|---|"]
M+=[f'| {name[k]} | {d} | {V["touch"].get(k,[0,0])[0]} | {V["touch"].get(k,[0,0])[1]} | 沒有 |' for k,d in V["read"].items()]
M+=["","## 考試說法和現行說法並列的地方",""]
for k in V["read"]:
    for l in (D/f"{k}.teach.txt").read_text(encoding="utf-8").splitlines():
        if l.startswith("::vary "):
            P=dict(x.strip().split("|",1) for x in l[7:].split("||"));M+=[f"- **{name[k]}**"]+[f"  - {a}：{c(b) if a!='來源' else '；'.join(cite(z.strip()) for z in b.split(',') if z.strip())}" for a,b in P.items()]
M+=["","## 還沒解決的爭議題",""]+[f'- {name["/".join(b["k"].split("/")[:2])]}（{b["k"].split("/")[-1]}）：{c(b["w"])}' for b in B]
(R/"docs/MEDICAL_REVIEW.md").write_text("\n".join(M)+"\n",encoding="utf-8");print("勘誤",len(E),"筆；章節",len(V["read"]))
