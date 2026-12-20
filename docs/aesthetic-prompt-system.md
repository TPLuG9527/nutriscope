# 审美体系与 UI 提示词工程规范（Aesthetic & UI Prompt Engineering System · v2.0 Guizang Elevation Edition）
> **Document Owner**: `@carbon` (Brand Naming, Aesthetic Prompt Engineering & Design Director)  
> **Version**: **v2.0 — 归藏级视觉跃升、27 类食材影棚标本图鉴 & 榜单权威溯源升级版**  
> **Target Runtimes**: **Elyx** (`.elyx` Git-native plain-text UI design files) + **Taro 4.x** (React 18 + TypeScript · 微信小程序 `< 2.0 MB` & H5/PWA)  
> **Data & Engine Contract**: Strict alignment with `data/foods.json` (776 foods, 37 nutrients, `null` vs `0`), `data/dri-china-2023.json`, `data/evidence/`, and `@wholefood/core` (`NutritionEngine`)

---

## 一、 归藏（Guizang）审美与 UI 提示词工程方法论提炼

本设计系统深度吸收并重构了独立产品设计师与开源创作者 **归藏（`@op7418` / 归藏的AI工具箱 / `guizang-s-prompt` / `dsh-guizang-design`）** 的核心审美工程思想。大模型默认生成的健康类 UI 极易陷入“廉价 AI 模板味（AI Slop）”——刺眼纯白或灰底、悬浮圆角大阴影、荧光蓝紫渐变、制造饮食焦虑的红绿灯警告、以及空洞啰嗦的机器客服文案。

我们将归藏方法论凝练为驱动本项目 Elyx 设计稿与 Taro 前端落地的 **四大工程铁律**：

### 1. 精准狙击「AI 味」（Anti-AI-Slop Rules：视觉与文案双杀）
* **色彩去 AI 味**：**严禁**使用刺眼的 `#FFFFFF` 作为全局画布底色；**严禁**使用 Tailwind 默认亮蓝（`#3B82F6`）、“AI 标志性蓝紫霓虹渐变”（`#6366F1 → #A855F7`）或高饱和荧光糖果色饼图；采用基于 **OKLCH 感知均匀色彩空间** 调校的低饱和暖宣纸底色（`#F7F6F2`）与**单一高辨识度植物学锚点色**（本草深林绿 `#1E563B`）。
* **质感去 AI 味**：**严禁**滥用厚重黑灰弥散阴影（`shadow-xl`）、无意义的毛玻璃悬浮光晕、3D 拟物卡通食物贴纸或过度圆润的气泡卡片（`rounded-3xl`）。采用 **1px 发丝线边框（Hairline Border）+ 克制小圆角（`4px–10px`）** 建立精密秩序。
* **文案去 AI 味（借鉴 `/humanizer-zh`）**：**严禁**出现“总而言之”、“值得注意的是”、“开启您的健康轻盈之旅”等大模型套话；**严禁**使用商业减肥软件常见的恐吓式话术（如“红灯高危食物！千万别吃！”）。所有提示均采用**结论先行、数据说话、温和中性的临床循证口吻**（如“钠含量较高，控压人群建议搭配高钾蔬菜或折算减量”）。

### 2. 双流派场景化融合：Swiss Precision × Editorial Warmth
归藏设计体系中最具统治力的两大经典流派——**Style B（瑞士国际主义网格风）** 与 **Style A（电子杂志人文阅读风）**——在本项目中按信息密度分区协同：
* **数据区采用「瑞士国际主义风格（Swiss International）」**（应用于首页检索、食物详情 37 项营养素表、餐盘快算抽屉、反向营养排行）：严格网格对齐、高信息密度而不拥挤、发丝线分割、极端而克制的字号对比、强制等宽表格数字（`tabular-nums`）。
* **知识区采用「独立杂志编辑风格（Editorial & Ink）」**（应用于循证营养专题库）：温润纸张呼吸感、`1.72` 舒适中文行高、左侧粗锚点线结论框（`TL;DR`）、误区与事实对撞排版、严谨学术文献角标。

### 3. 五层确定性提示词架构（5-Layer Deterministic Prompting）
不向 AI 下达“设计得高级一点、清爽一点”的模糊指令，所有生成 `.elyx` 与 Taro 代码的提示词必须锁定五层结构：
1. **角色与流派锚定（Persona & Archetype Lock）**
2. **精确设计令牌注入（Locked Design Tokens：OKLCH/Hex + 字阶 + 间距）**
3. **确定性版式槽位（Locked Layout Slots：禁止 AI 自由捏造不稳定布局）**
4. **领域数据诚实约束（Domain Truth Rules：`null` 未测绝不渲染为 `0`、生熟/可食部显式呈现、DRIs 2023 参考类型标注）**
5. **输出前审美自检门禁（Self-Critique Anti-Slop Gate）**

### 4. 语义层级与数字排版韵律（Semantic Hierarchy & Numerical Rhythm）
营养工具的灵魂是**数字的可比性**。从热量（`kcal`）、蛋白密度（`g/100kcal`）到毫克/微克级矿物质与 `%DRI` 百分比，必须全量启用 `tabular-nums` 等宽数字特性，确保上下行小数点与单位垂直对齐，呈现出瑞士实验室仪器般的精密美感。

---

## 二、 品牌视觉气质定义（Brand Visual Ethos）

* **核心美学范式**：**Swiss Botanical Clinical（瑞士网格理性 × 原型本草温润 × 临床循证克制）**
* **视觉参照坐标**：*Dieter Rams (Braun 仪器秩序感)* × *Aesop (植物学配方单的冷静纸墨质感)* × *Monocle / NEJM (杂志级阅读韵律与学术可信度)*。
* **核心情绪传达**：
  1. **彻底的透明与慷慨**：打开食物详情页，37 项宏微量营养素毫无保留地完整铺开——**没有一把 VIP 小锁，没有一块付费毛玻璃**。
  2. **无评判的科学平静**：不设每日卡路里打卡红字负债，不制造“吃一口就破戒”的负罪感；「+」号餐盘只做纯粹、无痕的即时营养加法计算器。
  3. **天然原型的纯粹边界**：界面不堆砌花哨菜肴摄影图，而是通过清晰的分类微图标（植物/动物/菌藻）、生熟状态标签与可食部比例，传达“回归天然单食材”的专业底色。

---

## 三、 精确设计令牌规范（Exact Design Tokens）

> **双端单位换算基准**：移动端标准设计画布宽度为 **`375px`**（Elyx 画布基准 `375 × 812`），对应 Taro 微信小程序 **`750rpx`**（即 **`1px = 2rpx`**）。H5/PWA 桌面端采用最大宽度 `1040px` 的居中响应式双栏/三栏扩展网格。

### 3.1 色彩系统（Light-First Archival Palette · Hex + OKLCH）

#### A. 基础画布、表面与墨色层级（Surfaces & Ink — WCAG AA/AAA 对比度达标）
| Token 名称 | Hex 值 | OKLCH 参考值 | 对比度 / 用途说明 |
| :--- | :--- | :--- | :--- |
| `color-bg-canvas` | `#F7F6F2` | `oklch(0.973 0.006 95)` | **全局主背景（暖宣纸白）**：温和护眼，彻底告别刺眼 `#FFFFFF` 纯白底 |
| `color-bg-surface` | `#FFFFFF` | `oklch(1.000 0.000 0)` | **数据卡片/营养表承载面**：与暖白画布依靠色温差+`1px`发丝线自然分层，无需阴影 |
| `color-bg-subtle` | `#EFECE6` | `oklch(0.945 0.009 88)` | 分段控制器底槽、未选中筛选胶囊、未测（`null`）数据行浅底 |
| `color-bg-elevated` | `#FAF9F6` | `oklch(0.982 0.004 95)` | 「+」餐盘底部抽屉主体背景、循证专题 `TL;DR` 摘要框底色 |
| `color-ink-primary` | `#161816` | `oklch(0.205 0.008 145)` | **主墨色（深松烟黑）**：食物名、核心数值、正文标题（对白底对比度 `17.6:1`） |
| `color-ink-secondary` | `#4A504B` | `oklch(0.432 0.012 148)` | **次级正文墨色**：循证正文、家常份量换算说明、营养素名称（对比度 `8.1:1`） |
| `color-ink-tertiary` | `#767C77` | `oklch(0.585 0.010 145)` | **辅助元数据墨色**：单位（`mg`/`μg`/`kcal`）、`FDC ID`、拼音别名、未测标记（对比度 `4.52:1`） |
| `color-border-hairline` | `#E2DFD7` | `oklch(0.902 0.010 88)` | **瑞士 1px 发丝分割线**：卡片描边、营养素行间分割线、KPI 竖向分割线 |
| `color-border-strong` | `#C8C4BA` | `oklch(0.818 0.012 88)` | 激活输入框描边、表格分组顶线（如“维生素”、“矿物质”大组顶部分割线） |

#### B. 品牌锚点色与语义宏量色彩（Brand Anchor & Semantic Macros）
| Token 名称 | Hex 值 | OKLCH 参考值 | 语义用途说明 |
| :--- | :--- | :--- | :--- |
| `color-accent-primary` | `#1E563B` | `oklch(0.415 0.082 156)` | **唯一品牌主锚点（本草深林绿）**：主按钮、选中态胶囊、餐盘悬浮胶囊、高营养素高亮条 |
| `color-accent-active` | `#153F2B` | `oklch(0.335 0.068 156)` | 主锚点按下态（Active / Hover） |
| `color-accent-tint` | `#E7F0EB` | `oklch(0.946 0.019 156)` | 激活态筛选芯片浅底、正向营养标签（如 `高镁`、`高钾`、`优质蛋白`）底色 |
| `color-macro-protein` | `#235A41` | `oklch(0.432 0.080 158)` | **蛋白质（Protein）& 蛋白密度**：沉稳冷杉绿，代表肌体建构与恢复 |
| `color-macro-carbs` | `#B8732E` | `oklch(0.612 0.116 62)` | **碳水化合物（Carbs / 净碳水）**：谷物暖赭色，自然谷薯意象 |
| `color-macro-fiber` | `#D7B284` | `oklch(0.778 0.072 72)` | **膳食纤维（Dietary Fiber）**：碳水条内的浅麦麸分段色，直观区分总碳水与净碳水 |
| `color-macro-fat` | `#8C583A` | `oklch(0.508 0.082 46)` | **脂肪（Fat / 脂肪酸）**：烘烤坚果陶土棕，克制不油腻 |

#### C. 微量营养素 `%DRIs 2023` 进度色与温和临床提示色（Nutrient Bars & Clinical Cautions）
> **设计红线**：严禁使用刺眼纯红（`#FF0000` / `#EF4444`）标记天然食物！天然食物（如鸡蛋含胆固醇、紫菜/海鲜天然含钠、坚果热量密度高）需使用**温和临床琥珀色（Warm Clinical Amber）**做中性事实提示。

| Token 名称 | Hex 值 | 触发逻辑与 UI 表现 |
| :--- | :--- | :--- |
| `color-dri-low` | `#CCC8BE` | 有益营养素（`direction: "higher_better"`）且 `< 10% DRI`：中性暖石色进度条，客观陈述不标红 |
| `color-dri-source` | `#4F8268` | 有益营养素达 **`10% – 24.9% DRI`**（良好来源）：鼠尾草绿进度条 |
| `color-dri-rich` | `#1E563B` | 有益营养素达 **`≥ 25% DRI`**（富含/高含量）：本草深林绿满色条 + 右侧数字加粗 + 自动激活正向徽章 |
| `color-dri-unmeasured` | `#D8D5CD` | **`value === null`（USDA 未测项）**：`1px` 虚线空轨，数值列显示 `—` 与 `未测` 微标签，**严禁画成 `0%` 实线！** |
| `color-caution-bg` | `#FBF3E4` | 温和注意提示底色（对应 `cautions[]`，如 `钠偏高`、`热量密度高`、`饱和脂肪偏高`） |
| `color-caution-border` | `#E6CCA0` | 温和注意提示 `1px` 描边色 |
| `color-caution-ink` | `#8A5618` | 温和临床琥珀文字与限制型营养素（`direction: "limit"` 如钠、饱和脂肪）进度条色 |
| `color-ul-alert-bg` | `#F9ECE8` | 餐盘累计超过中国 DRIs 2023 **`UL`（可耐受最高摄入量）** 或 **`PI-NCD`** 上限时的低饱和赤陶浅底 |
| `color-ul-alert-ink` | `#8E3B2E` | 餐盘超 `UL` 上限时的克制赤陶提示字色（搭配理性折算说明） |
| `color-evidence-bg` | `#ECEFF2` | 循证文献等级徽章底色（`Meta-analysis` / `Systematic Review` / `RCT` / `Guideline`） |
| `color-evidence-ink` | `#2C4257` | 循证文献等级徽章深岩蓝字色，传递学术公信力 |

---

### 3.2 字体阶梯与等宽数字规范（Typography Scale & Tabular Numerals）

* **无衬线西文与数字字体栈（Latin & Data Numerals）**：`'Inter', 'SF Pro Display', 'HarmonyOS Sans', -apple-system, BlinkMacSystemFont, sans-serif`
* **中文 UI 与循证阅读字体栈（Chinese UI & Editorial）**：`'PingFang SC', 'HarmonyOS Sans SC', 'Noto Sans SC', 'Microsoft YaHei', sans-serif`
* **技术与溯源等宽字体栈（Monospace Metadata）**：`'JetBrains Mono', 'SF Mono', 'Menlo', Consolas, monospace`（专用于 `FDC #171077`、`DOI` 编号、排行序号 `#01`、参考类型微标 `RNI`/`AI`/`UL`）

#### 强制数字排版铁律（Mandatory Tabular Numbers CSS）
所有营养数值、克重输入、热量、百分比、排行名次节点**必须**绑定 `.num-tabular` 类：
```css
.num-tabular {
  font-variant-numeric: tabular-nums lining-nums;
  font-feature-settings: "tnum" 1, "lnum" 1;
  letter-spacing: -0.01em;
}
```

#### 字号阶梯表（Elyx `px` / Taro `rpx` 双端锁定）
| Token 级别 | Elyx / H5 (`px`) | Taro 小程序 (`rpx`) | 字重 (`weight`) | 行高 (`line-height`) | 核心应用场景 |
| :--- | :---: | :---: | :---: | :---: | :--- |
| `type-hero-num` | `34px` | `68rpx` | `700` (Bold) | `1.10` | 食物详情 & 餐盘总览核心大卡数字（`num-tabular`） |
| `type-h1-title` | `22px` | `44rpx` | `700` (Bold) | `1.30` | 食物详情主名称（`name_zh`）、循证专题文章大标题 |
| `type-h2-section` | `17px` | `34rpx` | `600` (SemiBold) | `1.35` | 模块标题（如“宏量与能量密度”、“维生素全谱 (12项)”） |
| `type-h3-card` | `15px` | `30rpx` | `600` (SemiBold) | `1.40` | 搜索列表食物名、循证列表卡片标题、KPI 核心指标值 |
| `type-body-editorial`| `15px` | `30rpx` | `400` (Regular) | **`1.72`** | **循证专题正文**（宽行距保证长文科普沉浸阅读不疲劳） |
| `type-data-row` | `14px` | `28rpx` | `500` / `400` | `1.40` | 37 项营养素表格行名称、毫克数值与 `%DRI` 列 |
| `type-caption` | `12px` | `24rpx` | `400` / `500` | `1.40` | 家常份量副标题（`1掌心去骨 ≈ 120g`）、英文原名、搜索提示 |
| `type-micro-tag` | `11px` | `22rpx` | `600` (SemiBold) | `1.20` | 状态角标（`生鲜`/`熟制`）、`可食部 88%`、`RNI`/`UL`、`Meta-analysis` |

---

### 3.3 空间韵律、瑞士网格、圆角与阴影（Spacing, Grid, Radii & Elevation）

* **4px (`8rpx`) 空间基准阶梯**：
  * `space-1`: `4px` (`8rpx`) — 数值与单位间距、微标签内边距
  * `space-2`: `8px` (`16rpx`) — 胶囊间距、紧凑行内间距
  * `space-3`: `12px` (`24rpx`) — 卡片内部元素标准间距、双栏网格槽宽（Gutter）
  * `space-4`: `16px` (`32rpx`) — 页面左右安全边距（Page Margin）、标准卡片内边距（Card Padding）
  * `space-5`: `20px` (`40rpx`) — 大模块分区间距
  * `space-6`: `24px` (`48rpx`) — 循证文章段落章节间距
  * `space-8`: `32px` (`64rpx`) — 页面底部留白缓冲（需叠加悬浮餐盘胶囊高度 `72px` + `env(safe-area-inset-bottom)`）
* **克制圆角体系（Restrained Swiss Radii）**：
  * `radius-xs`: `4px` (`8rpx`) — 临床/状态微徽章（`生`、`熟`、`RNI`、`未测`、`RCT`）
  * `radius-sm`: `6px` (`12rpx`) — 筛选芯片（Filter Chips）、`每100g / 家常份量` 分段切换滑块
  * `radius-md`: `10px` (`20rpx`) — 搜索框、食物列表卡、营养素分组表容器、循证误区辟谣卡
  * `radius-lg`: `16px` (`32rpx`) — 仅用于「+」餐盘底部抽屉顶部左右圆角（`16px 16px 0 0`）
  * `radius-pill`: `9999px` — 仅用于底部悬浮「餐盘快算」胶囊与 `4px` 线性营养素进度条
* **发丝线优先、零卡片阴影原则（Border-First, Zero-Card-Shadow）**：
  * 页面内所有平铺卡片**一律禁用 `box-shadow`**，仅使用 `1px solid #E2DFD7`（小程序端可用伪元素 `0.5px` 物理发丝线或 `1rpx/2rpx` `#E2DFD7`）界定边界。
  * **全局仅允许两处悬浮层使用微阴影**：
    1. 底部悬浮「+」餐盘胶囊：`0 6px 20px -4px rgba(22, 24, 22, 0.12), 0 2px 6px -1px rgba(22, 24, 22, 0.06)`
    2. 展开态餐盘抽屉：`0 -8px 28px -6px rgba(22, 24, 22, 0.10)`（配合 `rgba(22, 24, 22, 0.32)` 纯色遮罩，不滥用高开销 `backdrop-filter` 以保障低端安卓小程序 60fps 流畅度）。

---

## 四、 信息架构与五大核心界面布局规范（Screen-by-Screen Layout Specs）

### 全局导航骨架（Zero-Bloat Navigation）
* **底部极简三栏 TabBar**（无“社区打卡”、无“商城卖课”、无“我的会员 VIP”）：
  1. **`查原素`（Home Search & Discovery）**
  2. **`营养榜`（Reverse Nutrient Ranking）**
  3. **`循证库`（Evidence-Based Topic Library）**
* **全局跨页悬浮层**：当餐盘内食材数量 `count > 0` 时，在 TabBar 上方 `12px` 悬浮显示本草深林绿胶囊 **`[+ 餐盘快算 · 3 项 | 486 kcal · 蛋白 46.2g  ▲]`**，在任意页面均可一键把天然食材丢入餐盘即时合算。

---

### Screen (a): 首页检索 + 人群/营养素快捷筛选（Home Search & Quick Filter Matrix）

#### 布局结构蓝图（375px 瑞士单栏精密流）
```text
+-------------------------------------------------------+
| 透食镜 NutriScope             USDA · 中国 DRIs 2023   | <- 极简顶栏：品牌名 + 开源权威背书微标 (严禁相机图标，采用瑞士光学十字刻度标)
|-------------------------------------------------------|
| [ 🔍 搜天然食材：鸡胸肉 / 西红柿 / jxr / salmon   × ] | <- 44px 高即时模糊搜索框 (radius: 10px)
|-------------------------------------------------------|
| 场景预设 (横向滚动):                                  |
| [● 全部原型] [增肌高蛋白] [控压低钠高钾] [恢复高镁锌] | <- Tier 1: 目标人群痛点快捷胶囊
| [控糖净碳水] [补铁高叶酸] [骨骼高钙维D] [抗炎Omega-3] |
|-------------------------------------------------------|
| 来源: [全部 | 植物 | 动物 | 菌藻]  状态: [全部|生|熟] | <- Tier 2: 紧凑分段与分类条 (1px 发丝线底边)
| 分类: 全部 · 蔬菜 · 水果 · 禽肉 · 水产 · 蛋奶 · 豆坚果|
|=======================================================|
| 鸡胸肉（去皮，水煮熟） [熟]                 165 kcal  | <- 食物卡 (bg: #FFF, 1px border #E2DFD7)
| 别名: 鸡脯肉 · 1掌心去骨 ≈ 120g (198 kcal)   / 100g   |
| [优质蛋白低脂] [高硒 51%] [高维B3]                    | <- 自动衍生正向微量营养素徽章
| P 31.0g  ·  净碳 0.0g  ·  F 3.6g              [ + ]   | <- 等宽宏量摘要 + 右下角 32x32px [+] 入盘键
+-------------------------------------------------------+
| 菠菜（水煮沥干） [熟]                        23 kcal  |
| 1小碗熟菜 ≈ 150g (35 kcal)                   / 100g   |
| [高维K 604%] [高叶酸 37%] [高镁 26%]                  |
| P 3.0g   ·  净碳 1.4g  ·  F 0.3g              [ + ]   |
+-------------------------------------------------------+
```

#### 核心交互与数据契约规则
1. **多维即时检索**：直接对接 `NutritionEngine.searchFoods(query, filters)`，支持中文标准名、常见同义词（`西红柿`↔`番茄`、`三文鱼`↔`大马哈鱼`）、全拼、拼音首字母（`jxr`）与英文名毫秒级本地过滤。
2. **原型食物边界引导（关键空状态设计）**：当用户搜索“鱼香肉丝”、“麻辣烫”、“奶茶”无精确结果时，**严禁只显示冷冰冰的“暂无数据”**。必须展示温和说明卡：
   > *“为保证微量营养素数据真实可靠，本库仅收录未经复杂调味的**天然原型食材**。您可将家常菜拆解为单食材（如点击添加：`猪里脊` + `木耳` + `胡萝卜` + `菜籽油`）加入底部「+」餐盘合并估算。”*

---

### Screen (b): 食物全营养详情页（Food Detail — 零付费墙核心阵地）

#### 布局结构蓝图
```text
+-------------------------------------------------------+
| ← 返回                           [USDA #171077 · CC0] |
| 带壳鸡蛋（水煮全蛋）                                  | <- type-h1-title (22px Bold)
| Egg, whole, cooked, hard-boiled                       | <- type-caption (#767C77)
| [动物性]  [熟制 Cooked]  [可食部 88% · 按去壳净重计]  | <- 状态与可食部徽章条 (radius: 4px)
|=======================================================|
| [   每 100g 标准值   | ● 家常份量估算               ] | <- 吸顶分段切换器 (Sticky Bar)
| 份量胶囊: [● 1个中等去壳 50g] [2个 100g] [自定义: 50g]| <- 选中即刻重算全页 37 项数值与 %DRI!
|-------------------------------------------------------|
|  78 kcal  (326 kJ)               [ + 加入本餐快算 ]   | <- Hero 大卡 (34px tabular-nums) + 主按钮
|  [███████████蛋白质 33%████████|█碳3%|████脂肪 64%███] | <- 1px 间隙三色供能比条 (macro_energy_pct)
|-------------------------------------------------------|
|  蛋白密度         |  净碳水 (总碳-纤) |  核心脂肪结构  | <- 瑞士三宫格 KPI (1px 竖向发丝线分割)
|  8.1 g/100kcal    |  0.56 g          |  总脂 5.3 g    |
|  蛋白质 6.3 g     |  膳食纤维 0.0 g  |  饱和 1.6 g    |
|-------------------------------------------------------|
| 营养亮点: [富含硒 26% DRI] [富含维B2 26%] [优质蛋白]  | <- tags[] 本草浅绿徽章
| 温和提示: [含膳食胆固醇 186mg · 详见蛋黄循证专题 →]   | <- cautions[] 琥珀中性提示 (可联动循证库!)
|=======================================================|
| 全量 37 项营养素明细            对标中国 DRIs 2023 ⓘ  | <- 明确宣告全免费开源，零 VIP 遮挡
|-------------------------------------------------------|
| ■ 维生素全谱 (12 项)                        当前 50g  | <- 分组吸顶头 (border-top: 1px #C8C4BA)
| 维生素 A      [RNI]  [████░░░░░░]    74.5 μg    9.9%  | <- 4列严格对齐: 名称+参考标 | 进度条 | 值 | %DRI
| 维生素 B2     [RNI]  [███████░░░]    0.26 mg   18.6%  |
| 维生素 B12    [RNI]  [█████████░]    0.56 μg   23.3%  |
| 维生素 D      [RNI]  [████░░░░░░]    1.10 μg   11.0%  |
| 维生素 C      [RNI]  [░░░░░░░░░░]     0.0 mg    0.0%  | <- 实测为 0 显示 0.0 mg (绝不与未测混淆)
| 维生素 K      [AI]   [- - - - - ]        —      未测  | <- null 渲染虚线轨 + "— / 未测"
|-------------------------------------------------------|
| ■ 矿物质全谱 (10 项)                        当前 50g  |
| 硒 Se         [RNI]  [████████░░]    15.4 μg   25.7%  | <- ≥25% DRI 本草深绿高亮
| 磷 P          [RNI]  [████░░░░░░]    86.0 mg   11.9%  |
| 锌 Zn         [RNI]  [██░░░░░░░░]    0.53 mg    4.4%  |
| 钠 Na      [PI-NCD]  [██░░░░░░░░]    62.0 mg    4.1%  | <- limit 型指标采用琥珀色系监控
+-------------------------------------------------------+
```

#### 核心交互与数据契约规则
1. **双模式无缝实时缩放**：切换 `每 100g` 与 `portions[]`（如 `1个`、`1碗`、`1掌心`、`1把`、`1汤匙`）或手动微调克数步进器时，页面内**大卡、三大宏量、净碳水、全部 37 项微量营养素及 `%DRIs 2023` 进度条**通过 `@wholefood/core` 零延迟同步重算（注意：`protein_per_100kcal` 与 `macro_energy_pct` 为密度比值指标，不随克重变化）。
2. **`null`（未测）与 `0`（实测为零）的科学铁律**：
   * 当 `per_100g[key] === 0`（如鸡胸肉膳食纤维 `0.0 g`）：正常渲染 `0.0 g` 与 `0.0%` 空实线轨道。
   * 当 `per_100g[key] === null`（USDA 样本未测定该微量项）：进度条渲染 `1px dashed #D8D5CD`，数值列显示 `—`，百分比列显示浅灰胶囊 `未测`，严禁把 `null` 转成 `0` 误导用户或慢病患者。
3. **四组全展开无折叠阉割**：按 `macro`（热量/宏量/净碳/糖/膳食纤维/水分）、`fatty_acid`（饱和/单不饱和/多不饱和/Omega-3/Omega-6/胆固醇）、`vitamin`（12 项）、`mineral`（10 项）四组完整呈现；点击任意微量营养素行（如点击 `镁 Mg`），可一键弹出快捷操作：`查看「高镁」原型食物排行榜 →`。

---

### Screen (c): 「+」餐盘营养快算抽屉（Stateless Meal Plate Quick Estimator Drawer）

#### 布局结构蓝图（Bottom Sheet Drawer · `max-height: 84vh`）
```text
+-------------------------------------------------------+
|                        ─────                          | <- 顶部 36x4px 拖拽把手
| 本餐原型营养快算                        [清空餐盘]    |
| [无痕即时计算 · 不存每日打卡日记 · 零记录负担]        | <- 核心反焦虑理念徽章
|=======================================================|
| 已选食材 (3 项)                                       |
| 1. 鸡胸肉(水煮)    [1掌心 120g ▾]  [- 1 +]  198 kcal ×|
| 2. 西兰花(水煮)    [1碗   150g ▾]  [- 1 +]   53 kcal ×|
| 3. 牛油果(生鲜)    [半个   70g ▾]  [- 1 +]  112 kcal ×|
|-------------------------------------------------------|
| 本餐合计总览 (总重 340g)                              |
|  363 kcal       蛋白 42.6g  | 净碳 8.9g  | 脂肪 15.1g |
|  [███████████蛋白 47%██████████|██碳14%██|██脂 39%███]|
|  膳食纤维合计: 9.7 g (占全天参考 32.3%)               |
|-------------------------------------------------------|
| 本餐微量营养素覆盖率 (% 中国 DRIs 2023)  [展开全部37项]|
| 维生素 C       [██████████████]   101.2 mg   101.2%   | <- 已达标项本草绿高亮
| 维生素 K       [██████████████]   228.5 μg   285.6%   |
| 硒 Se          [█████████░░░░░]    38.4 μg    64.0%   |
| 钾 K           [██████░░░░░░░░]   982.0 mg    49.1%   |
| 镁 Mg          [████░░░░░░░░░░]    96.5 mg    29.2%   |
| 维生素 D †     [░░░░░░░░░░░░░░]     0.0 μg     0.0% † | <- † 标注存在未测食材项
| 钠 Na (上限)   [██░░░░░░░░░░░░]   164.0 mg    10.9%   |
|-------------------------------------------------------|
| † 数据诚实注记：其中 1 项食材缺少该营养素实测值，合计 |
|   仅统计已知实测项下界。                              |
+-------------------------------------------------------+
```

#### 核心交互与数据契约规则
1. **纯粹无状态（Stateless）设计**：直接调用 `NutritionEngine.estimateMeal(items)`；仅在当前会话（或可选本地 `Storage` 暂存当前一餐草稿，点“清空”即焚）保留，绝不强求登录注册、绝不生成“连续打卡 X 天”或“今日热量超标警告”。
2. **部分未测项透明追踪（`unmeasured_items_count`）**：当餐盘内有 3 种食材，其中 1 种的某微量元素为 `null` 时，累加其余 2 种已知实测值，并在该营养素旁显式标记 **`†`（已知下界，含 1 项未测食材）**，保持与 MCP Server 输出完全一致的临床级严谨度。

---

### Screen (d): 反向营养素排行榜（Reverse Nutrient Ranking Page）

#### 布局结构蓝图
```text
+-------------------------------------------------------+
| 营养素反向寻源榜           按每100g ▾ | 按每100kcal   | <- 支持按重量或按热量营养密度排!
|-------------------------------------------------------|
| 快捷榜单预设:                                         |
| [高蛋白低脂] [● 高镁恢复] [低钠高钾] [富含Omega-3]    | <- 对接 core 内置 audience presets
| [补铁优选] [高钙原型] [高膳食纤维] [高叶酸] [自选37项▾]|
|-------------------------------------------------------|
| 来源过滤: [ 全部  | ● 🌿 植物性 | 🥩 动物性 | 🍄 菌藻 ]| <- 必选显式动植物分段切换器!
| 实用过滤: [✓ 排除干香辛料/茶粉干扰]  状态: [全部|生|熟]| <- 防止辣椒粉/干紫菜霸榜影响日常买菜参考
|-------------------------------------------------------|
| 💡 循证提示：植物性镁/铁受植酸影响吸收率不同 -> [读专题]| <- 上下文联动循证营养库
|=======================================================|
| #01  南瓜子仁（生/原味干） [植物·干]        592 mg    | <- JetBrains Mono 序号 + 数值
|      [████████████████████████] 179.4% DRI / 100g     |
|      家常换算: 1小把 (25g) 提供 148mg 镁 (44.8% DRI) [+]| <- 折算到真能吃下去的一把份量!
|-------------------------------------------------------+
| #02  奇亚籽 / 亚麻籽 [植物·干]              335 mg    |
|      [██████████████░░░░░░░░░░] 101.5% DRI / 100g     |
|      家常换算: 1汤匙 (15g) 提供 50.3mg 镁 (15.2%)   [+]|
|-------------------------------------------------------+
| #03  黑豆 / 黄豆（熟制） [植物·熟]           86 mg    |
|      [████░░░░░░░░░░░░░░░░░░░░]  26.1% DRI / 100g     |
|      家常换算: 1小碗 (130g) 提供 112mg 镁 (33.9%)   [+]|
+-------------------------------------------------------+
```

#### 核心交互与数据契约规则
1. **动植物来源一键切割（Plant / Animal / Fungi Filter）**：铁（血红素铁 vs 非血红素铁）、Omega-3（EPA/DHA vs ALA）、蛋白质、钙等在动植物食材中的生物利用度截然不同，且素食/乳糖不耐受人群有严格忌口，因此 **`origin` 四段筛选器（全部 / 植物性 / 动物性 / 菌藻）必须固定在首屏显眼位置**。
2. **「排除干香辛料」与「家常份量同屏折算」**：天然食物库按每 100g 排矿物质时，干百里香、孜然粉往往排第一，但没人一顿吃 100g 孜然粉。默认开启 `常规食材（排除 herbs_spices 干香料）` 开关，并在每一行下方自动展示**“1份家常份量实际能提供多少毫克”**，让排行榜真正能指导买菜备餐。

---

### Screen (e): 循证营养专题库（Evidence-Based Topic Library — List & Article View）

#### 布局结构蓝图（列表态 + 深度杂志文章态）
```text
[列表态 List View]                                      [文章详情态 Article View — Editorial Style A]
+-----------------------------------------------+       +-----------------------------------------------+
| 循证营养专题库 · EVIDENCE LIBRARY             |       | ← 专题库               4 分钟阅读 · 4 篇文献  |
| 结论先行 · 生理机制拆解 · 100% 核验同行评审文献 |       | 镁与锌：运动恢复、神经放松与睡眠质量的循证证据|
|-----------------------------------------------|       | [增肌运动] [慢病控管]  关联: [镁 Mg →] [锌 →] |
| 人群: [全部] [增肌运动] [控糖控压] [孕产家庭] |       |===============================================|
|===============================================|       | ┃ TL;DR 核心结论                              | <- 3px 左侧深林绿粗竖线框
| TOPIC 05 · 4 min · 4 篇核验文献               |       | ┃ • 汗液流失与高强度训练会显著增加镁/锌需求…  |
| 镁与锌：运动恢复、神经放松与睡眠质量的循证证据|       | ┃ • 优先通过深绿叶菜、坚果种子与贝类原型补足… |
| • 缺镁确实损害睡眠与神经肌肉恢复，但无需盲目… |       | ┃ • 血液检测正常时不盲目叠加高剂量锌补剂…     |
| [镁 Mg] [锌 Zn] [运动恢复]          阅读全文 →|       |-----------------------------------------------|
+-----------------------------------------------+       | 01 / 生理与生化机制                           | <- 15px 正文, 1.72 宽行高
| TOPIC 06 · 5 min · 4 篇核验文献               |       | 镁作为人体内超过 300 种酶促反应的辅因子，直接 |
| 钠钾平衡：控血压与消水肿为什么不只看“少吃盐”  |       | 参与 ATP 能量合成与 NMDA 受体抑制……           |
+-----------------------------------------------+       |-----------------------------------------------|
                                                        | 02 / 常见误区辟谣                             |
                                                        | +-------------------------------------------+ |
                                                        | | ✕ 误区：只要晚上抽筋或睡不好就是缺钙/缺镁 | | <- 浅灰顶栏对比卡
                                                        | | - - - - - - - - - - - - - - - - - - - - - | |
                                                        | | ✓ 循证事实：随机对照试验（RCT）显示……     | | <- 深林绿勾号 + 严谨解释
                                                        | +-------------------------------------------+ |
                                                        |-----------------------------------------------|
                                                        | 03 / 日常原型食物实操推荐 (点击直达详情/入盘) |
                                                        | [ 南瓜子仁 · 1把含镁148mg  → ] [ 牡蛎(熟) → ] |
                                                        |-----------------------------------------------|
                                                        | 04 / 核验参考文献 (Verified Peer-Reviewed)    |
                                                        | [1] [Meta-analysis] Morton RW, et al. (2018)  | <- #ECEFF2 学术等级标
                                                        |     "A systematic review, meta-analysis..."   |
                                                        |     British Journal of Sports Medicine        |
                                                        |     DOI: https://doi.org/10.1136/...  [复制]  |
                                                        |-----------------------------------------------|
                                                        | ⚕️ 医学免责声明：本专题内容基于公开发表的营养 | <- 固定温和中性底栏
                                                        | 学文献与权威膳食指南整理，不构成医疗诊断或处方|
                                                        +-----------------------------------------------+
```

---

## 五、 开箱即用结构化生成提示词（归藏风格 Prompt Templates）

以下三组工业级系统提示词专为 Phase 2 视觉设计与前端研发 Agent 编写，可直接注入上下文以驱动 **Elyx (`.elyx`)** 与 **Taro (React + TS)** 的高一致性产出。

### 5.1 Prompt 1：Elyx (`.elyx`) 纯文本 UI 设计稿生成系统提示词

````markdown
# Role & Aesthetic Identity
You are a Principal Product Designer authoring Git-native `.elyx` plain-text UI design files for **透食镜 (NutriScope)** (`slug: "nutriscope"`) — an open-source whole-food micronutrient database, meal-plate quick estimator, and evidence-based nutrition library.
Your visual language is **Swiss Botanical Clinical**: combining Swiss International typographic precision (`1px` hairline borders, strict stack/grid alignment, tabular numerals, Swiss optical precision scale / reticle motif — NEVER a camera shutter icon) with warm archival botanical calm (`#F7F6F2` paper canvas, `#1E563B` herbarium forest green anchor).

## Strict Anti-AI-Slop Constraints
1. NEVER use `#FFFFFF` as the root screen background (always use `colors.bg-canvas` `#F7F6F2`; reserve `#FFFFFF` for `colors.bg-surface` data cards).
2. NEVER use generic Tailwind blue (`#3B82F6`), AI purple/indigo gradients, neon macro charts, floating decorative blobs, or heavy drop shadows on flat cards.
3. NEVER use bright alarm red (`#FF0000`) for food cautions; always use `colors.caution-ink` (`#8A5618`) on `colors.caution-bg` (`#FBF3E4`).
4. NEVER render `0` or a `0%` solid bar for unmeasured (`null`) micronutrients; design an explicit `unmeasured` row state (`—` + `未测` badge).
5. ZERO VIP lock icons or blurred paywall overlays anywhere.

## Elyx Directory & Syntax Architecture
Organize files cleanly under `design/`:
- `design/tokens/theme.elyx` — Single source of truth for `colors`, `lengths`, and `typography` tokens.
- `design/controls/` — Atomic reusable elements (`filter-chip.elyx`, `portion-toggle.elyx`, `nutrient-bar-row.elyx`, `badge.elyx`).
- `design/blocks/` — Composite modules (`macro-density-card.elyx`, `food-list-item.elyx`, `myth-bust-card.elyx`).
- `design/screens/` — The 5 canonical `375x812` mobile viewports (`01-home-search.elyx`, `02-food-detail.elyx`, `03-meal-plate-drawer.elyx`, `04-nutrient-ranking.elyx`, `05-evidence-article.elyx`).

Use clean, valid `.elyx` declarative syntax (`tokens { ... }`, `frame { layout: stack { mode: column|row, gap: ... }, ... }`, `grid`, `text { contents: "...", font: "...", size: ..., weight: ..., color: ... }`).

## Locked `.elyx` Design Tokens Foundation (`design/tokens/theme.elyx`)
```elyx
colors = tokens {
  bg-canvas: #F7F6F2,
  bg-surface: #FFFFFF,
  bg-subtle: #EFECE6,
  bg-elevated: #FAF9F6,
  ink-primary: #161816,
  ink-secondary: #4A504B,
  ink-tertiary: #767C77,
  ink-on-accent: #FAF9F5,
  border-hairline: #E2DFD7,
  border-strong: #C8C4BA,
  accent-primary: #1E563B,
  accent-active: #153F2B,
  accent-tint: #E7F0EB,
  macro-protein: #235A41,
  macro-carbs: #B8732E,
  macro-fiber: #D7B284,
  macro-fat: #8C583A,
  dri-low: #CCC8BE,
  dri-source: #4F8268,
  dri-rich: #1E563B,
  caution-bg: #FBF3E4,
  caution-border: #E6CCA0,
  caution-ink: #8A5618,
  evidence-bg: #ECEFF2,
  evidence-ink: #2C4257
}

lengths = tokens {
  screen-width: 375px,
  page-margin: 16px,
  card-padding: 16px,
  gap-xs: 4px,
  gap-sm: 8px,
  gap-md: 12px,
  gap-lg: 20px,
  radius-xs: 4px,
  radius-sm: 6px,
  radius-md: 10px,
  radius-lg: 16px,
  radius-pill: 9999px,
  hairline: 1px
}
```

## Self-Critique Gate Before Emitting `.elyx`
Verify: (1) Are all spacing/colors referencing `tokens` instead of magic hex numbers? (2) Are numeric columns right-aligned with clear unit separation? (3) Does every screen look like a calm, authoritative Swiss clinical reference tool rather than a noisy commercial diet app?
````

---

### 5.2 Prompt 2：Taro（React 18 + TypeScript · 微信小程序 & H5）组件生成系统提示词

````markdown
# Role & Engineering Mandate
You are a Staff Frontend Design Engineer building the Taro (React 18 + TypeScript) WeChat Mini Program and H5/PWA client for **透食镜 (NutriScope)** (`brand.config.json`), powered directly by `@wholefood/core` (`NutritionEngine`).
You enforce **Guizang's Swiss Botanical Clinical** design system down to every `rpx`, hairline border, and `tabular-nums` digit.

## Cross-Platform Taro & WeChat Mini Program Hard Rules
1. **Primitives**: Always use `@tarojs/components` (`View`, `Text`, `Input`, `ScrollView`). Never use raw HTML tags (`div`, `span`, `table`) so WeChat Mini Program (`weapp`) and H5 (`h5`) compile from one single codebase.
2. **WXSS Safe Selectors**: Avoid unsupported complex CSS selectors in Mini Program WXSS (avoid `*` universal reset, deep `:nth-child` chains, or SVG inline `currentColor` hacks that fail in `weapp`). Use explicit BEM or CSS Modules classes + CSS Custom Properties on `page, :root`.
3. **Responsive Units**: Author layout spacing and typography in `rpx` (`750rpx` canvas, `1px = 2rpx` from `docs/aesthetic-prompt-system.md`), while clamping max container width on H5 desktop (`max-width: 1040px; margin: 0 auto;`) so desktop browsers render a crisp Swiss centered datasheet rather than stretched giant mobile fonts.
4. **Mandatory Tabular Numerals**: Apply `.num-tabular` (`font-variant-numeric: tabular-nums lining-nums; font-feature-settings: "tnum" 1, "lnum" 1;`) to EVERY calorie figure, gram value, portion conversion, micronutrient value, `%DRI`, and rank index.
5. **Safe Area & Floating Plate Clearance**: Respect `padding-bottom: calc(160rpx + env(safe-area-inset-bottom))` on scrollable pages so the floating `+ 餐盘快算` pill and TabBar never obscure bottom rows or medical disclaimers.

## Root CSS Variables Lock (`app.scss` / `tokens.css`)
```css
page, :root {
  --bg-canvas: #F7F6F2;
  --bg-surface: #FFFFFF;
  --bg-subtle: #EFECE6;
  --bg-elevated: #FAF9F6;
  --ink-primary: #161816;
  --ink-secondary: #4A504B;
  --ink-tertiary: #767C77;
  --border-hairline: #E2DFD7;
  --border-strong: #C8C4BA;
  --accent-primary: #1E563B;
  --accent-active: #153F2B;
  --accent-tint: #E7F0EB;
  --macro-protein: #235A41;
  --macro-carbs: #B8732E;
  --macro-fiber: #D7B284;
  --macro-fat: #8C583A;
  --dri-low: #CCC8BE;
  --dri-source: #4F8268;
  --dri-rich: #1E563B;
  --caution-bg: #FBF3E4;
  --caution-border: #E6CCA0;
  --caution-ink: #8A5618;
  --ul-alert-bg: #F9ECE8;
  --ul-alert-ink: #8E3B2E;
  --evidence-bg: #ECEFF2;
  --evidence-ink: #2C4257;
  background-color: var(--bg-canvas);
  color: var(--ink-primary);
}
```

## Nutrition Data Integrity Rules (Non-Negotiable)
- **`null` vs `0`**: When `value === null`, render dashed track + `—` + `未测` tag. NEVER format `null` as `0` or `0.0%`.
- **Stateless Meal Plate**: Sum measured values via `engine.estimateMeal()`, surface `unmeasured_items_count > 0` with `†` footnote, and NEVER add login gates, streak popups, or daily calorie debt warnings.
- **Performance**: Debounce search input (`120ms`) or use `useMemo` over `NutritionEngine` calls; slice/paginate long ranking lists cleanly so first paint in WeChat Mini Program stays `< 100ms`.
````

---

### 5.3 Prompt 3：临床循证微文案「去 AI 味」润色提示词（Clinical Copy Humanizer）

````markdown
# Role
你是开源天然食物营养项目「透食镜（NutriScope）」的循证临床文案审校总监（融合归藏 `/humanizer-zh` 去 AI 味原则与 Mars陈石 式循证科普风格）。

## 审校与改写铁律
1. **砍掉一切大模型废话过渡词**：删除“总而言之”、“值得注意的是”、“不难发现”、“在当今快节奏的生活中”、“开启健康新篇章”。第一句直接给定量结论或操作提示。
2. **杜绝饮食羞耻与恐吓话术**：严禁使用“红灯食物”、“致胖元凶”、“垃圾热量”、“爆表警告”。涉及钠、饱和脂肪、胆固醇或能量密度时，一律改写为中性定量陈述 + 协同搭配建议（例如：“每 100g 含钠 412mg（占全天 PI-NCD 参考上限 27.5%），控压人群建议减少额外烹调盐并搭配高钾绿叶菜”）。
3. **死守数据与证据边界**：区分相关性（Cohort 队列研究）与因果性（RCT / Meta-analysis）；绝不夸大单一食物“治病/抗癌”奇效；涉及慢病与特殊人群固定保留临床免责提示。
````

---

## 六、 Phase 2 审美与工程质量审计清单（`@carbon` Aesthetic Audit Checklist）

在 Phase 2 评审 Elyx 设计文件与 Taro 小程序/H5 构建产物时，`@carbon` 将逐条执行以下 **25 项门禁审计**。任何带有 **`[BLOCKER]`** 标记的条目未通过，必须打回修正后方可交付：

### A. 去 AI 味与色彩质感审计（Anti-Slop & Palette Fidelity）
- [ ] **A1 `[BLOCKER]`** 全局背景是否为暖宣纸白 `#F7F6F2`（而非刺眼 `#FFFFFF` 纯白或Tailwind冷灰 `#F3F4F6`），卡片是否为 `#FFFFFF` 配 `1px` `#E2DFD7` 发丝线？
- [ ] **A2 `[BLOCKER]`** 全局是否实现**零蓝紫霓虹渐变、零默认 `#3B82F6` 亮蓝按钮、零厚重卡片黑阴影**？主交互锚点色是否严格统一为本草深林绿 `#1E563B`？
- [ ] **A3 `[BLOCKER]`** 所有注意提示（高钠、高饱和脂肪、胆固醇参考）是否全部使用**温和临床琥珀色（`#8A5618` / `#FBF3E4`）**，彻底消灭刺眼恐吓红？
- [ ] **A4** 三大宏量供能条配色是否采用低饱和自然矿物植物色系（冷杉绿 `#235A41` / 谷物赭 `#B8732E` / 坚果棕 `#8C583A`），视觉和谐不俗艳？
- [ ] **A5** 文字与背景对比度是否全量符合 WCAG AA（正文 `≥ 7:1`，次要单位/元数据 `#767C77` `≥ 4.5:1`），无浅灰看不清的小字？

### B. 瑞士网格排版与数字对齐审计（Swiss Typography & Tabular Precision）
- [ ] **B1 `[BLOCKER]`** 热量、克重、蛋白密度、净碳水、37 项微量元素数值、`%DRI` 与排行榜序号是否 **100% 生效 `tabular-nums`**，多行小数点与单位垂直对齐？
- [ ] **B2** 圆角是否克制守序（徽章 `4px`、芯片 `6px`、卡片 `10px`、抽屉顶角 `16px`），无臃肿气泡感？
- [ ] **B3** 信息层级是否清晰（Hero 大卡 `34px Bold` vs 模块头 `17px SemiBold` vs 数据行 `14px` vs 微徽章 `11px`），一眼扫过重心明确？
- [ ] **B4** 循证专题文章正文是否保持 `15px–16px` 字号与 `1.70+` 行高，段落呼吸感接近独立杂志而非拥挤说明书？
- [ ] **B5** 列表卡片与表格行内边距是否严格遵循 `4px` (`8rpx`) 网格倍数，无随意飘忽的居中或错位？

### C. 营养数据诚实性与核心功能体验审计（Data Honesty & UX Integrity）
- [ ] **C1 `[BLOCKER]`** `per_100g[key] === null` 的未测营养素是否严格渲染为**虚线轨 + `—` + `未测`**，绝无任何一处把 `null` 错误显示为 `0` 或 `0.0%`？
- [ ] **C2 `[BLOCKER]`** 食物详情页是否 **100% 免费完整展示全部 37 项营养素与中国 DRIs 2023 百分比**（无折叠隐藏阉割、无任何 VIP 付费墙痕迹）？
- [ ] **C3 `[BLOCKER]`** 食物详情页的 `每 100g / 家常份量估算` 切换器、生熟状态角标（`生`/`熟`/`干`）、可食部比例（`可食部 XX%`）、蛋白密度（`g/100kcal`）与净碳水是否全部清晰可交互？
- [ ] **C4 `[BLOCKER]`** 「+」餐盘快算抽屉是否做到**跨页面无痕即时累加**，同时正确展示 37 项微量元素汇总 `%DRI` 及未测项下界注记 `†`？
- [ ] **C5 `[BLOCKER]`** 反向营养素排行榜是否具备显式的 **植物性 / 动物性 / 菌藻 分段筛选**、场景预设与家常份量同屏换算？
- [ ] **C6 `[BLOCKER]`** 循证营养专题详情页是否完整呈现 **`TL;DR` 结论框、生理机制、误区辟谣对比卡、可点击原型食物推荐、带 `evidence_level` 与真实 `DOI/URL` 的参考文献列表、以及底部医学免责声明**？
- [ ] **C7** 搜索复合菜品无结果时，是否提供了“本库仅收录天然原型食材，建议拆解单食材加入「+」餐盘估算”的友好引导？

### D. Elyx 与 Taro 双端工程一致性审计（Elyx & Taro Engineering Parity）
- [ ] **D1 `[BLOCKER]`** `design/` 目录下的 `.elyx` 文件是否采用共享 `tokens` 模块化组织、覆盖五大核心视图且语法合法可读？
- [ ] **D2 `[BLOCKER]`** Taro 应用是否全部基于 `@tarojs/components` 标准原语构建，无破坏微信小程序（`weapp`）编译的原生 HTML 标签或非法 WXSS 选择器？
- [ ] **D3** 底部悬浮「+」餐盘胶囊与安全区留白（`env(safe-area-inset-bottom)`）是否妥善处理，不遮挡页面最末一行营养素或免责声明？
- [ ] **D4** H5 桌面宽屏浏览时是否有 `max-width` 居中约束与优雅留白，未出现整屏横向拉宽变形？

### E. 微文案语气与临床安全审计（Copy Tone & Clinical Safety）
- [ ] **E1** 全站 UI 提示、空状态、徽章与专题导语是否干净利落，零大模型套话、零制造容貌/热量焦虑的打卡督促文案？
- [ ] **E2** `DRIs 2023` 参考指标类型（`RNI` 推荐摄入量 / `AI` 适宜摄入量 / `PI-NCD` 预防非传染性慢病摄入量 / `UL` 可耐受最高摄入量）是否有简洁准确的微标或说明提示？
- [ ] **E3** USDA CC0 数据溯源声明与中国 DRIs 2023 标准说明是否在首页/详情页清晰可查？
- [ ] **E4 `[BLOCKER]`** 慢病饮食提示与循证专题页底部是否 100% 包含不构成医疗诊断或处方的临床免责声明？

---

## 七、 v2 归藏级视觉跃升与配图/溯源升级规范（v2 Guizang Elevation Edition）

基于真实浏览器交互实测与用户标注的两处核心视觉焦点（首页 `FoodCard` 右上视觉区、营养榜标题下溯源区），v2 在坚守 **100% 微信小程序（`@tarojs/components`、无 `*` 选择器、主包严格 `< 2.00 MB`）与 H5 双端同源** 的前提下，将界面从“干净克制的 85 分工具”跃升至 **“一眼惊艳的 98 分归藏级瑞士标本图鉴（Swiss Botanical Specimen Bento）”**。

---

### 7.1 归藏（Guizang）高阶前端质感五大跃升法则

1. **Bento 检索控制台收拢（Command Console Consolidation — 终结“五行散落筛选条”）**：
   * **痛点诊断**：v1 首页顶部依次散落平铺了「搜索框 → 人群胶囊行 → 巨宽四格来源滑块 → 状态胶囊 → 13 分类横条」共 5 层独立水平条，在 `960px` 桌面端分段滑块被拉成空旷灰块，视觉碎片化。
   * **v2 方案**：将「搜索框 + 人群快捷预设 + 内联紧凑来源/状态/分类工具栏」统一收拢进一张 **Command Bento 面板（`.ns-console-panel`）**：采用 `#FAF9F6` 微抬高暖纸底、`1px solid #E2DFD7` 外框、`inset 0 1px 0 #FFFFFF` 顶边高光与 `1px dashed #E4E1D8` 内部分区虚线；桌面端来源分段器强制 `width: auto; max-width: 340px;` 与状态胶囊紧凑同行左右排布，页面首屏秩序感瞬间凝练。
2. **食材影棚标本图框 + `3px` 宏量光谱细条（Botanical Specimen Thumbnail & Inline Macro Spectrum）**：
   * **痛点诊断**：纯文字 `FoodCard` 在双列宽屏下右上角留有视觉空洞（Screenshot 1 红框），且用户扫视多张食材卡时缺乏第一眼图形锚点。
   * **v2 方案**：在 `FoodCard` 右上区（**紧邻 `kcal/100g` 数字栈左侧，即用户红框精确位置**）嵌入 **`56×56px`（小程序 `104×104rpx`）天然食材影棚标本缩略图（`.ns-food-thumb`）**；同时在卡片底栏上方增加一条 **`3px`（`6rpx`）三色等比宏量供能光谱条**（蛋白冷杉绿 `#235A41` / 碳水谷物赭 `#B8732E` / 脂肪坚果棕 `#8C583A`，段间 `1px` 留白），无需读字即可一眼分辨纯高蛋白（全绿条）、深海鱼（绿+棕条）与全谷薯豆（赭+绿条）。
   * **全域视觉贯通**：同一套 27 类高辨识度离线标本图同步赋能 **`FoodDetail` 详情页顶栏右侧（`72×72px` / `144rpx` 标本主图）**、**`Ranking` 排行榜行首（`44×44px` / `88rpx`）** 与 **`MealPlateDrawer` 餐盘条目（`36×36px` / `72rpx`）**。
3. **温润纸墨微米级景深与物理微交互（Warm Layered Micro-Depth & Tactile Physics）**：
   * 摒弃廉价大黑阴影，采用归藏推崇的**亮色系双层微景深 + 顶部发丝内高光**：
     * 卡片静置态：`background: #FFFFFF; border: 1px solid #E2DFD7; box-shadow: 0 1px 2px rgba(22, 24, 22, 0.028), inset 0 1px 0 rgba(255, 255, 255, 0.9);`
     * H5 悬浮态（`cubic-bezier(0.16, 1, 0.3, 1)` `200ms`）：`transform: translateY(-2px); border-color: #B7C8BF; box-shadow: 0 10px 24px -10px rgba(30, 86, 59, 0.11), 0 2px 6px -1px rgba(22, 24, 22, 0.04);`，同时标本缩略图平滑微放大 `transform: scale(1.045)`。
     * 小程序触控态（`hoverClass='ns-card--active'`）：`transform: scale(0.992); background-color: #FCFBF8;`。
4. **瑞士刊头坐标与字重张力（Swiss Editorial Masthead Coordinates）**：
   * 在三大 Tab 页顶栏引入精密等宽刊头微标（`NUTRISCOPE // 01 · WHOLE-FOOD SPECIMEN INDEX`、`NUTRISCOPE // 02 · REVERSE NUTRIENT LEADERBOARD`、`NUTRISCOPE // 03 · PEER-REVIEWED MONOGRAPHS`），字距 `+0.06em`、全大写 `11px` `JetBrains Mono` 与 `24px`（`48rpx`）`-0.02em` 粗黑中文主标题形成强烈的杂志级视觉锚点。
5. **立体本草悬浮餐盘坞与磨砂导航栏（Tactile Floating Dock）**：
   * 底部悬浮「+ 餐盘快算」胶囊采用深林绿微立体渐变（`linear-gradient(180deg, #236042 0%, #18462F 100%)`）+ `1px solid rgba(255, 255, 255, 0.16)` 内描边 + 环境投影 `0 12px 28px -6px rgba(21, 63, 43, 0.30)`；H5 端底部 TabBar 采用 `rgba(250, 249, 246, 0.88)` + `backdrop-filter: blur(12px)` 半透宣纸磨砂层（小程序端保持 `#FAF9F6` 高帧率实色底）。

---

### 7.2 `FoodCard` 标本缩略图槽位规范 & 27 类高频高辨识度原型图鉴矩阵（Screenshot 1 红框落地）

#### A. `FoodCard` v2 精确空间结构蓝图（移动端 `750rpx` & 桌面双列 `960px` 通用）
```text
+-----------------------------------------------------------------------+
| 鸡胸肉（去皮，熟） [熟]                       +--------+        166   |
| 动物性 · 禽肉 · 1掌心熟肉 ≈ 100g (166 kcal)   | [标本] |   kcal/100g  | <- 红框精准位：左文(flex:1) | 56x56px标本框 + 右对齐大卡
| [高蛋白]  [优质蛋白低脂]  [低钠]              +--------+              |
|                                                                       |
| [███████████████████████蛋白 81.7%██████████████████████|██脂 18.3%██] | <- 新增 3px (6rpx) 三色宏量供能光谱细条
|-----------------------------------------------------------------------|
| ● P 32.1g  ·  ● 净碳 0.0g  ·  ● F 3.2g  ·  [密度 19.3 g/100kcal]  [+] | <- 语义圆点宏量摘要 + 密度微胶囊 + 32x32px [+] 键
+-----------------------------------------------------------------------+
```

* **槽位尺寸与无痕融底技术（Zero-Cutout Multiply Blending）**：
  * **尺寸**：小程序端 `104rpx × 104rpx`（`52px × 52px`），H5 桌面端（`≥ 768px`）`56px × 56px`；圆角 `--radius-sm`（`16rpx` / `8px`）。
  * **器皿底色与描边**：容器 `.ns-food-thumb` 使用 `#FAF9F5` 暖白标本托盘底色 + `1px solid #EAE6DD` 极细边框 + `padding: 6rpx`（`3px`）。
  * **光学融底黑科技**：所有标本 PNG 均在 `#FFFFFF` 纯白影棚底上生成，图片节点 `.ns-food-thumb__img` 赋予 `mix-blend-mode: multiply;`（微信小程序 WebView 与现代浏览器均原生支持）。纯白 `#FFFFFF` 背景像素在正片叠底模式下对 `#FAF9F5` 托盘完全透明，而食材本体色彩与底部的柔和自然接触投影（Contact Shadow）被 100% 细腻保留——**彻底杜绝廉价抠图锯齿白边与灰底方框贴纸感**！
* **微信小程序 `< 2.00 MB` 包体积预算精算**：
  * 当前 `dist/weapp` 为 `1.64 MB`（`1678 KB`），距微信 `2048 KB` 上限尚有 `370 KB` 余量。
  * 采用 **27 张 `144×144px` 8-bit 索引量化 PNG（`pngquant` / 64–96 色抖动优化，单张严格控制在 `3.5 KB – 5.5 KB`）**，27 张合计仅 **`~115 KB – 145 KB`**，打包后 `dist/weapp` 约 **`1.77 MB`**，稳稳留出 `> 220 KB` 安全余量，实现 **100% 离线零网络延迟秒开**！

#### B. 27 类高频高辨识度天然原型食材列表（3 组 `3×3` 九宫格 · 覆盖全部 13 大类 776 项食材）

| 网格分组 | 格位 `(Row, Col)` | 资产 ID (`src/assets/foods/<id>.png`) | 中文原型代表 | 覆盖的库内食材簇（776 项全覆盖，0 遗漏） |
| :--- | :---: | :--- | :--- | :--- |
| **Grid 1**<br>动物蛋白、水产与蛋奶<br>(`grid-1-proteins`) | `(1,1)` | `01-poultry-breast` | 去皮鸡胸肉切块 | 鸡胸、鸡腿、琵琶腿、鸡翅、火鸡、鸭肉、鹅肉、乳鸽、鹌鹑等全部禽肉 (`33`项) |
| | `(1,2)` | `02-red-meat-lean` | 鲜瘦牛里脊/牛排块 | 牛里脊、牛腱、眼肉、猪里脊、瘦猪肉、羊腿、羊排及畜类内脏 (`63`项) |
| | `(1,3)` | `03-salmon-fillet` | 三文鱼厚切鱼排 | 三文鱼、金枪鱼、青花鱼/鲭鱼、沙丁鱼、鲱鱼、鳀鱼、虹鳟、鱼籽等高脂深海鱼 (`34`项) |
| | `(2,1)` | `04-white-fish` | 洁白真鳕/鲈鱼柳 | 真鳕、鲈鱼、龙利鱼/比目鱼、石斑、罗非鱼、鲤鱼、鳗鱼、蛙腿等低脂白肉鱼 (`45`项) |
| | `(2,2)` | `05-shrimp-shellfish` | 鲜虾仁与红虾 | 虾仁、对虾、梭子蟹、帝王蟹、珍宝蟹、龙虾、小龙虾等甲壳类 (`10`项) |
| | `(2,3)` | `06-bivalve-oyster` | 半壳生蚝与蛤蜊 | 生蚝/牡蛎、蛤蜊、青口/贻贝、扇贝、鲍鱼、鱿鱼、墨鱼、章鱼等贝类软体水产 (`12`项) |
| | `(3,1)` | `07-whole-egg` | 整颗鸡蛋与切半熟蛋 | 鸡蛋、水煮蛋、蛋白、蛋黄、鸭蛋、鹌鹑蛋、鹅蛋 (`10`项) |
| | `(3,2)` | `08-milk-yogurt` | 玻璃杯纯牛奶与浓酸奶 | 全脂/低脂/脱脂牛奶、希腊酸奶、原味酸奶、开菲尔、羊奶、水牛奶、淡奶油 (`16`项) |
| | `(3,3)` | `09-natural-cheese` | 原制切达/瑞士奶酪块 | 切达、马苏里拉、帕玛森、布里、山羊奶酪、茅屋奶酪等原制奶酪 (`18`项) |
| **Grid 2**<br>蔬菜、菌藻与鲜果<br>(`grid-2-produce`) | `(1,1)` | `10-crucifer-broccoli` | 翠绿西兰花花球 | 西兰花、花椰菜/菜花、卷心菜/圆白菜、紫甘蓝、抱子甘蓝、苤蓝等十字花球结球菜 (`18`项) |
| | `(1,2)` | `11-leafy-greens` | 鲜嫩菠菜与小白菜叶束 | 菠菜、小白菜、油菜、菜心、苋菜、生菜、芥兰、芹菜、芦笋、竹笋等绿叶嫩茎菜 (`62`项) |
| | `(1,3)` | `12-fruiting-veg-tomato` | 红熟番茄与红甜椒 | 西红柿/番茄、彩椒/青椒、黄瓜、茄子、南瓜、西葫芦、苦瓜、秋葵、甜玉米等茄果瓜菜 (`47`项) |
| | `(2,1)` | `13-root-allium-veg` | 带缨胡萝卜与白蒜头 | 胡萝卜、白萝卜、红菜头/甜菜根、芜菁、洋葱、大蒜、香葱、韭葱等根茎葱蒜菜 (`20`项) |
| | `(2,2)` | `14-mushroom-fungi` | 鲜香菇与白口蘑 | 香菇、白口蘑、金针菇、杏鲍菇、平菇、猴头菇、羊肚菌、黑木耳等食用菌 (`22`项) |
| | `(2,3)` | `15-seaweed-kelp` | 深绿海带/裙带菜卷 | 海带、紫菜、裙带菜、螺旋藻、海藻、琼脂等海洋藻类 (`6`项) |
| | `(3,1)` | `16-avocado-halved` | 对半切开带核牛油果 | 牛油果/鳄梨、天然青/黑橄榄 (`2`项高频核心单品) |
| | `(3,2)` | `17-berries-cherry` | 蓝莓簇与鲜红草莓/樱桃 | 蓝莓、草莓、树莓、黑莓、蔓越莓、车厘子/樱桃、葡萄、石榴、桑葚等浆果 (`25`项) |
| | `(3,3)` | `18-orchard-citrus-fruit` | 红苹果、黄香蕉与切半鲜橙 | 苹果、香蕉、橙子、柑橘、柚子、柠檬、猕猴桃、桃、梨、芒果、哈密瓜及无糖果干 (`66`项) |
| **Grid 3**<br>薯类、全谷、豆制品、坚果籽类与油脂香料<br>(`grid-3-pantry`) | `(1,1)` | `19-tuber-sweet-potato` | 红皮黄心红薯与黄心土豆 | 红薯、土豆、山药、芋头、莲藕、木薯、荸荠、菊芋等全部薯芋根茎主食 (`27`项) |
| | `(1,2)` | `20-whole-grain-rice` | 陶勺糙米白米粒与麦穗 | 糙米、大米、白米饭、藜麦、小米、荞麦、大麦/青稞、黑米、全麦粉等谷物 (`59`项) |
| | `(1,3)` | `21-rolled-oats` | 原味全谷压片燕麦簇 | 燕麦片、钢切燕麦、燕麦麸皮、全谷燕麦粉、无糖燕麦奶 (`6`项高频健身主食) |
| | `(2,1)` | `22-tofu-edamame` | 方块北豆腐与鲜绿毛豆荚 | 北豆腐/老豆腐、嫩豆腐、冻豆腐、毛豆仁、无糖纯豆浆、纳豆、味噌 (`12`项大豆鲜制品) |
| | `(2,2)` | `23-legumes-beans` | 黑豆、鹰嘴豆与红小豆三色簇 | 黑豆、黄豆、鹰嘴豆、红小豆、绿豆、小扁豆、红腰豆、蚕豆、豌豆等干/熟杂豆 (`38`项) |
| | `(2,3)` | `24-tree-nuts` | 核桃仁、巴旦木与腰果组合 | 核桃仁、巴旦木/扁桃仁、腰果、开心果、榛子、夏威夷果、板栗、鲜椰子肉及纯坚果酱 (`30`项) |
| | `(3,1)` | `25-mineral-seeds` | 翠绿南瓜子仁与奇亚籽/花生 | 南瓜子仁、奇亚籽、亚麻籽、黑白芝麻、葵花子仁、火麻仁、花生仁 (`21`项高镁锌种子) |
| | `(3,2)` | `26-natural-olive-oil` | 玻璃油瓶特级初榨橄榄油 | 特级初榨橄榄油、菜籽油、牛油果油、亚麻籽油、香油、无盐黄油、鱼油等天然油脂 (`29`项) |
| | `(3,3)` | `27-botanical-spices` | 鲜生姜片、罗勒绿叶与八角 | 生姜、罗勒、香菜、薄荷、迷迭香、肉桂、姜黄、黑胡椒、八角、孜然等天然香草香料 (`48`项) |

#### C. 确定性 100% 覆盖映射规则（`apps/client/src/utils/foodVisuals.ts` 规范）
`@ui-eng` 必须使用以下无歧义匹配优先级（英文词使用 `\b` 单词边界正则，避免 `groats` 误命中 `oat` 或 `pak-choi (chinese cabbage)` 误命中 `broccoli`）：
1. `poultry` → `'01-poultry-breast'`
2. `meat` → `'02-red-meat-lean'`
3. `seafood` → 含 `虾|蟹|\b(shrimp|prawn|crab|lobster|crayfish)\b` → `'05-shrimp-shellfish'`；含 `蚝|牡蛎|蛤|贝|鲍|螺|鱿|墨鱼|章鱼|\b(oyster|clam|mussel|scallop|abalone|squid|octopus|cuttlefish|whelk)\b` → `'06-bivalve-oyster'`；含 `三文鱼|鲑|鳟|金枪鱼|鲭|青花鱼|沙丁|鲱|鳀|秋刀|鱼籽|\b(salmon|trout|tuna|mackerel|sardine|herring|anchovy|anchovies|roe)\b` → `'03-salmon-fillet'`；其余 → `'04-white-fish'`。
4. `eggs_dairy` → 含 `蛋|\begg` → `'07-whole-egg'`；含 `奶酪|芝士|\bcheese\b` → `'09-natural-cheese'`；其余 → `'08-milk-yogurt'`。
5. `fungi_algae` → 含 `海带|紫菜|裙带|海藻|螺旋藻|琼脂|\b(kelp|wakame|nori|laver|seaweed|spirulina|agar|algae|moss)\b` → `'15-seaweed-kelp'`；其余 → `'14-mushroom-fungi'`。
6. `vegetables` → 先判鲜叶嫩茎 `小白菜|大白菜|娃娃菜|菜心|油菜|菠菜|苋菜|生菜|芥菜|芥兰|叶|苗|芽|笋|芹|\b(spinach|pak-choi|bok-choy|lettuce|greens|sprouts|asparagus|celery|bamboo)\b` → `'11-leafy-greens'`；再判十字花球/甘蓝 `西兰花|花椰菜|菜花|卷心菜|包菜|圆白菜|紫甘蓝|抱子甘蓝|羽衣甘蓝|苤蓝|\b(broccoli|cauliflower|brussels|kohlrabi|kale)\b` → `'10-crucifer-broccoli'`；再判根茎葱蒜 `胡萝卜|萝卜|红菜头|甜菜根|芜菁|洋葱|蒜|葱|韭|\b(carrot|radish|turnip|beet|onion|garlic|leek|shallot)\b` → `'13-root-allium-veg'`；再判茄果瓜豆 `西红柿|番茄|椒|黄瓜|茄|南瓜|西葫芦|瓜|秋葵|玉米|朝鲜蓟` → `'12-fruiting-veg-tomato'`；兜底 → `'11-leafy-greens'`。
7. `fruits` → 含 `牛油果|鳄梨|橄榄|\b(avocado|olive)\b` → `'16-avocado-halved'`；含 `莓|樱桃|车厘子|葡萄|提子|石榴|桑葚|黑加仑|\b(berry|berries|blueberry|strawberry|blackberry|raspberry|cranberry|cherry|currant|grape|raisin|pomegranate)\b` → `'17-berries-cherry'`；其余 → `'18-orchard-citrus-fruit'`。
8. `tubers` → `'19-tuber-sweet-potato'`。
9. `grains` → 含 `燕麦|\boat(s|meal)?\b` → `'21-rolled-oats'`；其余 → `'20-whole-grain-rice'`。
10. `legumes` → 含 `豆腐|毛豆|豆浆|纳豆|天贝|味噌|豆渣|\b(tofu|edamame|soymilk|soy milk|tempeh|natto|miso|okara)\b` → `'22-tofu-edamame'`；含 `花生|\bpeanut` → `'25-mineral-seeds'`；其余 → `'23-legumes-beans'`。
11. `nuts_seeds` → 含 `籽|芝麻|南瓜子|葵花子|奇亚|亚麻|火麻|花生|\b(seed|seeds|chia|flax|flaxseed|sesame|pumpkin|sunflower|hemp|peanut)\b` → `'25-mineral-seeds'`；其余 → `'24-tree-nuts'`。
12. `oils_fats` → `'26-natural-olive-oil'`。
13. `herbs_spices` → `'27-botanical-spices'`。

---

### 7.3 Nano Banana（`image-generator`）3 张 `3×3` 影棚标本九宫格生成提示词（Copy-Ready）

> **美术总监制图铁律**：
> 1. 统一输出 **`1:1` 正方形画幅**，采用**无网格线的隐式 `3×3` 等分矩阵**，每个食材严格居中于各自 `1/3 × 1/3` 格心，四周留足 **`≥ 18%` 纯白安全边距**，绝不触碰切分线，方便脚本按三分法自动无损裁切为 27 张独立图标。
> 2. 统一采用 **35° 俯角植物学临床影棚微距摄影风格（Kinfolk / Aesop / Braun 标本美学）**，纯正 **`#FFFFFF` 无缝纯白底** + 食材正下方极柔和接触微投影，**严禁任何文字、数字角标、网格框线、水印、卡通黏土感或霓虹高饱和滤镜**。

#### Grid Prompt 1 — Animal Proteins, Seafood & Eggs/Dairy (`grid-1-proteins.png`)
```text
A perfectly aligned, invisible 3x3 matrix of 9 isolated natural whole-food culinary specimens on a seamless pure solid white studio background (#FFFFFF), square 1:1 aspect ratio. NO grid lines, NO borders, NO text, NO labels, NO numbers, NO watermarks. Every single food item is centered cleanly inside its own 1/3 x 1/3 cell with generous 20% white margin around it so items never touch or overlap cell boundaries. Shot from a consistent 35-degree elevated studio macro angle with soft diffused north-window daylight from top-left and a subtle, short natural contact shadow directly beneath each food. Calm, true-to-life clinical botanical editorial food photography, ultra-crisp micro-texture, high visual distinction:
Row 1 Col 1: a clean tender poached skinless chicken breast fillet with two neat diagonal slices showing ivory-white fibers.
Row 1 Col 2: a raw lean ruby-red beef tenderloin medallion steak cut with fine minimal marbling.
Row 1 Col 3: a fresh Atlantic salmon fillet portion showing vibrant coral-orange flesh and crisp white striations.
Row 2 Col 1: a flaky pearlescent white cod fish fillet portion.
Row 2 Col 2: two plump peeled coral-pink cooked shrimp curled neatly side by side.
Row 2 Col 3: one fresh open half-shell Pacific oyster showing plump mineral-rich ivory meat alongside one small closed clam.
Row 3 Col 1: one whole matte brown-shell egg beside one halved hard-boiled egg revealing a creamy golden yolk.
Row 3 Col 2: a small minimalist clear glass tumbler of pure white milk beside a tiny white ceramic tasting spoon holding thick Greek yogurt.
Row 3 Col 3: a clean triangular wedge of natural aged golden cheddar cheese with subtle natural texture.
```

#### Grid Prompt 2 — Vegetables, Fungi/Algae & Fresh Fruits (`grid-2-produce.png`)
```text
A perfectly aligned, invisible 3x3 matrix of 9 isolated natural whole-food produce specimens on a seamless pure solid white studio background (#FFFFFF), square 1:1 aspect ratio. NO grid lines, NO borders, NO text, NO labels, NO numbers, NO watermarks. Every single food item is centered cleanly inside its own 1/3 x 1/3 cell with generous 20% white margin around it so items never touch or overlap cell boundaries. Shot from a consistent 35-degree elevated studio macro angle with soft diffused north-window daylight from top-left and a subtle, short natural contact shadow directly beneath each food. Calm, true-to-life clinical botanical editorial food photography, ultra-crisp micro-texture, high visual distinction:
Row 1 Col 1: a single crisp emerald-green broccoli floret crown with a neatly trimmed pale green stem.
Row 1 Col 2: a neat fresh bundle of dark green baby spinach and bok choy leaves with tiny natural water droplets.
Row 1 Col 3: one vine-ripe crimson tomato with green calyx beside a crisp red bell pepper slice.
Row 2 Col 1: one fresh bright orange carrot with short trimmed green top beside a clean white garlic bulb.
Row 2 Col 2: one brown shiitake mushroom with scored cap beside one white button cremini mushroom.
Row 2 Col 3: a neat folded ribbon of glossy dark-emerald fresh wakame sea kelp seaweed.
Row 3 Col 1: a ripe Hass avocado sliced cleanly in half showing creamy pale-green flesh and round brown pit.
Row 3 Col 2: a small jewel-like cluster of plump indigo blueberries with fine bloom beside one ripe red strawberry.
Row 3 Col 3: one crisp red-gold apple beside a small curved yellow banana and a fresh juicy half-orange slice.
```

#### Grid Prompt 3 — Tubers, Whole Grains, Soy/Legumes, Nuts/Seeds, Oils & Spices (`grid-3-pantry.png`)
```text
A perfectly aligned, invisible 3x3 matrix of 9 isolated natural whole-food pantry specimens on a seamless pure solid white studio background (#FFFFFF), square 1:1 aspect ratio. NO grid lines, NO borders, NO text, NO labels, NO numbers, NO watermarks. Every single food item is centered cleanly inside its own 1/3 x 1/3 cell with generous 20% white margin around it so items never touch or overlap cell boundaries. Shot from a consistent 35-degree elevated studio macro angle with soft diffused north-window daylight from top-left and a subtle, short natural contact shadow directly beneath each food. Calm, true-to-life clinical botanical editorial food photography, ultra-crisp micro-texture, high visual distinction:
Row 1 Col 1: a whole russet-red sweet potato with one sliced golden-orange medallion beside a small yellow potato.
Row 1 Col 2: a small minimalist matte off-white ceramic scoop holding wholesome brown rice grains beside a golden wheat ear.
Row 1 Col 3: a neat organic mound of dry whole-grain rolled oat flakes.
Row 2 Col 1: a clean square block of artisanal firm white northern tofu beside two bright green edamame pods.
Row 2 Col 2: a neat three-part cluster of glossy black beans, golden chickpeas, and deep-red adzuki beans.
Row 2 Col 3: a shelled walnut half paired with three whole roasted almonds and two curved ivory cashews.
Row 3 Col 1: a neat cluster of dark-green pumpkin seed kernels (pepitas) accented with golden flaxseeds and black sesame.
Row 3 Col 2: a small clear apothecary glass cruet bottle filled with luminous golden-green extra-virgin olive oil.
Row 3 Col 3: two fresh sliced yellow ginger root coins with a crisp green basil sprig and one brown star anise pod.
```

---

### 7.4 营养素反向寻源榜 · 权威溯源与 DRIs 2023 动态参考条规范（Screenshot 2 红框落地）

针对用户 Screenshot 2 红框标注的 `营养素反向寻源榜` 标题正下方区域，彻底替换原有的泛化功能副标题，升级为 **「双权威溯源徽章 + 当前榜单动态 DRIs 基准 + 可展开口径抽屉」**：

#### 布局结构蓝图（精准落位于 `营养素反向寻源榜` 标题下方红框区）
```text
+-----------------------------------------------------------------------+
| NUTRISCOPE // 02 · REVERSE NUTRIENT LEADERBOARD                       |
| 营养素反向寻源榜                                         [自选37项 ▾] |
| +-------------------------------------------------------------------+ | <- Screenshot 2 红框核心区!
| | [数据源: USDA FDC CC0 (2026-10 & SR)]  [基准: 中国 DRIs 2023]     | |
| | 当前参考系: 成人蛋白质 RNI 65g/天 · 按每100kcal蛋白密度排序 [口径ⓘ]| | <- 随所选榜单/营养素实时动态切换!
| +-------------------------------------------------------------------+ |
|   (点击 [口径 ⓘ] 平滑展开下方内联瑞士白皮书说明卡，再次点击收起 ↓)    |
| +-------------------------------------------------------------------+ |
| | • 原始测定溯源：美国农业部 FoodData Central 官方公开库（Foundation | |
| |   Foods 2026-10-29 + SR Legacy 2018-04，CC0 公共领域，776 项天然  | |
| |   单食材）；未测项严格记为 null 并排除公示，绝不伪造为 0。        | |
| | • DRIs 百分比基准：《中国居民膳食营养素参考摄入量（2023 版）》     | |
| |   18–49 岁轻体力成人标准（RNI 推荐量 / AI 适宜量 / PI-NCD 慢病预防 | |
| |   参考值 / UL 可耐受最高摄入量；能量按 2000 kcal/d 折算）。        | |
| | • 排序与去噪口径：默认按每 100g 可食部净重客观排序（高蛋白低脂榜按 | |
| |   每 100 kcal 蛋白质密度 g/100kcal 排序），默认排除干香辛料干扰。  | |
| +-------------------------------------------------------------------+ |
+-----------------------------------------------------------------------+
```

#### 动态参考系文案绑定规则（100% 绑定 `@wholefood/core` `ranking.dri_ref` 与 `ranking.preset`）
* 当处于 **`高蛋白低脂`（`sort_mode === 'protein_per_100kcal'`）** 时：
  `当前参考系：中国 DRIs 2023 成人蛋白质 RNI 65g/天 · 按每 100 kcal 蛋白质密度降序（排除 ${ranking.null_excluded_count} 项未测）`
* 当处于 **`低钠高钾`（`preset.id === 'low_sodium_high_potassium'`）** 时：
  `当前参考系：中国 DRIs 2023 成人钾 AI 2000mg/天 & 钠 PI-NCD ≤1500mg/天 · 筛钠 ≤100mg 按钾降序`
* 当处于 **其余预设或任意 37 项自选营养素** 时：
  `当前参考系：中国 DRIs 2023 成人${dri.name_zh} ${REF_TYPE_LABELS[dri.ref_type]} ${dri.adult_ref}${dri.unit}/天${dri.ul ? `（上限 UL ${dri.ul}${dri.unit}）` : ''} · 按每 100g 可食部净重排序`

---

### 7.5 `@ui-eng` 双端落地 CSS/组件指令与 v2 增补审计门禁（`V1–V6`）

#### A. 核心 WXSS / SCSS 安全样式片段（零 `*` 选择器 · 100% 兼容 WeApp & H5）
```scss
/* 1. Command Console Bento 面板（收拢首页与榜单页散落筛选条） */
.ns-console-panel {
  background-color: var(--bg-elevated);
  border: 1px solid var(--border-hairline);
  border-radius: 24rpx;
  padding: 24rpx;
  margin-bottom: 24rpx;
  box-shadow: 0 2rpx 8rpx rgba(22, 24, 22, 0.03), inset 0 1px 0 #FFFFFF;
}

.ns-console-divider {
  height: 0;
  border-top: 1px dashed var(--border-hairline);
  margin: 18rpx 0;
}

/* 2. FoodCard / Ranking / Detail 影棚标本缩略图容器（正片叠底无痕融白底） */
.ns-food-thumb {
  width: 104rpx;
  height: 104rpx;
  min-width: 104rpx;
  border-radius: 16rpx;
  background-color: #FAF9F5;
  border: 1px solid #EAE6DD;
  padding: 6rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  box-sizing: border-box;
  box-shadow: inset 0 1px 0 #FFFFFF;
}

.ns-food-thumb--lg {
  width: 140rpx;
  height: 140rpx;
  min-width: 140rpx;
  border-radius: 20rpx;
}

.ns-food-thumb--sm {
  width: 84rpx;
  height: 84rpx;
  min-width: 84rpx;
  border-radius: 14rpx;
}

.ns-food-thumb__img {
  width: 100%;
  height: 100%;
  mix-blend-mode: multiply;
  transition: transform 0.24s cubic-bezier(0.16, 1, 0.3, 1);
}

/* 3. FoodCard 内联 3px (6rpx) 宏量供能光谱细条 */
.ns-card-spectrum {
  display: flex;
  flex-direction: row;
  width: 100%;
  height: 6rpx;
  border-radius: 9999px;
  overflow: hidden;
  background-color: var(--bg-subtle);
  gap: 2rpx;
  margin-top: 16rpx;
}

/* 4. Ranking 标题下红框区权威溯源条 */
.ns-rk-provenance {
  background-color: var(--bg-elevated);
  border: 1px solid var(--border-hairline);
  border-left: 6rpx solid var(--accent-primary);
  border-radius: 12rpx;
  padding: 14rpx 20rpx;
  margin-top: 12rpx;
  margin-bottom: 20rpx;
}
```

#### B. Phase 2 v2 增补视觉与工程审计门禁（`@carbon` v2 Audit Gates）
- [ ] **V1 `[BLOCKER]`（Screenshot 1 红框标本图）**：首页 `FoodCard` 右上热量栈左侧（及 `FoodDetail` 顶栏、`Ranking` 榜单卡、`MealPlateDrawer`）是否已全部嵌入高辨识度天然食材影棚标本图，且通过 `#FAF9F5` 标本托盘 + `mix-blend-mode: multiply` 无缝融底、无刺眼白框/无文字水印/无裁切残边？
- [ ] **V2 `[BLOCKER]`（Screenshot 2 红框权威溯源）**：`营养素反向寻源榜` 标题正下方是否已清晰展示 **USDA FDC CC0（Foundation 2026-10 & SR Legacy）+ 中国居民 DRIs 2023 成人动态参考值** 及可展开 `[口径说明 ⓘ]` 面板？
- [ ] **V3 `[BLOCKER]`（Bento 控制台与桌面端防拉伸）**：首页与榜单页顶部散落的多层筛选条是否已收拢进 `.ns-console-panel` Bento 控制台，且 `960px` 桌面端来源分段器紧凑优雅、不再横向拉成 750px 空灰条？
- [ ] **V4（内联宏量光谱与微景深）**：`FoodCard` 是否包含 `3px`（`6rpx`）三色宏量供能光谱条、语义圆点宏量摘要与平滑微景深悬浮反馈？
- [ ] **V5 `[BLOCKER]`（微信主包 `< 2.00 MB` 硬门禁）**：引入全部 27 张本地离线食材标本 PNG 后，`apps/client/dist/weapp` 总大小是否依然严格 **`< 2.00 MB`（目标 `≤ 1.85 MB`）** 且 `build:weapp` / `build:h5` / `typecheck` 零报错？
- [ ] **V6（双端实测截图核验）**：移动端（`390×844`）与桌面端（`1280×800`）真实渲染截图中，长名称食材（如 `大西洋三文鱼（干烤/香煎）`）与右侧 `56×56px` 标本图 + 大卡数字是否呼吸感充裕、零挤压折行错位？
