# 醫學內容勘誤紀錄

共 88 筆，已全部修正。58 筆附上打開對照過的來源，30 筆來源待補。沒有任何一筆經過老師或真人確認。

由 `python3 tools/report.py` 從 `data/errata.json` 產生。網站上在「教材查核 → 勘誤紀錄」可以搜尋。

## E001　人體概論・人體結構概論

2026-12-24　定義錯誤　狀態：已修正

| 原本 | 改成 |
|---|---|
| 切開以後看到空腔，有漿膜的才叫體腔 | 切開以後看到體腔：有的靠漿膜（胸、心包、腹），有的靠腦膜（顱腔、椎管） |
| ## 4. 體腔：有沒有漿膜 | ## 4. 體腔和漿膜腔，不是同一件事 |
| 顱腔：腦;脊椎管：脊髓;沒有漿膜，靠腦膜 | 顱腔：腦;椎管：脊髓;也是體腔，但裡面是腦膜，不是漿膜 |

- 為什麼：體腔（body cavity）和漿膜腔（serous cavity）是兩個概念。顱腔、椎管也是體腔，只是沒有漿膜；漿膜腔只指胸膜腔、心包腔、腹膜腔。
- 根據：[OpenStax《Anatomy and Physiology 2e》1.6 Anatomical Terminology](https://openstax.org/books/anatomy-and-physiology-2e/pages/1-6-anatomical-terminology)

## E002　人體概論・人體結構概論

2026-12-24　過度簡化　狀態：已修正

| 原本 | 改成 |
|---|---|
| 近端、遠端只用在四肢。手腕在手肘的遠端。 | 近端、遠端最常用在四肢：手腕在手肘的遠端。凡是有「起點」的管狀構造也用，看離起點多遠：腎小管（proximal、distal convoluted tubule）、血管、消化道都這樣說。 |
| 都以「離軀幹近不近」判斷，所以只用在四肢。cranial、caudal 用在軀幹。 | 在四肢，看離軀幹近不近。cranial、caudal 多用在軀幹。 |
| 近 proximal、遠 distal：看離軀幹多遠 | 近 proximal、遠 distal：看離軀幹（或起點）多遠 |
| 近端、遠端只用在四肢。 | 近端、遠端最常用在四肢，但腎小管、血管、消化道也用（看離起點多遠）。 |
| 近遠：四肢 | 近遠：四肢看軀幹，管子看起點 |

- 為什麼：基礎解剖學的定義以四肢為例，但腎小管、血管、腸道也用 proximal／distal。寫成「只用在」會讓後面學腎臟時誤會。
- 根據：[OpenStax《Anatomy and Physiology 2e》1.6 Anatomical Terminology](https://openstax.org/books/anatomy-and-physiology-2e/pages/1-6-anatomical-terminology)；[OpenStax《Anatomy and Physiology 2e》25.3 Gross Anatomy of the Kidney](https://openstax.org/books/anatomy-and-physiology-2e/pages/25-3-gross-anatomy-of-the-kidney)

## E003　人體概論・人體結構概論

2026-12-24　定義錯誤　狀態：已修正

| 原本 | 改成 |
|---|---|
| 組織／只有四種 > 器官／四種組織湊起來 | 組織／基本分四大類 > 器官／兩種以上組織合作，有固定形狀和功能 |

- 為什麼：器官的定義是由兩種以上的組織組成、有特定功能的構造，不需要四種都有。
- 根據：[OpenStax《Anatomy and Physiology 2e》1.2 Structural Organization of the Human Body](https://openstax.org/books/anatomy-and-physiology-2e/pages/1-2-structural-organization-of-the-human-body)；[OpenStax《Anatomy and Physiology 2e》4.1 Types of Tissues](https://openstax.org/books/anatomy-and-physiology-2e/pages/4-1-types-of-tissues)

## E004　人體概論・人體結構概論

2026-12-24　過度簡化　狀態：已修正

| 原本 | 改成 |
|---|---|
| 用激素，經過血液;慢，但效果久 ／／ 神經系統／用電位;快，但很短 | 用激素，經過血液;多半較慢，效果較久 ／／ 神經系統／神經元裡面傳電位，神經元之間多半靠傳導物質;多半較快、較短;也有長期的調節（例如突觸可塑性） |

- 為什麼：神經訊號在多數突觸要換成化學傳導物質，而且神經系統也能造成長時間的改變；「快但很短」只是相對的比較。
- 根據：[OpenStax《Anatomy and Physiology 2e》17.1 An Overview of the Endocrine System](https://openstax.org/books/anatomy-and-physiology-2e/pages/17-1-an-overview-of-the-endocrine-system)；[OpenStax《Anatomy and Physiology 2e》12.5 Communication Between Neurons](https://openstax.org/books/anatomy-and-physiology-2e/pages/12-5-communication-between-neurons)

## E005　人體概論・人體結構概論

2026-12-24　過度簡化　狀態：已修正

| 原本 | 改成 |
|---|---|
| ;有腸繫膜，會動 ／／ 腹膜後／腎、腎上腺、胰（尾除外）、十二指腸 2–4 段、升降結腸、主動脈;貼在後壁，不動 | 、十二指腸第 1 段的前半;多半有腸繫膜或韌帶吊著，活動度較大 ／／ 腹膜後／腎、腎上腺、胰（尾除外）、十二指腸其他段、升降結腸、主動脈;相對固定在後壁，但不是完全不動：腎臟會跟著呼吸上下移<br>腹膜後再分兩種。原發（primary）：從一開始就長在後面，例如腎、腎上腺、輸尿管、主動脈、下腔靜脈。次發（secondary）：胚胎時本來有腸繫膜，腸子旋轉後貼到後壁黏住，例如大部分的十二指腸、升結腸、降結腸、胰的頭到體。胰尾走在 splenorenal ligament（脾腎韌帶）裡，所以還在腹膜內。<br>這個分類在開刀時有用：次發的那層是後來才黏上去的，外科醫師可以沿著融合面把它重新分開。 |

- 為什麼：「不動」太絕對，腹膜後器官是相對固定（腎會隨呼吸移動）。並補上原發、次發的差別、胚胎原因與胰尾的例外。
- 根據：[StatPearls《Anatomy, Abdomen and Pelvis, Retroperitoneum》](https://www.ncbi.nlm.nih.gov/books/NBK549857/)

## E006　人體概論・人體結構概論

2026-12-24　過度簡化　狀態：已修正

| 原本 | 改成 |
|---|---|
| 所以下胸部被刺傷，同時會傷到肝、脾、胃，不只是肺。 | 所以下胸部被刺傷，除了肺，也可能穿過橫膈傷到上腹部的器官：右邊想到肝，左邊想到脾和胃。實際傷到什麼，要看位置、深度、方向和當時的呼吸。 |

- 為什麼：刺傷不會「同時」傷到肝、脾、胃；左右位置和方向決定可能受傷的器官。
- 根據：[BMJ Best Practice《Abdominal trauma（說明橫膈可高到第四肋間）》](https://bestpractice.bmj.com/topics/en-gb/1187)；[StatPearls《Penetrating Abdominal Trauma》](https://www.ncbi.nlm.nih.gov/books/NBK459123/)

## E007　人體概論・配子生成與第一、二週

2026-12-24　錯誤　狀態：已修正

| 原本 | 改成 |
|---|---|
| 膜融合／只有頭進去 | 膜融合／頭和尾都進到卵裡，精子的細胞膜留在外面 |

- 為什麼：人類的精子頭和尾都會進入卵的細胞質，留在外面的是精子的細胞膜，不是尾巴。
- 根據：[UC Berkeley MCB 135E《Stages 3 & 4 of fertilization》](https://mcb.berkeley.edu/courses/mcb135e/fertppt/HTML2/tsld008.htm)

## E008　人體概論・配子生成與第一、二週

2026-12-24　考試與現行說法不同　狀態：已修正

| 原本 | 改成 |
|---|---|
| 兩道防線擋多精入卵：先是膜電位變化（快、短暫），再來是皮質反應讓透明帶變硬（慢、永久）。 | 兩道防線擋多精入卵：先是卵的細胞膜改變（快、短暫），再來是皮質反應讓透明帶變硬（慢、永久）。<br>（加上兩種說法的對照） |

- 為什麼：考古答案（卵的細胞膜）保留；補上哺乳類是否有電位阻斷的現行看法。
- 根據：[OpenStax《Anatomy and Physiology 2e》28.1 Fertilization](https://openstax.org/books/anatomy-and-physiology-2e/pages/28-1-fertilization)；[PubMed《Preventing polyspermy in mammalian eggs（回顧，PMID 32219915）》](https://pubmed.ncbi.nlm.nih.gov/32219915/)

## E009　人體概論・配子生成與第一、二週

2026-12-24　錯誤　狀態：已修正

| 原本 | 改成 |
|---|---|
| 受精後爸爸的粒線體被清掉，所以粒線體疾病只由媽媽傳。 | 受精後爸爸的粒線體被清掉，所以粒線體 DNA 突變造成的病由媽媽傳給所有小孩。但很多粒線體的蛋白由細胞核的基因做，那些突變照一般的孟德爾遺傳，爸爸也會傳。 |

- 為什麼：粒線體疾病可以來自粒線體 DNA，也可以來自細胞核 DNA。只有前者是母系遺傳。
- 根據：[OpenStax《Concepts of Biology》4.3 Citric Acid Cycle and Oxidative Phosphorylation](https://openstax.org/books/concepts-biology/pages/4-3-citric-acid-cycle-and-oxidative-phosphorylation)；[OpenStax《Anatomy and Physiology 2e》27.2 Anatomy and Physiology of the Ovarian Reproductive System](https://openstax.org/books/anatomy-and-physiology-2e/pages/27-2-anatomy-and-physiology-of-the-ovarian-reproductive-system)

## E010　人體概論・配子生成與第一、二週

2026-12-24　名詞系統不同　狀態：已修正

| 原本 | 改成 |
|---|---|
| 濾泡的認法：一層細胞是原始；出現透明帶是初級；出現腔（antrum）是次級；有載卵丘是成熟。 | 濾泡的認法（上課和考古用這套）：一層扁平細胞是原始；細胞變立方、出現透明帶是初級；出現腔（antrum）是次級；有載卵丘是成熟。<br>（加上兩種說法的對照） |

- 為什麼：原本「一層細胞是原始」分不出初級（也可以是一層，但是立方）；並註明兩套命名，避免和女性生殖那章的課本圖互相矛盾。
- 根據：[OpenStax《Anatomy and Physiology 2e》27.2 Anatomy and Physiology of the Ovarian Reproductive System](https://openstax.org/books/anatomy-and-physiology-2e/pages/27-2-anatomy-and-physiology-of-the-ovarian-reproductive-system)

## E011　人體概論・配子生成與第一、二週

2026-12-24　過度簡化　狀態：已修正

| 原本 | 改成 |
|---|---|
| 卵黃囊的細胞走錯路停在半路，會在身體中線長出畸胎瘤。 | 走錯路停在半路的生殖細胞，有時會在身體中線附近長出生殖細胞瘤，例如畸胎瘤。 |

- 為什麼：走錯路的原始生殖細胞多半會死掉，只有少數變成腫瘤；而且不只畸胎瘤一種。待人工再確認。
- 根據：**來源待補**

## E012　人體概論・第三週與胚胎摺疊

2026-12-24　過度簡化　狀態：已修正

| 原本 | 改成 |
|---|---|
| 遠離的背側受 BMP 影響變成感覺。 | 遠離的背側受 BMP 影響，變成接收感覺訊號的中間神經元。（把感覺傳進來的第一個神經元在背根神經節，來自神經脊。） |

- 為什麼：神經管背側形成的是感覺性的中間神經元；初級感覺神經元來自神經脊，不是神經管。
- 根據：**來源待補**

## E013　人體概論・第三週與胚胎摺疊

2026-12-24　存在爭議　狀態：已修正

| 原本 | 改成 |
|---|---|
| 腎上腺髓質、甲狀腺 C 細胞。甲狀腺濾泡細胞不是，它來自內胚層。 | 腎上腺髓質、甲狀腺 C 細胞（傳統說法）。甲狀腺濾泡細胞不是，它來自內胚層。<br>（加上兩種說法的對照） |

- 為什麼：教科書與考題仍寫神經脊，但小鼠譜系追蹤研究認為是內胚層。兩種說法並列。
- 根據：[Johansson 等《Revising the embryonic origin of thyroid C cells in mice and humans（Development 2015;142:3519）》](https://pmc.ncbi.nlm.nih.gov/articles/PMC4631767/)

## E014　人體概論・體腔與第 4–8 週

2026-12-24　例外　狀態：已修正

| 原本 | 改成 |
|---|---|
| 剩下的都當中胚層：骨、肌肉、 | 剩下的先當中胚層：骨（臉和部分頭骨例外，來自神經脊）、肌肉、 |

- 為什麼：臉部骨骼來自神經脊，和上一章寫的「神經脊做臉部骨頭」要一致。
- 根據：**來源待補**

## E015　人體概論・胎兒期、胎盤與胎膜

2026-12-24　錯誤　狀態：已修正

| 原本 | 改成 |
|---|---|
| ::flow accreta／絨毛長到肌肉層，剝不下來 > percreta／穿過整個肌肉層 > previa／蓋在子宮頸口，孕期就出血 | 胎盤黏太深，分三級（合稱 placenta accreta spectrum）：<br>::flow accreta／絨毛直接黏在肌肉層上，中間少了蛻膜 > increta／長進肌肉層 > percreta／穿過肌肉層到漿膜，甚至到膀胱<br>記法：Accreta＝Attach，Increta＝Invade，Percreta＝Perforate。最大的危險因子是以前剖腹產，又剛好有前置胎盤。<br>前置胎盤 previa 是另一回事：位置太低，蓋在子宮頸口，孕期就會出血。 |

- 為什麼：原本漏了 increta，又把 previa（位置問題）和 accreta（深度問題）排成同一條順序，會誤以為是同一種病的不同程度。
- 根據：[StatPearls《Placenta Accreta》](https://www.ncbi.nlm.nih.gov/books/NBK563288/)

## E016　人體概論・胎兒期、胎盤與胎膜

2026-12-24　用詞　狀態：已修正

| 原本 | 改成 |
|---|---|
| 頸部被撐開 → oxytocin | 子宮頸被撐開 → oxytocin |

- 為什麼：只寫「頸部」會看成脖子。
- 根據：[OpenStax《Anatomy and Physiology 2e》28.4 Changes During Pregnancy, Labor, and Birth](https://openstax.org/books/anatomy-and-physiology-2e/pages/28-4-changes-during-pregnancy-labor-and-birth)

## E017　人體概論・咽弓器官

2026-12-24　內容矛盾　狀態：已修正

| 原本 | 改成 |
|---|---|
| 左邊的喉返神經繞過動脈韌帶，右邊的繞過鎖骨下動脈。 | 左邊的喉返神經從動脈韌帶旁邊繞過主動脈弓下面，右邊的繞過鎖骨下動脈。 |
| 右：右鎖骨下動脈 > 第 6／左：動脈導管，出生後變動脈韌帶 | 右：右鎖骨下動脈的近端 > 第 6／兩側近端：肺動脈；左側遠端：動脈導管，出生後變動脈韌帶 |

- 為什麼：同一章前面寫繞過動脈韌帶、後面寫繞過主動脈弓。神經實際是從動脈韌帶的外側鉤過主動脈弓下緣；並補上第 6 弓的近端變成肺動脈。
- 根據：**來源待補**

## E018　人體概論・咽弓器官

2026-12-24　例外　狀態：已修正

| 原本 | 改成 |
|---|---|
| 運動全部是 CN XII，因為肌肉是從枕部體節搬來的。 | 運動幾乎都是 CN XII，因為肌肉是從枕部體節搬來的。唯一的例外是 palatoglossus（顎舌肌）：它算軟顎的肌肉，由 CN X 管。 |

- 為什麼：考古（解剖彙整）就考過顎舌肌和莖突舌肌神經不同；原文「全部」和題目詳解矛盾。
- 根據：[OpenStax《Anatomy and Physiology 2e》16.3 The Cranial Nerve Exam](https://openstax.org/books/anatomy-and-physiology-2e/pages/16-3-the-cranial-nerve-exam)

## E019　人體概論・咽弓器官

2026-12-24　過度簡化　狀態：已修正

| 原本 | 改成 |
|---|---|
| 但智力正常，因為腦不靠它。 | 但智力多半正常，因為腦不靠它；聽力要早點處理，才不會影響學說話。 |

- 為什麼：多數病人智力正常，但不能寫成必然。
- 根據：**來源待補**

## E020　人體概論・組織學總論與結締組織

2026-12-24　例外　狀態：已修正

| 原本 | 改成 |
|---|---|
| 也沒有血管，養分從底下的基底膜擴散上來。 | 也沒有血管，養分從底下的結締組織穿過基底膜擴散上來。（少見的例外：內耳的 stria vascularis 上皮裡有微血管。） |
| 食道、口腔（沒有角質） | 食道、口腔大部分（沒有角質；硬顎和牙齦有） |
| ;再往下就是癌 | ;不一定會變癌，穿過基底膜才叫侵襲癌 |
| 前者是上皮，後者是結締組織。 | 前者多半是上皮，後者是結締組織。（肌肉和神經另外認。） |

- 為什麼：口腔的硬顎、牙齦是角化的；異生（dysplasia）不等於一定變癌；養分來自結締組織的血管，基底膜只是要穿過的一層。
- 根據：[OpenStax《Anatomy and Physiology 2e》4.2 Epithelial Tissue](https://openstax.org/books/anatomy-and-physiology-2e/pages/4-2-epithelial-tissue)

## E021　人體概論・突觸傳遞與神經傳導物質

2026-12-24　過度簡化　狀態：已修正

| 原本 | 改成 |
|---|---|
| 再回收（最主要）、酵素分解（ACh）、 | 再回收（glutamate、GABA、胺類主要靠這個）、酵素分解（ACh 主要靠這個）、 |

- 為什麼：「最主要」要看是哪一種傳導物質：ACh 靠 AChE 分解，不是回收。
- 根據：[OpenStax《Anatomy and Physiology 2e》12.5 Communication Between Neurons](https://openstax.org/books/anatomy-and-physiology-2e/pages/12-5-communication-between-neurons)

## E022　人體概論・組織學總論與結締組織

2026-12-24　過度簡化　狀態：已修正

| 原本 | 改成 |
|---|---|
| 三種纖維都由纖維母細胞做，它不做肌肉。 | 結締組織的三種纖維主要由纖維母細胞做，它不做肌肉。別的地方由當地的細胞做：軟骨是軟骨母細胞，血管壁是平滑肌細胞。 |

- 為什麼：纖維母細胞是主要來源，但不是唯一來源。
- 根據：[OpenStax《Anatomy and Physiology 2e》4.3 Connective Tissue Supports and Protects](https://openstax.org/books/anatomy-and-physiology-2e/pages/4-3-connective-tissue-supports-and-protects)

## E023　骨骼肌肉系統・中軸骨

2026-12-24　內容矛盾　狀態：已修正

| 原本 | 改成 |
|---|---|
| 假肋 8–10／借上一條的軟骨 > 浮肋 11–12／前面沒接 | 假肋 8–12／8–10 借上一條的軟骨 > 其中 11–12／前面沒接，又叫浮肋 |

- 為什麼：浮肋是假肋的一部分，同一章後面也寫假肋是 8–12，前後要一致。
- 根據：[OpenStax《Anatomy and Physiology 2e》7.4 The Thoracic Cage](https://openstax.org/books/anatomy-and-physiology-2e/pages/7-4-the-thoracic-cage)

## E024　骨骼肌肉系統・附肢骨與關節

2026-12-24　錯誤　狀態：已修正

| 原本 | 改成 |
|---|---|
| 能摸到的是豆狀骨；舟狀骨埋在鼻煙壺裡，摸不到突起。 | 手腕內側那顆豆狀骨一摸就到；舟狀骨在鼻煙壺底，要用力壓才感覺得到，不適合當體表標記。 |

- 為什麼：舟狀骨不是「摸不到」，鼻煙壺壓痛就是壓在它上面；考古問的是它不適合當體表標記。
- 根據：[OpenStax《Anatomy and Physiology 2e》8.2 Bones of the Upper Limb](https://openstax.org/books/anatomy-and-physiology-2e/pages/8-2-bones-of-the-upper-limb)

## E025　骨骼肌肉系統・附肢骨與關節

2026-12-24　考試與現行說法不同　狀態：已修正

| 原本 | 改成 |
|---|---|
| 所以膝外側被撞，會一次傷三個：前十字、內側副韌帶、內側半月板。 | 所以膝外側被撞，經典的說法是可能一次傷三個（unhappy triad）：前十字、內側副韌帶、內側半月板。<br>（加上兩種說法的對照） |

- 為什麼：「會」改成「可能」；並列出關節鏡研究和傳統說法的差別。考題答案不變。
- 根據：[Shelbourne、Nitz《The O'Donoghue triad revisited（Am J Sports Med 1991;19:474，PMID 1962712）》](https://pubmed.ncbi.nlm.nih.gov/1962712/)

## E026　骨骼肌肉系統・骨形成與軟骨、硬骨組織

2026-12-24　考試與現行說法不同　狀態：已修正

| 原本 | 改成 |
|---|---|
| 兩種骨化的成骨細胞都來自間質細胞，不是軟骨細胞變的。 | 兩種骨化的成骨細胞主要都來自間質細胞。<br>（加上兩種說法的對照） |

- 為什麼：「不是軟骨細胞變的」太絕對：小鼠譜系追蹤顯示肥大軟骨細胞可以變成成骨細胞。
- 根據：[Yang 等《Hypertrophic chondrocytes can become osteoblasts and osteocytes in endochondral bone formation（PNAS 2014;111:12097）》](https://pmc.ncbi.nlm.nih.gov/articles/PMC4143064/)

## E027　骨骼肌肉系統・細胞膜運輸與細胞興奮性

2026-12-24　過度簡化　狀態：已修正

| 原本 | 改成 |
|---|---|
| 靜止時膜只讓 K⁺ 過，K⁺ 漏出去 | 靜止時膜主要讓 K⁺ 過，K⁺ 漏出去 |

- 為什麼：靜止時鈉也會漏進來一點，所以膜電位才停在 −70 而不是 −90 mV。
- 根據：[OpenStax《Anatomy and Physiology 2e》12.4 The Action Potential](https://openstax.org/books/anatomy-and-physiology-2e/pages/12-4-the-action-potential)

## E028　骨骼肌肉系統・骨骼肌肉系統發育

2026-12-24　過度簡化　狀態：已修正

| 原本 | 改成 |
|---|---|
| 椎骨、肋骨、全身骨骼肌 | 椎骨、肋骨、軀幹和四肢的骨骼肌（頭部的肌肉多半來自頭部的中胚層） |

- 為什麼：頭部（例如眼外肌、咽弓的肌肉）不是由體節形成；「全身骨骼肌」不正確。
- 根據：**來源待補**

## E029　骨骼肌肉系統・骨骼肌肉系統發育

2026-12-24　過度簡化　狀態：已修正

| 原本 | 改成 |
|---|---|
| 所以手掌直接長在肩膀上。那段時間其他器官不靠 AER。 | 所以手掌直接長在肩膀上。其他器官其實也會受影響（耳朵、眼睛、心臟、腸胃），只是四肢最明顯。確切機制到現在還在研究。 |
| 它在第 4–5 週擋住新血管，並讓 | 一種說法是：它在第 4–5 週擋住新血管，並讓 |

- 為什麼：thalidomide 不只影響四肢，機制也還有不同假說，不能寫成單一定論。
- 根據：[OpenStax《Biology 2e》38.2 Bone](https://openstax.org/books/biology-2e/pages/38-2-bone)

## E030　骨骼肌肉系統・肌肉系統總論

2026-12-24　過度簡化　狀態：已修正

| 原本 | 改成 |
|---|---|
| 整個間隔的動作一起消失，不會只壞一條 | 往往整個間隔一起變弱；如果只傷到末端的小分枝，也可能只壞一兩條 |
| 大腿後：坐骨（脛）; | 大腿後：坐骨（脛；股二頭短頭是腓總）; |

- 為什麼：受傷位置決定範圍，分枝受傷可以只影響部分肌肉；股二頭肌短頭由腓總神經支配，是常考例外。
- 根據：**來源待補**

## E031　骨骼肌肉系統・肌肉生理學

2026-12-24　過度簡化　狀態：已修正

| 原本 | 改成 |
|---|---|
| 心肌、平滑肌需要外面的鈣。 | 心肌一定要有外面的鈣進來；平滑肌兩種都用：外面進來的，加上肌質網（IP₃）放的。 |
| > IIb 快糖解／ | > IIb 快糖解（人類是 IIx）／ |

- 為什麼：同一章後面就寫平滑肌可以靠 IP₃ 放鈣，前後矛盾。人類肢體的最快肌纖維是 IIx，IIb 主要見於小型哺乳類（IIx 這點來源待補）。
- 根據：[OpenStax《Anatomy and Physiology 2e》10.8 Smooth Muscle](https://openstax.org/books/anatomy-and-physiology-2e/pages/10-8-smooth-muscle)

## E032　骨骼肌肉系統・呼吸肌、腹後壁與骨盆肌

2026-12-24　絕對化　狀態：已修正

| 原本 | 改成 |
|---|---|
| 神經血管永遠走在第二、三層之間。 | 神經血管主幹走在第二、三層之間。 |

- 為什麼：主幹在第二、三層之間，但分枝會穿過各層到皮膚，不用「永遠」。
- 根據：**來源待補**

## E033　呼吸循環系統・體循環動脈

2026-12-24　錯誤　狀態：已修正

| 原本 | 改成 |
|---|---|
| 臉的靜脈沒有瓣膜，細菌經眼靜脈回流到海綿竇，發炎後壓到 III、IV、VI。 | 臉的靜脈經眼靜脈和海綿竇相通，血可以倒著流，細菌就跟著進去，發炎後壓到 III、IV、VI。（很多課本說「因為沒有瓣膜」；解剖研究發現顏面靜脈和眼上靜脈其實有瓣膜，重點是它們相通、方向可以改變。） |

- 為什麼：大體解剖研究在顏面靜脈和眼上靜脈都找到瓣膜，「沒有瓣膜」是流傳很久的錯誤。
- 根據：[Zhang、Stringer《Ophthalmic and facial veins are not valveless（Clin Exp Ophthalmol 2010;38:502）》](https://doi.org/10.1111/j.1442-9071.2010.02325.x)

## E034　呼吸循環系統・心臟動力學：心動週期

2026-12-24　絕對化　狀態：已修正

| 原本 | 改成 |
|---|---|
| 左心的冠狀動脈只有舒張時才有血，因為收縮時被肌肉掐住。 | 左心的冠狀動脈主要在舒張時才有血，因為收縮時被肌肉掐住（心內膜下最明顯；右心壓力低，收縮時也有血流）。 |

- 為什麼：和同一章「主要在舒張期」一致；收縮期仍有少量血流。
- 根據：**來源待補**

## E035　呼吸循環系統・血液組織與血液生理

2026-12-24　過度簡化　狀態：已修正

| 原本 | 改成 |
|---|---|
| Howell–Jolly 小體是沒清掉的核碎片，代表沒有脾臟。 | Howell–Jolly 小體是沒清掉的核碎片，看到它要想到脾臟被切掉，或脾臟還在但沒有功能（例如鐮刀型貧血）。 |

- 為什麼：脾功能低下（functional asplenia）也會出現，不只切除脾臟的人。
- 根據：**來源待補**

## E036　呼吸循環系統・呼吸系統解剖與肺的血液供應

2026-12-24　絕對化　狀態：已修正

| 原本 | 改成 |
|---|---|
| 右主支氣管粗、短、直，異物都掉右邊。 | 右主支氣管粗、短、直，異物多半掉右邊。 |

- 為什麼：是比較常見，不是全部。
- 根據：**來源待補**

## E037　呼吸循環系統・呼吸生理

2026-12-24　絕對化　狀態：已修正

| 原本 | 改成 |
|---|---|
| 中間的胸膜腔被兩邊拉，永遠是負的，老師叫它「怨偶壓」。 | 中間的胸膜腔被兩邊拉，平靜呼吸時一直是負的，老師叫它「怨偶壓」。用力吐氣或咳嗽時，胸壁往內擠，它會變成正的。 |

- 為什麼：用力呼氣時胸膜腔壓會變正，這也是小氣道被壓扁的原因（OpenStax 只寫平靜呼吸的情形，這一點的來源待補）；「永遠」和同章「平靜呼吸時一直是負的」不一致。
- 根據：**來源待補**

## E038　呼吸循環系統・呼吸生理

2026-12-24　絕對化　狀態：已修正

| 原本 | 改成 |
|---|---|
| 只有氰化物的靜脈血氧會升高，因為細胞沒有拿。 | 這張表裡只有氰化物的靜脈血氧會升高，因為細胞沒有拿。（敗血症、動靜脈瘻管也可能升高。） |
| 到太空沒有重力，差別就沒了。 | 到太空沒有重力，差別會小很多。 |

- 為什麼：靜脈血氧升高不是氰化物獨有；太空中的實驗顯示不均勻會減少但沒有完全消失（後者來源待補）。
- 根據：**來源待補**

## E039　神經系統・嗅神經、眼球構造與眼球相關神經

2026-12-24　過度簡化　狀態：已修正

| 原本 | 改成 |
|---|---|
| → 爬上頸內動脈 → 眼睛：散瞳肌、上瞼板肌、汗腺。 | → 爬上頸內動脈 → 眼睛：散瞳肌、上瞼板肌。管臉部流汗的那些，多半改走頸外動脈。 |
| 哪裡斷都會 Horner：眼瞼微垂、瞳孔小、不流汗。 | 哪裡斷都會 Horner：眼瞼微垂、瞳孔小；斷在頸上神經節以前，臉還會不流汗。 |

- 為什麼：臉部汗腺的節後纖維多半沿頸外動脈走，所以頸內動脈那一段受傷時，流汗通常正常。這也是定位的線索。
- 根據：**來源待補**

## E040　神經系統・下視丘與邊緣系統

2026-12-24　過度簡化　狀態：已修正

| 原本 | 改成 |
|---|---|
| > 海馬／存記憶 | > 海馬／把新的事情做成長期記憶（最後存在皮質） |

- 為什麼：海馬負責形成新的陳述性記憶，不是長期存放的地方；和「記憶」那一章要一致。
- 根據：[OpenStax《Anatomy and Physiology 2e》13.2 The Central Nervous System](https://openstax.org/books/anatomy-and-physiology-2e/pages/13-2-the-central-nervous-system)

## E041　呼吸循環系統・淋巴系統

2026-12-24　考試與現行說法不同　狀態：已修正

| 原本 | 改成 |
|---|---|
| 老師說牙齒和硬骨近年其實有發現，考試照舊的說法。 | 老師說牙齒和硬骨近年其實有發現，考試照舊的說法。<br>（加上兩種說法的對照） |

- 為什麼：腦膜淋巴管已在 2015 年由小鼠研究證實，補上現行說法。
- 根據：[Louveau 等《Structural and functional features of central nervous system lymphatic vessels（Nature 2015;523:337）》](https://pmc.ncbi.nlm.nih.gov/articles/PMC4506234/)

## E042　消化系統・消化系統解剖（一）

2026-12-24　絕對化　狀態：已修正

| 原本 | 改成 |
|---|---|
| 有繫膜，會動;胃、空腸 | 多半有繫膜，活動度較大;胃、空腸 |
| 貼在後牆，不動;一開始就在後面： | 相對固定在後牆（腎會隨呼吸上下移）;原發，一開始就在後面： |
| ;後來才貼上去： | ;次發，後來才貼上去： |

- 為什麼：腹膜後器官是相對固定，不是不動；並標上原發（primary）、次發（secondary）的名稱，和人體結構概論一致。
- 根據：[StatPearls《Anatomy, Abdomen and Pelvis, Retroperitoneum》](https://www.ncbi.nlm.nih.gov/books/NBK549857/)

## E043　消化系統・消化系統解剖（二）

2026-12-24　容易誤會　狀態：已修正

| 原本 | 改成 |
|---|---|
| 門靜脈占七成多，帶養分但含氧低；肝動脈兩成多，帶氧。 | 門靜脈占七成多的血量，帶養分但含氧低；肝動脈兩成多的血量，含氧高。因為門靜脈血量大，兩邊送進來的氧其實差不多各一半。 |

- 為什麼：只寫「肝動脈帶氧」會以為肝的氧全靠肝動脈；門靜脈含氧雖低但流量大，也供應約一半的氧（「各一半」這個比例來源待補）。
- 根據：[OpenStax《Anatomy and Physiology 2e》23.6 Accessory Organs in Digestion: The Liver, Pancreas, and Gallbladder](https://openstax.org/books/anatomy-and-physiology-2e/pages/23-6-accessory-organs-in-digestion-the-liver-pancreas-and-gallbladder)

## E044　消化系統・消化系統組織

2026-12-24　考試與現行說法不同　狀態：已修正

| 原本 | 改成 |
|---|---|
| ## 5. 小腸：把面積放大 600 倍 | ## 5. 小腸：三級放大 |
| 絨毛中間有一條乳糜管，專門收脂肪。 | 絨毛中間有一條乳糜管，專門收脂肪。<br>（加上兩種說法的對照） |

- 為什麼：600 倍是傳統教科書數字；重新測量的結果約 130 倍。考試數字保留，並列現行數據。
- 根據：[Helander、Fändriks《Surface area of the digestive tract – revisited（Scand J Gastroenterol 2014;49:681，PMID 24694282）》](https://pubmed.ncbi.nlm.nih.gov/24694282/)

## E045　泌尿、內分泌與生殖系統・泌尿系統解剖

2026-12-24　過度簡化　狀態：已修正

| 原本 | 改成 |
|---|---|
| 膜部：最窄，外括約肌在這 | 膜部：很窄（整條最窄的是外尿道口），外括約肌在這 |

- 為什麼：男性尿道最窄的地方是外尿道口，膜部次之；「最窄」通常是指「除了外尿道口以外」。
- 根據：**來源待補**

## E046　泌尿、內分泌與生殖系統・內分泌腺體解剖、組織與胚胎

2026-12-24　考試與現行說法不同　狀態：已修正

| 原本 | 改成 |
|---|---|
| 血多半先流過 β，再流到 α，所以 β 的胰島素直接壓住 α。 | 傳統說法是血先流過 β，再流到 α，所以 β 的胰島素直接壓住 α。<br>（加上兩種說法的對照） |

- 為什麼：中央 β、外圈 α 是囓齒類的典型排列，人類胰島多為混合排列。
- 根據：[Cabrera 等《The unique cytoarchitecture of human pancreatic islets has implications for islet cell function（PNAS 2006;103:2334）》](https://pmc.ncbi.nlm.nih.gov/articles/PMC1413730/)

## E047　人體概論・配子生成與第一、二週、泌尿、內分泌與生殖系統・女性生殖系統

2026-12-24　絕對化　狀態：已修正

| 原本 | 改成 |
|---|---|
| 黃體期固定 14 天，會變的是濾泡期。所以 35 天週期的人，大約第 21 天排卵。 | 黃體期變化較小，教科書當作 14 天；會變的主要是濾泡期。所以 35 天週期的人，大約第 21 天排卵。（實際統計 60 萬個週期，黃體期平均 12.4 天，多數人在 7–17 天之間，所以用日期推算排卵只是估計，不能拿來避孕。） |
| 排卵前期長短會變，黃體期固定約 14 天，所以排卵日是下次月經往前推 14 天。 | 排卵前期長短會變，黃體期大約 14 天，所以排卵日用「下次月經往前推 14 天」來估計。 |
| 黃體期幾乎固定 14 天，會變的是前面的濾泡期。 | 黃體期變化較小，考試當作 14 天；會變的主要是前面的濾泡期。 |

- 為什麼：黃體期不是固定 14 天；大型統計平均 12.4 天，範圍約 7–17 天。
- 根據：[Bull 等《Real-world menstrual cycle characteristics of more than 600,000 menstrual cycles（npj Digit Med 2019;2:83）》](https://pmc.ncbi.nlm.nih.gov/articles/PMC6710244/)

## E048　泌尿、內分泌與生殖系統・女性生殖系統

2026-12-24　內容要一致　狀態：已修正

| 原本 | 改成 |
|---|---|
| 膜融合／快速阻擋：去極化 | 膜融合／快速阻擋：卵的細胞膜改變（考試寫去極化） |

- 為什麼：和受精那一章一致：哺乳類是否靠電位變化阻擋有爭議，詳見「生殖細胞與第 1–2 週」。
- 根據：**來源待補**

## E049　微生物與免疫學・細菌構造、代謝、遺傳與滅菌

2026-12-24　過時／過度簡化　狀態：已修正

| 原本 | 改成 |
|---|---|
| 只有 Bacillus 和 Clostridium 會做。 | 醫學上重要的是 Bacillus、Clostridium，以及改名後的 *Clostridioides difficile*（考試仍寫 Clostridium）。 |

- 為什麼：會產孢的菌不只兩屬；困難梭菌已改名為 Clostridioides difficile。
- 根據：[OpenStax《Microbiology》4.4 Gram-Positive Bacteria](https://openstax.org/books/microbiology/pages/4-4-gram-positive-bacteria)

## E050　微生物與免疫學・細菌構造、代謝、遺傳與滅菌

2026-12-24　相關不等於因果　狀態：已修正

| 原本 | 改成 |
|---|---|
| 失衡（dysbiosis）和肥胖、糖尿病、癌症都有關，不只腸道病。 | 失衡（dysbiosis）和肥胖、糖尿病、癌症都有關聯，不只腸道病；多數研究看到的是「一起出現」，還不能說是它造成的。 |

- 為什麼：目前多為相關性證據，避免寫成因果。
- 根據：[OpenStax《Nutrition for Nurses》4.4 The Nurse’s Role in the Promotion of Gut Health](https://openstax.org/books/nutrition/pages/4-4-the-nurses-role-in-the-promotion-of-gut-health)

## E051　微生物與免疫學・細菌構造、代謝、遺傳與滅菌

2026-12-24　機轉缺漏　狀態：已修正

| 原本 | 改成 |
|---|---|
| 平常關;有乳糖時，乳糖拉走 repressor → 開; | 平常關;有乳糖時，它變成 allolactose，拉走 repressor → 開;葡萄糖也要用完，cAMP–CAP 才會把它開到最大; |

- 為什麼：真正的誘導物是 allolactose；而且 lac operon 還受葡萄糖（catabolite repression）控制，漏掉會答錯「兩種糖都有」的題目。
- 根據：[OpenStax《Microbiology》11.7 Gene Regulation: Operon Theory](https://openstax.org/books/microbiology/pages/11-7-gene-regulation-operon-theory)

## E052　微生物與免疫學・MHC 與 T 細胞發育

2026-12-24　絕對化　狀態：已修正

| 原本 | 改成 |
|---|---|
| 只有專業 APC：樹突、巨噬、B 細胞; | 平常只有專業 APC：樹突、巨噬、B 細胞（胸腺上皮也有；人的 T 細胞活化後也會長）; |

- 為什麼：胸腺上皮用 MHC II 做正向選擇，同一章後面就會用到；人類活化的 T 細胞也表現 MHC II（後者來源待補）。
- 根據：[OpenStax《Anatomy and Physiology 2e》21.3 The Adaptive Immune Response: T lymphocytes and Their Functional Types](https://openstax.org/books/anatomy-and-physiology-2e/pages/21-3-the-adaptive-immune-response-t-lymphocytes-and-their-functional-types)

## E053　微生物與免疫學・梭菌與厭氧菌

2026-12-24　考試與現行說法不同　狀態：已修正

| 原本 | 改成 |
|---|---|
| 困難梭菌的 A、B 毒素在這門課也列為不是。 | 困難梭菌的 A、B 毒素在這門課也列為不是。<br>（加上兩種說法的對照） |

- 為什麼：課堂分類保留；補充現行對 TcdA、TcdB 作用方式的說明。（「很多書歸在單鏈 AB 型」這句的來源待補，教科書節只支持使 GTP 結合蛋白失活。）
- 根據：[OpenStax《Microbiology》24.3 Bacterial Infections of the Gastrointestinal Tract](https://openstax.org/books/microbiology/pages/24-3-bacterial-infections-of-the-gastrointestinal-tract)

## E054　微生物與免疫學・小 RNA 病毒與冠狀病毒

2026-12-24　數字錯誤　狀態：已修正

| 原本 | 改成 |
|---|---|
| 約 90% 沒症狀，因為抗體在病毒血症階段就擋住了。 | 約七成（72%）完全沒症狀，另外約四分之一只有輕微腸胃或感冒樣症狀，真正麻痺的不到 1%。多數人的抗體在病毒血症階段就擋住了。 |

- 為什麼：教科書數字是約 72% 無症狀、25% 輕症；90% 是把輕症也算進去的舊說法。
- 根據：[OpenStax《Microbiology》26.3 Acellular Diseases of the Nervous System](https://openstax.org/books/microbiology/pages/26-3-acellular-diseases-of-the-nervous-system)

## E055　微生物與免疫學・絲狀、呼腸孤、本洋與沙狀病毒

2026-12-24　適用條件　狀態：已修正

| 原本 | 改成 |
|---|---|
| 嬰幼兒是輪狀病毒，成人和各年齡群聚是諾羅病毒。 | 嬰幼兒是輪狀病毒（疫苗普及的地方已經少很多），成人和各年齡群聚是諾羅病毒。 |

- 為什麼：疫苗普及後排名已改變，要加上條件。
- 根據：[OpenStax《Microbiology》24.4 Viral Infections of the Gastrointestinal Tract](https://openstax.org/books/microbiology/pages/24-4-viral-infections-of-the-gastrointestinal-tract)

## E056　微生物與免疫學・肝炎病毒

2026-12-24　例外　狀態：已修正

| 原本 | 改成 |
|---|---|
| → 糞口傳染;急性，不變慢性; | → 糞口傳染;急性，一般不變慢性（例外：免疫低下的人得 E 型可能變慢性）; |

- 為什麼：E 型肝炎第 3 型在器官移植等免疫低下的病人可以變慢性（來源待補）。
- 根據：**來源待補**

## E057　微生物與免疫學・腫瘤免疫

2026-12-24　過度簡化　狀態：已修正

| 原本 | 改成 |
|---|---|
| PD-1 在 T 細胞，PD-L1 在腫瘤細胞。 | PD-1 在 T 細胞，PD-L1 在腫瘤細胞（腫瘤裡的巨噬細胞、樹突細胞也會有）。 |

- 為什麼：PD-L1 不只在腫瘤細胞，免疫細胞也會表現，而且會影響藥物反應判讀。
- 根據：**來源待補**

## E058　微生物與免疫學・疫苗與免疫治療

2026-12-24　絕對化　狀態：已修正

| 原本 | 改成 |
|---|---|
| 要追加、要佐劑;誰都可以打 | 多半要追加、要佐劑;免疫低下的人和孕婦多半也能打（對成分嚴重過敏的人不行） |

- 為什麼：沒有任何疫苗是「誰都可以打」。
- 根據：[OpenStax《Microbiology》18.5 Vaccines](https://openstax.org/books/microbiology/pages/18-5-vaccines)

## E059　寄生蟲學・絛蟲

2026-12-24　內容矛盾　狀態：已修正

| 原本 | 改成 |
|---|---|
| ## 6. 短小絛蟲：最小，卻最會傳 | ## 6. 短小絛蟲：人的腸道裡最小，卻最會傳 |
| 它也是唯一卵有卵蓋的絛蟲。 | 絛蟲裡只有裂頭這一類（廣節裂頭、曼森裂頭）的卵有卵蓋。 |

- 為什麼：同一章前面寫最小的是包膜絛蟲；短小絛蟲是「人腸道裡」最小。曼森裂頭的卵也有卵蓋，不是廣節裂頭獨有。
- 根據：**來源待補**

## E060　寄生蟲學・血液與組織原蟲

2026-12-24　絕對化　狀態：已修正

| 原本 | 改成 |
|---|---|
| 血裡看不到它，要抽骨髓或脾臟。 | 血裡很少看得到，診斷多半要抽骨髓或脾臟。 |

- 為什麼：免疫低下（例如 HIV）的病人，周邊血有時看得到，現在也可以用血液 PCR。
- 根據：**來源待補**

## E061　寄生蟲學・吸蟲

2026-12-24　過度簡化　狀態：已修正

| 原本 | 改成 |
|---|---|
| 吸蟲都要先進螺，再進第二個中間宿主，最後被人吃掉。 | 吸蟲都要先進螺，接著進第二個中間宿主（或附在水草上），最後被人吃掉。 |

- 為什麼：肝蛭、薑片蟲的囊蚴附在水生植物上，沒有第二中間宿主。
- 根據：[OpenStax《Microbiology》24.6 Helminthic Infections of the Gastrointestinal Tract](https://openstax.org/books/microbiology/pages/24-6-helminthic-infections-of-the-gastrointestinal-tract)

## E062　寄生蟲學・節肢動物

2026-12-24　絕對化　狀態：已修正

| 原本 | 改成 |
|---|---|
| 只有蚊子是母的才吸血。 | 蚊子、白蛉、蚋、斑虻只有母的吸血；臭蟲、跳蚤、采采蠅、錐蝽公母都吸。 |

- 為什麼：只有雌蟲吸血的不只蚊子，白蛉、蚋、斑虻也是。
- 根據：**來源待補**

## E063　寄生蟲學・腸道線蟲

2026-12-24　內容矛盾　狀態：已修正

| 原本 | 改成 |
|---|---|
| 別的線蟲產的卵一定要離開人體才會變成有感染力。只有它的幼蟲在腸子裡就能變成絲狀幼蟲，鑽回腸壁再感染一次，所以幾十年都在。 | 大多數線蟲產的卵要離開人體才會變成有感染力。它的幼蟲卻在腸子裡就能變成絲狀幼蟲，鑽回腸壁再感染一次，所以幾十年都在。 |

- 為什麼：同一章後面列出蟯蟲、菲律賓毛線蟲也會自體感染，「只有它」前後矛盾。
- 根據：**來源待補**

## E064　生物化學（二）・胺基酸分解與尿素循環

2026-12-24　定義過度簡化　狀態：已修正

| 原本 | 改成 |
|---|---|
| synthetase 要用 ATP（glutamine synthetase），synthase 不用。 | synthetase 一定用 ATP 這類高能分子（glutamine synthetase）；synthase 在課本裡多指不用 ATP 的（現行國際命名把 synthase 放寬成兩種都能叫，考試照課本分）。 |

- 為什麼：國際命名（NC-IUBMB）現在允許 synthase 用在任何合成酵素。
- 根據：**來源待補**

## E065　生物化學（二）・脂肪酸氧化與酮體

2026-12-24　過度簡化　狀態：已修正

| 原本 | 改成 |
|---|---|
| acetone 只會呼出去，不能當能量。 | acetone 主要呼出去，幾乎不能當能量。 |

- 為什麼：少量丙酮可在肝轉成可用的中間物，不是完全不能用。
- 根據：**來源待補**

## E066　生物化學（二）・器官間代謝與荷爾蒙

2026-12-24　機轉缺漏　狀態：已修正

| 原本 | 改成 |
|---|---|
| 只有 GLUT4 受胰島素控制。 | 主要受胰島素控制的是 GLUT4。β 細胞真正的「感測器」是裡面的 glucokinase（Km 高，血糖高才加速），GLUT2 只是讓葡萄糖自由進來；人的 β 細胞其實 GLUT1 也很多。 |

- 為什麼：血糖感測的關鍵步驟是 glucokinase，GLUT2 不是限速；人類 β 細胞 GLUT1 表現高於鼠類（來源待補）。
- 根據：**來源待補**

## E067　普通生物學・細胞訊息傳遞

2026-12-24　錯誤　狀態：已修正

| 原本 | 改成 |
|---|---|
| （咖啡因擋它，所以提神）。 | 。咖啡因提神主要是因為擋住腺苷（adenosine）受體；要很高的濃度才會明顯擋住磷酸二酯酶。 |

- 為什麼：提神的主要機轉是腺苷受體拮抗，不是磷酸二酯酶抑制；也和神經科學「腦波與睡眠」那章一致。
- 根據：[OpenStax《Anatomy and Physiology 2e》15.4 Drugs that Affect the Autonomic System](https://openstax.org/books/anatomy-and-physiology-2e/pages/15-4-drugs-that-affect-the-autonomic-system)

## E068　普通生物學・滲透調節與排泄

2026-12-24　過度簡化　狀態：已修正

| 原本 | 改成 |
|---|---|
| ## 1. 過濾：不挑，只看大小 | ## 1. 過濾：主要看大小 |
| 尿裡有紅血球，就表示篩子受傷了。 | 篩子還帶負電，會把白蛋白推開。尿裡有紅血球，可能是篩子受傷，也可能是結石、發炎或腫瘤在下面的尿路出血。 |
| 葡萄糖、胺基酸全部；不受激素管 | 葡萄糖、胺基酸全部；考試寫不受激素管（其實 angiotensin II、PTH 也會調） |

- 為什麼：過濾還受電荷影響（同章後面寫「負電變少，蛋白質就漏出來」）；血尿不等於腎絲球壞掉；近曲小管也受 angiotensin II、PTH 調節。（來源支持電荷這一點；其他兩點的來源待補。）
- 根據：[OpenStax《Anatomy and Physiology 2e》25.4 Microscopic Anatomy of the Kidney](https://openstax.org/books/anatomy-and-physiology-2e/pages/25-4-microscopic-anatomy-of-the-kidney)

## E069　普通生物學・基因表現與調控

2026-12-24　絕對化　狀態：已修正

| 原本 | 改成 |
|---|---|
| 每個細胞的 DNA 都一樣，為什麼皮膚和神經長得不同？ | 身體的細胞 DNA 幾乎都一樣（例外：淋巴球重組過抗體和受體基因，精卵只有一半，成熟紅血球沒有核），為什麼皮膚和神經長得不同？ |

- 為什麼：淋巴球的 V(D)J 重組、生殖細胞、成熟紅血球都是例外。（來源支持紅血球；其他來源待補。）
- 根據：[OpenStax《Anatomy and Physiology 2e》3.3 The Nucleus and DNA Replication](https://openstax.org/books/anatomy-and-physiology-2e/pages/3-3-the-nucleus-and-dna-replication)

## E070　普通生物學・免疫與生殖

2026-12-24　內容要一致　狀態：已修正

| 原本 | 改成 |
|---|---|
| 馬上有效，但幾週就沒了。 | 馬上有效，但幾週到幾個月就沒了。 |

- 為什麼：母親的 IgG 可以留約六個月；和微免疫苗章寫的「幾個月」一致。
- 根據：[OpenStax《Microbiology》18.5 Vaccines](https://openstax.org/books/microbiology/pages/18-5-vaccines)

## E071　生物化學（一）・酵素與輔酶

2026-12-24　過時　狀態：已修正

| 原本 | 改成 |
|---|---|
| ## 2. 六大類 | ## 2. 傳統六大類（現在是七類） |
| > 6 連接／要 ATP | > 6 連接／要 ATP > 7 轉位／2018 年新增：把離子或分子搬過膜，例如 Na⁺/K⁺-ATPase |

- 為什麼：國際酵素命名現有 EC 7 轉位酶（translocase）；考古題多半只考六類。（2018 這個年份來源待補。）
- 根據：[IUBMB《Enzyme Nomenclature：EC 7 Translocases》](https://iubmb.qmul.ac.uk/enzyme/EC7/)

## E072　生物化學（一）・糖解、糖質新生、PPP 與肝醣

2026-12-24　絕對化　狀態：已修正

| 原本 | 改成 |
|---|---|
| G6Pase，只有肝和腎有 | G6Pase，主要在肝和腎（小腸也有一點），肌肉沒有 |

- 為什麼：小腸也有 G6Pase；考試重點是「肌肉沒有」。
- 根據：**來源待補**

## E073　生物化學（一）・核酸與分子生物技術

2026-12-24　絕對化　狀態：已修正

| 原本 | 改成 |
|---|---|
| DNA 環狀，沒有端粒; | DNA 多半環狀，沒有端粒（少數例外，如 Borrelia 是線狀）; |

- 為什麼：Borrelia 等少數細菌有線狀染色體。
- 根據：[OpenStax《Microbiology》9.1 How Microbes Grow](https://openstax.org/books/microbiology/pages/9-1-how-microbes-grow)

## E074　流行病學・篩檢與診斷工具

2026-12-24　適用條件　狀態：已修正

| 原本 | 改成 |
|---|---|
| 盛行率很低時陽性多半是假的。 | 盛行率很低時，陽性裡面假的比例會變高。 |
| 可以提高特異度。 | 可以提高特異度。<br>（加上兩種說法的對照） |
| 是檢查本身的性質 | 理論上是檢查本身的性質 |

- 為什麼：篩檢建議要看盛行率與治療效益；敏感度、特異度在不同嚴重度的病人身上其實也會變（spectrum effect）。
- 根據：[美國 CDC《Revised Recommendations for HIV Testing of Adults, Adolescents, and Pregnant Women in Health-Care Settings（MMWR 2006;55 RR-14）》](https://www.cdc.gov/mmwr/preview/mmwrhtml/rr5514a1.htm)

## E075　泌尿、內分泌與生殖系統・女性生殖系統

2026-12-24　絕對化　狀態：已修正

| 原本 | 改成 |
|---|---|
| 黃體期固定 14 天 | 黃體期約 14 天 |

- 為什麼：和課文一致。
- 根據：[Bull 等《Real-world menstrual cycle characteristics of more than 600,000 menstrual cycles（npj Digit Med 2019;2:83）》](https://pmc.ncbi.nlm.nih.gov/articles/PMC6710244/)

## E076　微生物與免疫學・小 RNA 病毒與冠狀病毒

2026-12-24　數字錯誤　狀態：已修正

| 原本 | 改成 |
|---|---|
| 約 90% 無症狀，只有約 1% 癱瘓 | 約 72% 無症狀、約 25% 只有輕症，不到 1% 癱瘓 |

- 為什麼：和課文一致；「90%」是把輕症也算進去。
- 根據：[OpenStax《Microbiology》26.3 Acellular Diseases of the Nervous System](https://openstax.org/books/microbiology/pages/26-3-acellular-diseases-of-the-nervous-system)

## E077　神經系統・運動控制

2026-12-24　絕對化　狀態：已修正

| 原本 | 改成 |
|---|---|
| 上下運動神經元一起壞，只有 ALS 這樣，而且感覺正常。 | 上下運動神經元一起壞、感覺又正常，最典型的是 ALS。 |

- 為什麼：頸椎脊髓病變等也可能同時有上、下運動神經元症狀，「只有」太絕對；答案不變。
- 根據：**來源待補**

## E078　呼吸循環系統・體循環動脈

2026-12-24　用語　狀態：已修正

| 原本 | 改成 |
|---|---|
| 只有肝靜脈直接進下腔靜脈。 | 選項裡只有肝靜脈直接進下腔靜脈（腎靜脈、腰靜脈也會，但不在選項裡）。 |

- 為什麼：避免誤會成「下腔靜脈只收肝靜脈」；答案不變。
- 根據：[OpenStax《Anatomy and Physiology 2e》20.5 Circulatory Pathways](https://openstax.org/books/anatomy-and-physiology-2e/pages/20-5-circulatory-pathways)

## E079　微生物與免疫學・肝炎病毒

2026-12-24　例外　狀態：已修正

| 原本 | 改成 |
|---|---|
| A、E 只有急性 | A、E 一般只有急性（免疫低下的人得 E 型可能變慢性） |

- 為什麼：和課文一致（來源待補）。
- 根據：**來源待補**

## E080　流行病學・疾病的測量

2026-12-24　絕對化　狀態：已修正

| 原本 | 改成 |
|---|---|
| 老人多的地方粗死亡率一定高 | 老人多的地方粗死亡率通常比較高 |

- 為什麼：粗死亡率還受各年齡死亡率影響，不是一定。
- 根據：**來源待補**

## E081　微生物與免疫學・芽孢桿菌、白喉桿菌、李斯特菌、微生物與免疫學・細菌構造、代謝、遺傳與滅菌

2026-12-24　過度簡化　狀態：已修正

| 原本 | 改成 |
|---|---|
| 會產孢的只有Bacillus（需氧）與 Clostridium（厭氧） | 醫學上重要的產孢菌：Bacillus（需氧）與 Clostridium（厭氧） |
| 只有Bacillus 與 Clostridium會做 | 醫學上重要的是Bacillus 與 Clostridium |

- 為什麼：和課文一致：其他屬也有產孢菌，只是醫學上較少考。
- 根據：[OpenStax《Microbiology》4.4 Gram-Positive Bacteria](https://openstax.org/books/microbiology/pages/4-4-gram-positive-bacteria)

## E082　寄生蟲學・絛蟲

2026-12-24　絕對化　狀態：已修正

| 原本 | 改成 |
|---|---|
| 唯一有卵蓋的絛蟲卵，另一端有小突起。 | 四個選項裡只有它有卵蓋（同樣是裂頭類的曼森裂頭絛蟲，卵也有卵蓋），另一端有小突起。 |

- 為什麼：裂頭類絛蟲的卵都有卵蓋；答案不變。
- 根據：**來源待補**

## E083　微生物與免疫學・梭菌與厭氧菌

2026-12-24　過度簡化　狀態：已修正

| 原本 | 改成 |
|---|---|
| 會產孢子的只有 Bacillus 和 Clostridium | 醫學上重要的產孢菌是 Bacillus 和 Clostridium |

- 為什麼：和課文一致：其他屬也有產孢菌，只是醫學上較少考。
- 根據：[OpenStax《Microbiology》4.4 Gram-Positive Bacteria](https://openstax.org/books/microbiology/pages/4-4-gram-positive-bacteria)

## E084　呼吸循環系統・呼吸系統解剖與肺的血液供應、人體概論・人體結構概論

2026-12-25　定義錯誤　狀態：已修正

| 原本 | 改成 |
|---|---|
| 拳頭是肺，貼著拳頭那層是臟層，外面那層是壁層，中間的空氣就是肋膜腔。所以兩層在肺門連在一起，而肺其實在腔的外面。 | 拳頭是肺，貼著拳頭那層是臟層，外面那層是壁層；兩層在肺門連在一起，所以肺其實在腔的外面。比喻只到這裡：氣球裡有空氣，正常的肋膜腔（胸膜腔）沒有。它是 potential space（潛在空間），兩層幾乎貼著，中間只有薄薄一層胸膜液，沒有游離空氣。空氣跑進去，就是氣胸。 |
| 兩層可以互相滑動，中間有空隙。 | 兩層沒有黏死，隔著薄薄一層胸膜液，可以互相滑動。 |
| 肋膜腔裡只有幾毫升液體。 | 正常的胸膜液很少，每公斤體重約 0.1–0.2 mL，遠遠不到半滿。 |
| 漿膜像拳頭壓進氣球：貼著拳頭（器官）的是臟層，外面那層是壁層。 | 漿膜像拳頭壓進氣球：貼著拳頭（器官）的是臟層，外面那層是壁層。氣球只用來看兩層怎麼包，正常兩層之間是一點點漿膜液，沒有空氣。 |
| 想像拳頭壓進氣球：貼著拳頭的是臟層，外面那層是壁層。 | 想像拳頭壓進氣球：貼著拳頭的是臟層，外面那層是壁層。<br>氣球只用來看兩層怎麼包，不代表中間有空氣。以胸膜腔為例，它是 potential space（潛在空間）：兩層幾乎貼著，正常只有薄薄一層胸膜液，沒有游離空氣。 |
| 【必懂】漿膜兩層：貼器官的是臟層，貼體壁的是壁層，中間有液體潤滑。 | 【必懂】漿膜兩層：貼器官的是臟層，貼體壁的是壁層，中間有液體潤滑。<br><br>【易錯陷阱】胸膜腔是潛在空間（potential space）：正常只有薄薄一層胸膜液，沒有游離空氣。空氣跑進去就是氣胸。 |
| 兩層中間的空隙，只有一點液體。 | 兩層之間的潛在空間，正常只有薄薄一層液體，沒有空氣。 |

- 為什麼：原本的詳解把氣球比喻裡的空氣說成胸膜腔的內容。正常的胸膜腔是潛在空間，只有薄層胸膜液，沒有游離空氣；有空氣是氣胸。OpenStax 22.3 節把胸膜腔內壓寫成腔內「空氣」的壓力，容易造成同樣的誤解，所以這裡不採用那句。
- 根據：[OpenStax《Anatomy and Physiology 2e》22.2 The Lungs](https://openstax.org/books/anatomy-and-physiology-2e/pages/22-2-the-lungs)；[StatPearls《Anatomy, Thorax, Pleurae（PMID 31082123，說明胸膜腔是潛在空間）》](https://pubmed.ncbi.nlm.nih.gov/31082123/)；[StatPearls《Anatomy, Thorax, Lung Pleura And Mediastinum（說明正常只有極少量漿液、空氣進入即為氣胸）》](https://www.ncbi.nlm.nih.gov/books/NBK519048/)；[StatPearls《Pleurisy（正常胸膜液量 0.1–0.2 mL/kg）》](https://www.ncbi.nlm.nih.gov/books/NBK558958/)

## E085　人體概論・人體結構概論

2026-12-25　過度簡化　狀態：已修正

| 原本 | 改成 |
|---|---|
| 肺就是靠這層液體被胸壁拉著張開。空氣跑進去，黏力消失，肺就縮掉（氣胸）。 | 以胸膜腔為例，液體的表面張力加上腔內的負壓，讓肺跟著胸壁張開。空氣跑進去，兩層分開、負壓消失，肺就靠自己的彈性往內縮（氣胸）。 |

- 為什麼：原本只寫「黏力消失」。肺塌陷還牽涉到負壓消失和肺本身的彈性回縮，也和呼吸生理那一章的說法一致。
- 根據：[OpenStax《Anatomy and Physiology 2e》22.2 The Lungs](https://openstax.org/books/anatomy-and-physiology-2e/pages/22-2-the-lungs)；[StatPearls《Pneumothorax（空氣進入後壓力差消失、肺塌陷）》](https://www.ncbi.nlm.nih.gov/books/NBK441885/)；[StatPearls《Anatomy, Thorax, Lung Pleura And Mediastinum（說明正常只有極少量漿液、空氣進入即為氣胸）》](https://www.ncbi.nlm.nih.gov/books/NBK519048/)

## E086　男性泌尿生殖系統疾病・尿路結石、感染、阻塞和逆流

2027-01-02　過度簡化　狀態：已修正

| 原本 | 改成 |
|---|---|
| ／ 無症狀菌尿 ／ 只有孕婦和泌尿手術前要治 ／ ／ | ／ 無症狀菌尿 ／ 只有孕婦，和要做會傷到黏膜的泌尿道內視鏡手術（例如 TURP、輸尿管鏡）的人要治 ／ 老人、糖尿病、長期放尿管、單純看一下的膀胱鏡都不用 ／ |

- 為什麼：「泌尿手術」範圍太大。指引只限會傷到黏膜的內視鏡處置；診斷性膀胱鏡、糖尿病、長期尿管都不建議治。GPT 審 v82 時提出，打開來源對過。
- 根據：[American Academy of Family Physicians《Asymptomatic Bacteriuria（Am Fam Physician 2020;102:99，整理 IDSA 2019 指引）》](https://www.aafp.org/afp/2020/0715/p99.html)

## E087　病理學・生殖與乳房病理

2027-01-02　過度簡化　狀態：已修正

| 原本 | 改成 |
|---|---|
| 先看有沒有肌上皮細胞：有這一層，就是還沒鑽出去（原位癌、良性）；沒有，就是侵襲。 | 先看管子外圍有沒有肌上皮細胞：有這一層，就是還沒鑽出去（原位癌、良性）；沒有，多半是侵襲。例外是包囊性乳突癌（encapsulated papillary carcinoma）：外圍也沒有肌上皮，但沒有侵襲、不是高惡性度的，分期仍當原位癌。 |

- 為什麼：原本沒說是看管子外圍那一層，會和下一行「乳突狀原位癌的乳突中軸沒有肌上皮」互相打架，也漏了包囊性乳突癌這個例外。GPT 審 v82 時提出，打開來源對過。
- 根據：[PathologyOutlines《Encapsulated papillary carcinoma》](https://pathologyoutlines.com/topic/breastmalignantencapsulatedpapillary.html)；[Pal 等《Papillary Carcinoma of the Breast: An Overview（Breast Cancer Res Treat 2010;122:637）》](https://pmc.ncbi.nlm.nih.gov/articles/PMC3244819)

## E088　消化系統疾病・腸子：腹瀉、發炎性腸病、大腸癌

2027-01-02　過度簡化　狀態：已修正

| 原本 | 改成 |
|---|---|
| UC 得 8 年以上，要定期做大腸鏡看有沒有分化不良。 | UC 得 8 年以上，要定期做大腸鏡看有沒有分化不良。合併 PSC 的不能等 8 年，兩個病都確定後就開始，每年做。只有直腸發炎的，不用照這個排程。 |

- 為什麼：漏了重要例外：合併原發性硬化性膽管炎（PSC）的人大腸癌風險高，不能等 8 年。起算點各指引不同，有的從診斷 PSC、有的從診斷腸炎。GPT 審 v82 時提出，打開來源對過。
- 根據：[Crohn's and Colitis Canada《Colonic dysplasia and cancer surveillance in IBD（2025）》](https://crohnsandcolitis.ca/Crohns_and_Colitis/documents/Support/Clinical_Care_Pathways/2025-06-23_Colon-dysplasia_ENG_Final.pdf)
