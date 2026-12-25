# 題庫自動檢查報告

產生日期：2026-12-25。由 `python3 tools/audit.py --write` 實際跑出來，請不要手改。

**這份報告只檢查格式和前後是否一致。全部通過也不代表醫學內容正確。**

檢查範圍：6268 題（校內 3868 題、國考 2400 題），124 章課文。

| 檢查項目 | 數量 | 一定要修 |
|---|---|---|
| 題號重複 | 0 | 是 |
| 沒有題幹 | 0 | 是 |
| 缺答案 | 0 | 是 |
| 答案超出範圍 | 0 | 是 |
| 單選題卻有多個答案 | 0 | 是 |
| 空白選項 | 0 | 是 |
| 選項重複 | 0 | 是 |
| 選項少於兩個 | 0 | 是 |
| 缺題目來源 | 0 | 是 |
| 翻譯選項數量不符 | 0 | 是 |
| 逐選項解析數量不符 | 0 | 是 |
| 正解被寫成錯的理由 | 0 | 是 |
| 錯誤選項沒寫理由 | 0 | 否，列出來人工看 |
| 詳解寫的答案和正解不同 | 0 | 否，列出來人工看 |
| 缺圖 | 0 | 是 |
| 課文引用不存在的題目 | 0 | 是 |
| 連結的章節不存在 | 0 | 是 |
| 引用不存在的來源 | 0 | 是 |
| 案例格式不完整 | 0 | 是 |
| 不可能的配分 | 0 | 是 |
| 有爭議題找不到 | 0 | 是 |
| 重複題的答案互相矛盾 | 0 | 是 |
| 缺詳解（校內） | 0 | 否，列出來人工看 |
| 缺詳解（國考） | 2301 | 否，列出來人工看 |
| 題目重複收錄 | 21 | 否，列出來人工看 |

## 缺詳解（國考）（2301）

- `nat-1/anat/110-1-1-001`
- `nat-1/anat/110-1-1-002`
- `nat-1/anat/110-1-1-003`
- `nat-1/anat/110-1-1-004`
- `nat-1/anat/110-1-1-005`
- `nat-1/anat/110-1-1-006`
- `nat-1/anat/110-1-1-007`
- `nat-1/anat/110-1-1-008`
- `nat-1/anat/110-1-1-009`
- `nat-1/anat/110-1-1-010`
- `nat-1/anat/110-1-1-011`
- `nat-1/anat/110-1-1-012`
- `nat-1/anat/110-1-1-013`
- `nat-1/anat/110-1-1-014`
- `nat-1/anat/110-1-1-015`
- `nat-1/anat/110-1-1-016`
- `nat-1/anat/110-1-1-017`
- `nat-1/anat/110-1-1-018`
- `nat-1/anat/110-1-1-019`
- `nat-1/anat/110-1-1-020`
- `nat-1/anat/110-1-1-021`
- `nat-1/anat/110-1-1-022`
- `nat-1/anat/110-1-1-023`
- `nat-1/anat/110-1-1-024`
- `nat-1/anat/110-1-1-025`
- `nat-1/anat/110-1-1-026`
- `nat-1/anat/110-1-1-027`
- `nat-1/anat/110-1-1-028`
- `nat-1/anat/110-1-1-029`
- `nat-1/anat/110-1-1-030`
- `nat-1/anat/110-1-1-031`
- `nat-1/anat/110-2-1-001`
- `nat-1/anat/110-2-1-002`
- `nat-1/anat/110-2-1-003`
- `nat-1/anat/110-2-1-004`
- `nat-1/anat/110-2-1-005`
- `nat-1/anat/110-2-1-006`
- `nat-1/anat/110-2-1-007`
- `nat-1/anat/110-2-1-008`
- `nat-1/anat/110-2-1-009`
- 另外 2261 筆，跑工具可以看全部

## 題目重複收錄（21）

- `micro-immuno/tumo/n38、nat-1/micro/111-1-2-021`
- `musculoskeletal/muscle-physio/ms-9-10、musculoskeletal/muscle-physio/ms-16-44`
- `musculoskeletal/msk-embryo/h-em7、nat-1/embryo/110-1-1-035`
- `cardiopulmonary/cv-histo/cp-22-1、nat-1/histo/110-2-1-041`
- `digestive/skin/dg-11-49、nat-1/histo/111-1-1-038`
- `digestive/gi-anat-2/dg-11-69、nat-1/anat/111-1-1-023`
- `renal-endo-repro/renal-anat/re-7-13、nat-1/anat/110-1-1-009`
- `renal-endo-repro/renal-histo/re-7-7、nat-1/histo/110-2-1-044`
- `renal-endo-repro/male-repro/re-7-8、nat-1/anat/110-1-1-011`
- `renal-endo-repro/male-repro/re-7-9、nat-1/anat/112-1-1-019`
- `renal-endo-repro/male-repro/re-7-10、nat-1/anat/112-2-1-020`
- `renal-endo-repro/male-repro/re-7-14、nat-1/anat/110-1-1-027`
- `renal-endo-repro/male-repro/re-7-19、nat-1/histo/111-2-1-046`
- `renal-endo-repro/male-repro/re-25-29、nat-1/physio/111-1-1-049`
- `renal-endo-repro/female-repro/re-25-1、nat-1/anat/112-1-1-022`
- `renal-endo-repro/female-repro/re-25-5、nat-1/anat/113-1-1-025`
- `renal-endo-repro/female-repro/re-25-8、nat-1/histo/112-1-1-045`
- `renal-endo-repro/endo-anat/re-25-12、nat-1/histo/113-1-1-045`
- `renal-endo-repro/endo-anat/re-25-13、nat-1/histo/112-1-1-046`
- `renal-endo-repro/endo-anat/re-25-15、nat-1/histo/111-1-1-046`
- `renal-endo-repro/endo-anat/re-25-18、nat-1/physio/110-2-1-049`
