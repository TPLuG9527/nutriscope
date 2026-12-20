# 开源天然食物全营养数据库 & MCP 项目 · 品牌命名提案
> **Document Owner**: `@carbon` (Brand Naming, Aesthetic Prompt Engineering & Design Director)  
> **Scope**: GitHub Open-Source Monorepo · NPM Core SDK · Personal Agent MCP Server · 微信小程序 & H5/PWA  
> **Core Positioning**: 100% 免费开源 · 仅收录天然原型食物 · 宏量 + 37 项微量营养素全透明（对标中国 DRIs 2023） · 轻量「+」餐盘快算 · 严谨论文循证专题库 · 原生支持 Personal Agent (MCP)

---

## 一、 命名底层逻辑与筛选铁律

主流商业热量软件（如薄荷健康等）的核心痛点在于：**将真正决定健康的微量营养素（钾、镁、锌、铁、维生素 D/B12、Omega-3 等）锁进 VIP 付费墙，同时混杂大量成分失真的复合外卖菜品与制造焦虑的打卡红绿灯。**

因此，本项目的品牌命名必须同时击穿 **4 条硬性标准**，缺一不可：

1. **中英双语皆有巧思（谐音或双关）**：拒绝生硬直译。中文名与英文名各自具备耐人寻味的同音谐音或一语双关，且中英文在底层意象上形成跨语境呼应，无任何负面谐音。
2. **0.5 秒一眼看懂（高辨识度、零歧义）**：所有候选中文名均锚定**「食」**字核心，英文名锚定 **`Nutri-` / `-trition` / `Whole-`** 强语义词根；同时规避两类常见误区——**绝不让人误以为是“纯素食软件”（避开“食素”等歧义词）**，**绝不让人误以为是“拍照识菜软件”或“做菜菜谱软件”**。
3. **好记好敲、全域传播力强**：中文 2–4 字，朗朗上口，适合微信小程序搜索与社交口碑传播；英文 8–11 个字母，拼写干净，作为 GitHub 仓库名、`@slug/core`、`npx @slug/mcp-server` 命令行标识符极具极客质感。
4. **严丝合缝契合产品基因**：同时承载 **天然原型食物（Whole Foods）+ 微量营养素全透明（Open Micronutrients）+ 权威开源数据（USDA & China DRIs 2023）+ 论文级循证科普（Evidence-Based）+ Personal Agent 调用（MCP Ready）** 五大支柱。

---

## 二、 五大双语候选方案全景对比矩阵

| 排名 | 中文名 | 英文名 | GitHub / npm / MCP Slug | 核心谐音 & 双关锚点 | 一眼好懂度 | 双关巧思 | 传播记忆度 | 基因契合度 | 多端适配度 | **综合总分** |
| :--- | :--- | :--- | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **★ 首选** | **食原素** | **`NutriRoot`** | `nutriroot` | 中：谐音**「食元素/实元素」**（食+原型/溯源+营养素）<br>英：**本草根源** + **Linux `root` 最高开放权限** + 谐音 **`Route`** | 9.6 | **9.8** | 9.6 | **9.9** | **9.8** | **9.74 / 10** |
| **候选 2** | **食数** | **`NutriByte`** | `nutribyte` | 中：谐音**「实数 / 心里有“食”数 / 食术」**<br>英：谐音 **`NutriBite`（每一口营养 ↔ 开源数据字节）** | 9.5 | **9.7** | 9.5 | 9.6 | **9.8** | **9.62 / 10** |
| **候选 3** | **知食分子** | **`Knowtrition`** | `knowtrition` | 中：谐音**「知识分子」**（循证知食 + 37 项营养分子）<br>英：**`Know` + `Nutrition`** 同音无缝嵌合 | 9.3 | **9.9** | **9.9** | 9.5 | 9.2 | **9.56 / 10** |
| **候选 4** | **真食表** | **`WholeTab`** | `wholetab` | 中：谐音**「真实表」**（真原型食物 + 真实开源成分表）<br>英：**`Whole`**（全食/全量）+ **`Tab`**（成分表/速查页/零账单） | **9.9** | 9.2 | 9.3 | 9.5 | 9.5 | **9.48 / 10** |
| **候选 5** | **透食镜** | **`NutriScope`** | `nutriscope` | 中：谐音**「透视镜」**（击穿 VIP 毛玻璃墙，看透食物元素）<br>英：**Micro`scope`（微观透视镜）** + **Full `Scope`（全量作用域）** | 9.6 | 9.4 | 9.3 | 9.4 | 9.5 | **9.44 / 10** |

---

## 三、 五大候选方案深度拆解

### 方案 1（★ 首选推荐 Top Recommendation）：食原素 · `NutriRoot`

* **中文名**：**食原素**（拼音：`Shí Yuán Sù`）
* **英文名**：**`NutriRoot`**
* **GitHub / npm / MCP Slug**：
  * GitHub Repo: `nutriroot`
  * NPM Packages: `@nutriroot/core` · `@nutriroot/mcp-server`
  * MCP Server ID: `nutriroot-mcp`（CLI 启动：`npx @nutriroot/mcp-server`）
* **谐音与双关深度拆解**：
  1. **中文同音双关（「食原素」↔「食元素 / 实元素」）**：
     * **听觉直击痛点**：「原素」与**「元素」（微量元素、营养元素）**完全同音。用户一听一读，立刻联想到“查食物里的营养元素”，同时前置「食」字，彻底杜绝“吃素”歧义。
     * **字面一字一基石**：**「食」**（日常三餐食材）+ **「原」**（双重含义：① 只收未经深加工的**天然原型食物 Whole Foods**，不做复合外卖菜品；② **开源数据溯源 Open Origin**，每一条均标注 USDA FDC ID 与中国 DRIs 2023 标准）+ **「素」**（双重含义：① 宏量与 37 项微量**营养素**全覆盖；② 视觉与交互**朴素克制**，零广告、零打卡焦虑）。
     * **进阶谐音「实元素」**：坚持科学诚实——USDA 未测项严格标记为 `null`（未测）而非伪造为 `0`，做实打实的营养元素库。
  2. **英文三重双关（`NutriRoot` ↔ Botanical `Root` / Unix `root` / Homophone `Route`）**：
     * **第一重（原型本源 Botanical Root）**：`Nutri`（营养）+ `Root`（植物根茎与自然本源），直观传达“回归天然原型食材”的设计哲学，与中文的「原」精准对仗。
     * **第二重（极客开源双关 Unix `root` Access）**：在软件工程与 Agent 生态中，`root` 代表**系统最高底层权限**。商业 App 把微量元素锁在 VIP 权限墙后，而 `NutriRoot` 直接赋予每一位普通用户与 Personal Agent 访问全部 37 项微量营养素与循证文献的 **`root` 级开放权限**。
     * **第三重（英文同音谐音 `NutriRoute`）**：在美式英语中 `Root` 与 **`Route`（路径/指南）** 同音（`/ruːt/`），寓意不仅提供底层数据，更通过论文级循证专题库为用户指明科学饮食路径。
* **一句话 Slogan**：
  * **中文主 Slogan**：**看清每一口天然食物的底层「原素」。**
  * **小程序副标题版**：**天然原型食物 · 37 项微量营养素免费开源查**
  * **English Slogan**: **Root-level nutrition truth for whole foods — 100% open, down to every micronutrient.**
* **适用性评分（综合 `9.74 / 10`）**：
  * 好理解度 `9.6` | 谐音双关巧思 `9.8` | 记忆与传播力 `9.6` | 底层逻辑契合度 `9.9` | GitHub/MCP/小程序适配度 `9.8`

---

### 方案 2：食数 · `NutriByte`

* **中文名**：**食数**（拼音：`Shí Shù`）
* **英文名**：**`NutriByte`**
* **GitHub / npm / MCP Slug**：
  * GitHub Repo: `nutribyte`
  * NPM Packages: `@nutribyte/core` · `@nutribyte/mcp-server`
  * MCP Server ID: `nutribyte-mcp`
* **谐音与双关深度拆解**：
  1. **中文三重谐音（「食数」↔「实数」↔「心里有“食”数」↔「食术」）**：
     * **字面秒懂**：**食**物营养**数**据 / 热量与元素**数**值，极简两字，克制利落，极具瑞士国际主义工具感。
     * **谐音一「实数」**（Real Numbers / 实打实的数字）：拒绝商业软件的模糊估算与付费遮挡，从蛋白密度（`g/100kcal`）、净碳水到毫克级钾钠镁锌，全部给足可核验的权威“实数”。
     * **谐音二「心里有“食”数」**（化用国民熟语“心里有数”）：完美呼应本项目的**无痕「+」号餐盘快算器**——不做强制每日打卡日记，随手点选几样家常份量食材，这顿饭营养够不够，心里有“食”数。
     * **谐音三「食术」**：有同行评审论文支撑的循证饮食之术。
  2. **英文同音双关（`NutriByte` ↔ `NutriBite`）**：
     * **听觉同音 `Bite`（每一口食物）**：读音与 *Nutri-Bite* 完全一致，贴合“按中国家庭真实一口、一碗、一掌心估算营养”的交互体验。
     * **视觉字面 `Byte`（开源数据字节）**：点明其作为 GitHub 开源结构化数据库与 Personal Agent MCP Server 的技术底座——把每一口天然食物（*Every Bite*），转化为人与 AI Agent 皆可自由读取的开放数据字节（*Open Bytes*）。
* **一句话 Slogan**：
  * **中文主 Slogan**：**原型营养全摊开，每一餐都心里有「食数」。**
  * **小程序副标题版**：**开源天然食物营养数据与餐盘快算工具**
  * **English Slogan**: **Every bite of whole-food nutrition, open to the last byte.**
* **适用性评分（综合 `9.62 / 10`）**：
  * 好理解度 `9.5` | 谐音双关巧思 `9.7` | 记忆与传播力 `9.5` | 底层逻辑契合度 `9.6` | GitHub/MCP/小程序适配度 `9.8`

---

### 方案 3：知食分子 · `Knowtrition`

* **中文名**：**知食分子**（拼音：`Zhī Shí Fèn Zǐ`）
* **英文名**：**`Knowtrition`**
* **GitHub / npm / MCP Slug**：
  * GitHub Repo: `knowtrition`
  * NPM Packages: `@knowtrition/core` · `@knowtrition/mcp-server`
  * MCP Server ID: `knowtrition-mcp`
* **谐音与双关深度拆解**：
  1. **中文国民级谐音 + 精准结构双关（「知食分子」↔「知识分子」）**：
     * **零成本记忆锚点**：借力家喻户晓的“知识分子”谐音，听一遍终身难忘，极度契合健身进阶人群、慢病科学控管人群与高认知极客用户的身份认同感。
     * **拆字即两大核心功能**：绝非为了玩梗而玩梗——前半词**「知食」**精准对应**严谨论文循证营养专题库**（像 Mars陈石 一样讲清生理机制与文献证据，做真正懂食物的人）；后半词**「分子」**精准对应**分子级微量营养素拆解**（穿透卡路里表象，直达氨基酸、Omega-3 脂肪酸、维生素与矿物质分子）。
  2. **英文同构嵌合双关（`Knowtrition` ↔ `Know` + `Nutrition`）**：
     * **读音即 `Nutrition`（营养学）**：任何人在 GitHub 或 MCP 列表中扫一眼读出来，0.1 秒即知是营养学项目。
     * **中英同构造词智慧**：英文将 `Nu-` 替换为同音的 **`Know`（认知/求真/循证）**，与中文将「知识」替换为同音的**「知食」**形成了惊人的跨语言对称——**“Don't just track nutrition; Knowtrition.”**
* **一句话 Slogan**：
  * **中文主 Slogan**：**不止算热量，做看懂微量元素与循证真相的「知食分子」。**
  * **小程序副标题版**：**全量微量元素查询 · 论文级循证营养百科**
  * **English Slogan**: **Beyond calorie counting — evidence-based nutrition down to the molecule.**
* **适用性评分（综合 `9.56 / 10`）**：
  * 好理解度 `9.3` | 谐音双关巧思 `9.9` | 记忆与传播力 `9.9` | 底层逻辑契合度 `9.5` | GitHub/MCP/小程序适配度 `9.2`（注：英文 11 字母略长于前两项，但传播话题度全榜第一）

---

### 方案 4：真食表 · `WholeTab`

* **中文名**：**真食表**（拼音：`Zhēn Shí Biǎo`）
* **英文名**：**`WholeTab`**
* **GitHub / npm / MCP Slug**：
  * GitHub Repo: `wholetab`
  * NPM Packages: `@wholetab/core` · `@wholetab/mcp-server`
  * MCP Server ID: `wholetab-mcp`
* **谐音与双关深度拆解**：
  1. **中文同音双关（「真食表」↔「真实表」）**：
     * **极致直白的一眼懂**：末尾一个**「表」**字（营养成分表 / DRIs 对照表），让任何年龄段用户（包括需要控血压/控血糖的长辈及孕产家庭）在微信搜索框看到名字的瞬间就明白它的核心用途。
     * **「真食」双关「真实」**：一指**“真食物（Real Whole Foods）”**——剔除一切高糖饮料、工业零食与配方不明的外卖菜品；二指**“真实透明”**——USDA CC0 原始数据 + 真实 DOI 核验文献，绝不靠锁表逼迫开会员。
  2. **英文多维双关（`WholeTab` = `Whole` × `Tab`）**：
     * **`Whole` 双重语义**：既代表 **Whole Foods（天然原型全食）**，又代表 **Whole Spectrum（宏微量营养素全谱完整呈现，绝无阉割）**。
     * **`Tab` 三重双关**：① **Nutrition `Tab`le（营养成分表）**，与中文「表」精准对应；② **Browser `Tab`（轻量速查标签页）**，免注册、无社交动态干扰，即查即走；③ **Dining `Tab`（账单双关："Zero VIP Tab"）**，这顿饭的营养账单清清楚楚，且永远不向用户收取 VIP 会员账单。
* **一句话 Slogan**：
  * **中文主 Slogan**：**只查天然「真食」，摊开完整营养「真实表」。**
  * **小程序副标题版**：**天然原型食物全营养成分与 DRIs 2023 对照表**
  * **English Slogan**: **The whole nutrition table for whole foods — zero paywalls, zero fluff.**
* **适用性评分（综合 `9.48 / 10`）**：
  * 好理解度 `9.9`（全场最直白） | 谐音双关巧思 `9.2` | 记忆与传播力 `9.3` | 底层逻辑契合度 `9.5` | GitHub/MCP/小程序适配度 `9.5`

---

### 方案 5：透食镜 · `NutriScope`

* **中文名**：**透食镜**（拼音：`Tòu Shí Jìng`）
* **英文名**：**`NutriScope`**
* **GitHub / npm / MCP Slug**：
  * GitHub Repo: `nutriscope`
  * NPM Packages: `@nutriscope/core` · `@nutriscope/mcp-server`
  * MCP Server ID: `nutriscope-mcp`
* **谐音与双关深度拆解**：
  1. **中文痛点狙击谐音（「透食镜」↔「透视镜」）**：
     * **极具画面感的破壁隐喻**：主流卡路里 App 最令用户反感的界面，就是微量营养素区域的“高斯模糊毛玻璃 + 开通 VIP 查看钾/镁/维生素”。「透食镜」谐音**「透视镜」**，精准传递“帮你一键看穿毛玻璃、把食物底细看个通透”的爽快感。
     * **透彻呈现食材细节**：不仅透视 37 项营养素，连**生熟状态差异、可食部折算比例（如带壳鸡蛋 88%、带皮香蕉 64%）、反向营养素排行**都像显微镜一样纤毫毕现。（*设计约束：Logo 图形采用瑞士网格放大刻度线而非相机快门，明确传达“数据透视”而非拍照识菜*）。
  2. **英文工程与科学双关（`NutriScope` = Micro`scope` × Full `Scope`）**：
     * **科学维度（Micro`scope` 营养显微镜）**：深入毫克（`mg`）与微克（`μg`）量级的微观营养洞察。
     * **工程维度（Full `Scope` 全域作用域）**：在 TypeScript 与 Agent 上下文中，`Scope` 代表作用域与覆盖边界——寓意从前端小程序速查、餐盘累加、反向检索到后端 Personal Agent MCP 协议的全链路营养能力覆盖。
* **一句话 Slogan**：
  * **中文主 Slogan**：**不打码、不锁表，做天然食物的微量元素「透食镜」。**
  * **小程序副标题版**：**免费透视原型食物宏量与 37 项微量营养素**
  * **English Slogan**: **Full-scope micronutrient clarity for natural whole foods.**
* **适用性评分（综合 `9.44 / 10`）**：
  * 好理解度 `9.6` | 谐音双关巧思 `9.4` | 记忆与传播力 `9.3` | 底层逻辑契合度 `9.4` | GitHub/MCP/小程序适配度 `9.5`

---

## 四、 最终决策建议（Top Recommendation）与落地配置

### 为什么强烈推荐「食原素 · `NutriRoot`」作为最终定名？

1. **战略定力最强——名字本身就是产品边界的护城河**：
   当用户问“为什么你们搜不到麻辣香锅和奶茶？”时，**「食原素（`NutriRoot`）」** 三个字本身就是最优雅的回答——我们只做回归自然根源的**原型食物（原 / Root）**，只呈现最本质的**营养元素（原素 / Elements）**。
2. **双关兼具大众直觉与极客信仰**：
   对微信小程序里的健身爱好者、控糖控压用户与宝妈而言，「食原素」= **查食物微量元素**，零门槛秒懂；对 GitHub 开源社区与配置 MCP Server 的 Personal Agent 玩家而言，**`NutriRoot`** = **拥有 `root` 最高开放权限的底层营养引擎**，极客共鸣拉满。
3. **品牌视觉延展性极佳**：
   「本草瑞士临床风（Swiss Botanical Clinical）」的视觉锚点色（本草深林绿 `#1E563B`）与「原素 / Root」意象天然契合，无论是做小程序图标、GitHub README 徽章还是循证专题印章都极具高级感与权威信任感。

> **备选双子星建议**：若用户更偏好极简两字数据工具感，可优先切至 **#2「食数 · `NutriByte`」**；若更侧重小红书/公众号循证科普破圈传播，可切至 **#3「知食分子 · `Knowtrition`」**。

### `brand.config.json` 一键替换就绪配置（供拍板后直接写入）

```json
{
  "name_zh": "食原素",
  "name_en": "NutriRoot",
  "slug": "nutriroot",
  "npm_scope": "@nutriroot",
  "mcp_server_name": "nutriroot-mcp",
  "slogan_zh": "看清每一口天然食物的底层「原素」",
  "slogan_en": "Root-level nutrition truth for whole foods — 100% open, down to every micronutrient.",
  "miniprogram_subtitle_zh": "天然原型食物 · 37项微量营养素免费开源查",
  "data_attribution_zh": "数据底座：USDA FoodData Central (CC0) · 参考标准：中国居民膳食营养素参考摄入量 (DRIs 2023)"
}
```
