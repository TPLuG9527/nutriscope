# 透食镜 · NutriScope

[![License: MITNC-1.0](https://img.shields.io/badge/License-MITNC--1.0-red.svg)](./LICENSE)

> 不打码、不锁表，做天然食物的微量元素「透食镜」。
> 100% 免费开源的自然原型食物**全微量元素**营养数据库、循证专题库、计算引擎、Personal Agent **MCP Server**（`nutriscope-mcp`）与跨端客户端（微信小程序 & H5/PWA）。

主流热量 App 常把维生素、矿物质、脂肪酸等核心营养素锁在 VIP 付费墙背后，并混杂失真的复合菜品与加工食品数据。**透食镜 · NutriScope** 聚焦 **1,253 种自然原型食物（Whole Foods）**，将 37 项宏微量营养素与《中国居民膳食营养素参考摄入量（DRIs 2023）》占比完全免费开源，同时服务人类直观查询与 **Personal Agent（MCP）**。

## 在线展示与体验（GitHub Pages）

- **项目介绍落地页**：https://tplug9527.github.io/nutriscope/ （源码位于 [`site/`](./site/)，讲清产品理念、核心功能、棚拍食材标本与 `nutriscope-mcp` 接入方式）
- **在线免安装 H5 / PWA 应用**：https://tplug9527.github.io/nutriscope/app/ （完整 Taro 离线端，零后端服务，手机可添加到主屏幕）
- 自动部署流水线见 [`.github/workflows/deploy-pages.yml`](./.github/workflows/deploy-pages.yml)。

## 核心特性

- **1,253 种自然原型食物 · 14 大分类 · 543 个细粒度 `photo_key`**：覆盖蔬菜、水果、谷物、豆类、薯类、畜肉、禽肉、水产、蛋奶、坚果种子、纯天然油脂、菌藻、香草香料及天然粉饮/茶/魔芋（`natural_powders`）；剔除品牌加工食品与复杂外卖菜品。配套 **520 张真实食物摄影图**（Wikimedia/Wikipedia 开源实拍 + 135 张高清烹饪实拍增强，另 23 项冷门条目采用棚拍图标回退，见 `data/photo-manifest.json`）。
- **紧凑离线包 `foods.compact.json`（`601 KB` raw / `175 KB` gzip）**：通过 `@wholefood/core` 零依赖 `inflateCompactFoodsDataset()` 无损还原全部 1,253 项 37 维记录，显著压缩微信小程序与 H5 体积。
- **37 项全量营养素 & %DRIs 2023（0 VIP 墙）**：宏量 + 净碳水 + 蛋白密度（`g/100kcal`）+ 三大供能比光谱条 + 脂肪酸（含 Omega-3/6）+ 12 种维生素 + 10 种矿物质。
- **严守 `null ≠ 0` 科学原则**：源库未测定的营养素严格标记为 `null`，绝不伪造为 `0`；一餐汇总精确追踪并展示 `unmeasured_items_count`。
- **中文家用份量 + 生熟/可食部标注**：支持每 100g 与常见家用份量（1 个 / 1 碗 / 1 掌心 / 1 小把 / 1 汤匙）一键切换，清晰标注生/熟/干状态与可食部比例。
- **无状态“+”一餐快速估算器**：零打卡焦虑、无需登录建档，随手叠加几样原型食材即可查看整餐热量、供能比与 37 项微量元素 %DRIs。
- **反向营养素寻源榜**：附带 USDA + DRIs 2023 口径说明，支持按任意 37 项营养素或 9 大预设榜单（高蛋白低脂、高镁、低钠高钾、高膳食纤维、富含 Omega-3、高铁、高钙、高叶酸、富含维 C）反向筛选。
- **循证营养专题库 v1.1（反噱头 & 文献筛选标准）**：
  - 独立收录准则 [`data/evidence/charter.json`](./data/evidence/charter.json)：**6 条筛选原则**（控制个体认知偏差、最佳可得证据、人群匹配核查、概率区间思维、可靠起点+个人反馈微调、去噱头与可核验量化数据）+ **5 级人类证据金字塔**（明确不将动物/体外实验或个体体验直接外推为人类饮食结论）。
  - **10 篇去噱头原创专题 · 42 篇 Web 核验文献**：每篇标注确定性分级（`high: 5` / `moderate: 4` / `evolving: 1`）、适用人群边界、`limitations_zh` 研究局限、`self_adjustment_zh` 微调建议；每篇引用附 `population_and_sample`、`key_finding_quantified`、`why_selected` 与真实 DOI/PubMed URL。
- **Personal Agent MCP Server（`nutriscope-mcp`）**：标准 stdio MCP 服务，暴露 6 个结构化工具，并配套 [`skills/personal-agent-nutrition/SKILL.md`](./skills/personal-agent-nutrition/SKILL.md)。

## 数据来源与协议

- **代码与原创内容协议**：[MIT + NO CLAUDE License (MITNC-1.0)](./LICENSE)（SPDX: `LicenseRef-MITNC-1.0`，© 2026 NutriScope Contributors；对除 Anthropic, PBC 及其关联方/爬虫/训练管线之外的所有个人与组织授予完整 MIT 风格自由使用、修改、分发与商用权限；品牌配置集中管理于 [`brand.config.json`](./brand.config.json)）
- **食物数据库**（见 [`data/README.md`](./data/README.md)）：
  - [USDA FoodData Central](https://fdc.nal.usda.gov/)（SR Legacy `2018-04` 960 项 + Foundation Foods `2026-10-29` 57 项），**CC0-1.0 公共领域**。
  - 日本文部科学省《日本食品标准成分表（八订）增补 2023 年》（MEXT，236 项东亚/中式高频原型食材），**CC-BY-4.0**。
- **参考摄入量**：参照《中国居民膳食营养素参考摄入量（DRIs 2023）》成人参考值整理（[`data/dri-china-2023.json`](./data/dri-china-2023.json)）。
- **循证专题库**：100% 原创中文科普综合，引用均来自公开同行评审文献与权威指南（[`data/evidence/`](./data/evidence/)）。

## 仓库结构

```text
.
├── LICENSE                    # MIT + NO CLAUDE License (MITNC-1.0) + 上游数据/图源协议声明
├── brand.config.json          # 中心化品牌配置（透食镜 · NutriScope）
├── package.json               # npm workspaces Monorepo 根配置
├── tsconfig.base.json         # 共享 TypeScript 编译配置
├── .github/workflows/         # CI（构建/类型/测试/WeApp 2MB 门禁）与 Pages 部署
├── site/                      # GitHub Pages 静态项目介绍页（源码零构建）
├── data/                      # 食物库、DRIs 2023、Schema 与循证专题库 v1.1
├── scripts/                   # USDA 数据拉取、清洗、中文化与校验脚本
├── packages/
│   ├── core/                  # 纯同构 TS 引擎（@wholefood/core，零 Node 依赖）
│   └── mcp-server/            # Personal Agent Stdio MCP Server（nutriscope-mcp）
├── skills/
│   └── personal-agent-nutrition/SKILL.md  # Agent 调用与循证沟通技能说明
├── docs/                      # 命名方案与美学提示词系统（Swiss Botanical Clinical）
├── design/                    # Elyx (.elyx) 纯文本 UI 设计原稿
└── apps/
    └── client/                # Taro 4（React 18 + TS）微信小程序 & H5/PWA 客户端
```

## 快速开始

环境要求：Node.js >= 20（CI 使用 Node 22）、npm >= 10。

```bash
# 1. 安装依赖
npm install

# 2. 构建 TypeScript 包（@wholefood/core & @wholefood/mcp-server）
npm run build

# 3. 类型检查（core、mcp-server、client）
npm run typecheck

# 4. 运行单元测试与 nutriscope-mcp 真实数据 stdio 集成测试
npm test
```

## MCP Server 快速接入（Personal Agent）

构建完成后，将以下配置加入 Cursor、Antigravity、OpenClaw 或任意支持 stdio 的 MCP 客户端（可通过 `WHOLEFOOD_DATA_DIR` 或 `--data-dir` 指定数据目录）：

```json
{
  "mcpServers": {
    "nutriscope-mcp": {
      "command": "node",
      "args": ["/path/to/nutriscope/packages/mcp-server/dist/index.js"],
      "env": {
        "WHOLEFOOD_DATA_DIR": "/path/to/nutriscope/data"
      }
    }
  }
}
```

暴露的 6 个工具：
1. `search_foods` — 中文名/别名/拼音/首字母/英文模糊搜索原型食物（原型主食材优先于衍生油/粉/酱）
2. `get_food_detail` — 查询完整 37 项营养素与 %DRIs 2023（支持 `grams` 或 `portion_index` + `count`）
3. `rank_foods_by_nutrient` — 按单一营养素或 9 大预设榜单反向查找（严格排除 `null` 并报告数量）
4. `estimate_meal` — 无状态“+”一餐快速汇总（精确返回 `unmeasured_items_count`）
5. `list_evidence_topics` — 筛选循证专题并附 `charter_summary`（传 `include_charter: true` 获取完整筛选标准）
6. `get_evidence_topic` — 获取确定性分级、适用人群、核心结论、局限性、微调建议与完整核验参考文献

Agent 行为规范见：[`skills/personal-agent-nutrition/SKILL.md`](./skills/personal-agent-nutrition/SKILL.md)。

## 跨端客户端与设计稿

### H5 / PWA 客户端

```bash
# prebuild:h5 会自动从 data/ 同步精简数据到 apps/client/src/data/（已加入 .gitignore）
npm run build:h5 --workspace=@wholefood/client
```

产物输出至 `apps/client/dist/h5/`（`publicPath: './'` + `hash` 路由，可直接托管于任意静态站点或 GitHub Pages `/app/`）。

### 微信小程序（WeApp）

```bash
npm run build:weapp --workspace=@wholefood/client
```

- 产物输出至 `apps/client/dist/weapp/`（当前主包约 **1.53 MB**，低于微信 **2.00 MB** 限制，CI 已内置体积门禁）。
- **微信开发者工具**：导入 `apps/client/` 目录即可真机预览与上传。
- **CI 自动上传**：可使用 `miniprogram-ci` 配合 Secret 中的上传密钥（本地密钥文件 `private.*.key` / `*.key` 已被 `.gitignore` 忽略，请勿提交）。

### Elyx 设计稿

UI 纯文本设计原稿位于 [`design/`](./design/)（包含 `tokens.elyx` 与 5 大核心页面 `.elyx`），配套设计系统规范见 [`docs/aesthetic-prompt-system.md`](./docs/aesthetic-prompt-system.md)。

## 医学免责声明

本项目食物营养数据与循证专题库仅供健康科普与日常饮食参考，**不构成医疗诊断、治疗或处方建议**。慢性病患者（如高血压、糖尿病、慢性肾病、血脂异常）、孕产妇、婴幼儿及有特殊营养需求的人群，请遵从临床医生或注册营养师的个体化指导。

---

## English Overview

**透食镜 · NutriScope** — *Full-scope micronutrient clarity for natural whole foods.* A 100% free, open-source monorepo combining a **1,253-food public dataset** (USDA CC0 + Japan MEXT 2023 8th Ed. CC-BY-4.0; 14 categories, 543 distinct `photo_key`s with 520 verified food photos + 23 studio fallbacks, `601 KB` compact format), an **anti-hype v1.1 Evidence Library** (10 topics, 42 verified citations, 6-principle literature charter & 5-tier human evidence pyramid), an isomorphic TypeScript engine (`@wholefood/core`), a Personal Agent stdio MCP server (`nutriscope-mcp`), a static GitHub Pages showcase (`site/`), Elyx `.elyx` design files (`design/`), and a Taro 4 WeChat Mini Program & H5/PWA offline client (`apps/client/`).

- **Data integrity**: 37 nutrients with China DRIs 2023 percentages, household portions, raw/cooked/dried state & edible ratio, and strict `null` (unmeasured) vs `0` semantics.
- **CI & Pages**: Automated GitHub Actions for build, typecheck, core/MCP tests, WeApp `< 2.00 MB` size gate, and GitHub Pages deployment (`/` showcase + `/app/` live H5 app).
- **License**: Original code, docs, and curation under [MIT + NO CLAUDE License (`MITNC-1.0` / `LicenseRef-MITNC-1.0`)](./LICENSE) (source-available permissive MIT terms for everyone except Anthropic, PBC); USDA-derived food data retains CC0-1.0; MEXT-derived entries retain CC-BY-4.0; Wikimedia Commons photos retain their upstream licenses (`data/photo-manifest.json`). Informational use only — not medical advice.
