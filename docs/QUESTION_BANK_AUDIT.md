# 題庫自動檢查報告

產生日期：2027-01-01。由 `python3 tools/audit.py --write` 實際跑出來，請不要手改。

**這份報告只檢查格式和前後是否一致。全部通過也不代表醫學內容正確。**

檢查範圍：11043 題（校內 8643 題、國考 2400 題），327 章課文。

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
| 錯誤選項沒寫理由 | 19 | 否，列出來人工看 |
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
| 缺詳解（國考） | 0 | 否，列出來人工看 |
| 題目重複收錄 | 25 | 否，列出來人工看 |

## 錯誤選項沒寫理由（19）

- `nat-1/physio/110-1-1-047`
- `nat-1/physio/111-2-1-062`
- `nat-1/physio/114-1-1-068`
- `nat-1/ph/110-1-2-044`
- `nat-1/pharm/110-1-2-051`
- `nat-1/pharm/110-1-2-061`
- `nat-1/pharm/110-2-2-063`
- `nat-1/pharm/111-1-2-072`
- `nat-1/pharm/111-2-2-060`
- `nat-1/pharm/111-2-2-074`
- `nat-1/pharm/112-1-2-060`
- `nat-1/pharm/113-2-2-058`
- `nat-1/pharm/115-1-2-056`
- `nat-1/pharm/115-2-2-061`
- `nat-1/path/110-2-2-076`
- `nat-1/path/110-2-2-099`
- `nat-1/path/111-1-2-078`
- `nat-1/path/111-1-2-079`
- `nat-1/path/113-1-2-077`

## 題目重複收錄（25）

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
- `general-intro/over/gt-over-o1、nat-1/micro/111-1-2-013`
- `general-intro/over/gt-over-o3、nat-1/pharm/111-1-2-061`
- `general-intro/over/gt-over-o110、nat-1/path/111-1-2-077`
- `general-intro/over/gt-over-o111、nat-1/path/111-2-2-077`
