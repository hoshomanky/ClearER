# ClearER — 合肥急救与医疗资源透明地图

> **ClearER** 致力于打破普通家庭在急危重症救治、医院选择、公私属性辨别、夜间急诊边界与商业保险理赔中的信息壁垒。  
> 核心原则：**面向公众救死扶伤的医疗机构不该有秘密；凡经多渠道核查仍缺失关键法定资质或夜间急救边界的，一律诚实标红警示「信息不透明 · 存在风险」。**

## 在线体验

- **正式在线访问（Cloudflare Workers）**：https://clean-er.fangxiaowan999.workers.dev/
- **GitHub 开源仓库**：https://github.com/hoshomanky/ClearER

---

## 为什么做 ClearER？

在真实急救与就医场景中，普通家庭常常面临四重隐形信息差：

1. **名称近似与“一院多区”能力断层**：同样挂着三甲大医院或“儿童医院”名号，不同院区之间可能完全不具备同等的 24 小时儿科急诊、PICU 或 ECMO 抢救能力；部分民营专科医院与基层站点名称极易引发误判。
2. **极危重症核心资源极度稀缺**：成人 ECMO 与儿童/婴幼儿 ECMO、PICU（儿童重症监护病房）与 NICU（新生儿重症监护病房）在全市呈现高度单核集中，错跑院区意味着二次院际转运与黄金时间窗口损耗。
3. **公立托管、独立核算与社区医院公私混杂**：同一座城市跨过区界，看似一模一样的“社区卫生服务中心”可能分别是政府办纯公立、公立三甲托管、央企健康集团运营或民政登记的**民办非企业单位**。
4. **医保与商业保险的“隐形拒赔坑”**：“非营利性”不等于“公立”；纯公立社区医院虽可刷基本医保，却因属一级基层机构达不到多数百万医疗险“二级及以上公立医院普通部”条款；特需部/国际部、民营三甲以及挂牌县医院的等级认定同样极易踩坑。

---

## 在线应用 8 大核心模块

1. **急救与地图工作台**（`TriageWorkspace` + `HefeiMap`）
   - 6 档一键急救分诊模式：全部机构、儿童极危重（PICU / 儿童 ECMO）、新生儿 NICU、成人极危重、夜间 24h 儿科急诊、社区与基层；
   - **呼吸机 4 层分级展示**：严格区分 `成人有创呼吸机`、`儿童专用有创呼吸机`、`新生儿 NICU 呼吸机` 与 `院前/转运呼吸机`（例如明确标注中科大附一院南区虽具成人有创呼吸机，但不设独立儿科急诊与儿童 PICU 呼吸机，儿童危重须直达庐江路总院）；
   - 基于 Leaflet + 自建合肥 9 区县及巢湖矢量底图，支持**标准底图 / 纯净区划图（离线可用）**切换，红色警示外环高亮 `opaque_risk`（信息不透明风险）机构、琥珀色虚线环标注 `discrepancy_warning`（口径不一致）机构，提供一键 `仅看信息不透明/口径冲突` 过滤；
   - 详情抽屉内嵌 **WGS-84 → GCJ-02 坐标纠偏** 高德地图直达导航、一键拨号、能力矩阵（ECMO / PICU / NICU / ICU / 4 层呼吸机 / 24h CT·检验·血库·手术）、能/不能做什么红线、商保理赔判断与纠错导出。
2. **安徽全省 16 市 L1 救命网**（`AnhuiProvinceView`）
   - 点亮安徽全部 16 个地级市（合肥 L3 全量 254 家 + 其余 15 市 163 家 L1 核心救命院区，全省合计 198 家 L1 核心院区），支持 `public/data/` 按需动态分片加载（`registry.json`、`anhui/province-l1.json` 及 16 市独立分片 `anhui/cities/<cityId>.json`）；
   - 交互式安徽 16 市矢量地图叠加 **4 条跨省救命走廊**（马鞍山/滁州/宣城往南京、黄山/宣城南往杭州、宿州/淮北往徐州、安庆西/六安西往武汉），支持按 L1 全量、儿童有创呼吸机/PICU、ECMO、抗蛇毒血清及信息不透明风险筛选；
   - 展示各市 L1 医院的呼吸机 4 层配置、蛇伤血清、商保提示与跨省转诊建议，并附 16 市 L1/L2/L3 点亮进度与 GitHub `01-claim-city.yml` 认领入口。
3. **特种与夜间急诊红绿灯**（`SpecialtyNightView`）
   - **夜间急诊（22:00-07:00）台账**：核查全市 42 个重点院区的 24h 成人/儿科急诊、CT、检验、血库、急诊手术开放边界，揭示 5 大夜间错跑陷阱；
   - **6 类特种专科急救定点**（46 条）：小儿外科/小儿骨科/儿童气道异物 24h 支气管镜、20 组官方犬伤门诊（含 24h 与非 24h 时段区分）、抗蛇毒血清定点、急性中毒血液灌流与高压氧舱、重度烧伤、公共 AED 官方查询入口。
4. **全城 254 家机构总名录**（`DirectoryView`）
   - 覆盖合肥全部 9 大城区/功能区及四县一市（133 家医院 + 121 家社区/乡镇机构），顶部展示各区社区医院公私结构对比表，支持按区县、类别、举办性质、商保理赔层级、信息透明度与核验等级多维过滤并一键导出 **JSON / CSV**。
5. **避坑与商保政策指南**（`PolicyTrapsView`）
   - 系统解析公立医院公益二类“自负盈亏/独立核算”与托管法人切割、蜀山区 vs 包河区及各区社区医院公私体制差异、商保 3 大拒赔坑、合肥医保 5 大规则坑、120 vs 96560 非急救转运 vs 黑救护车辨别，并提供**1 分钟核查话术一键复制**与官方核验直链。
6. **临床医生视角自救科普**（`ClinicianGuideView`）
   - 儿童致命红旗征（暴发性心肌炎早期伪装、WHO 分龄呼吸增快阈值、CRT 毛细血管再充盈测试、热性惊厥红线）、急诊 4 级四区预检分诊与 15 秒汇报话术、真急救 5 大后台配套、儿科内外专科切割、可勾选的“转院救命资料包 4 件套”、知情同意 3 问及黄金 4 分钟家庭急救操作禁忌（`<1岁` / `≥1岁` 海姆立克、CPR+AED、烧烫伤“冲脱泡盖送”）。
7. **家庭专属急救备忘卡生成器**（`FamilyCardView`）
   - 输入所在区县、家庭成员情况、商保配置与门牌地址，自动匹配就近及终极兜底医院，生成可 **A4 打印（`@media print`）** 或一键复制微信保存的家庭急救备忘卡。
8. **全国前 20 重点城市与合肥医疗横向对比**（`CityBenchmarkView`）
   - 基于 2024 年各市统计/卫健公报及复旦版《中国医院综合排行榜》（2023 年度五级分档版），横向对比全国前 20 重点城市与合肥的“经济位次 vs 医疗位次剪刀差”，配备**双城直面对比器**、合肥 vs 深圳 vs 苏州追赶路径对比及高铁 2 小时跨省转诊圈与异地医保备案实操。

---

## 公开研究档案与开放数据集索引

所有调研报告与结构化数据均完整收录于 [`research/`](./research/) 目录（保持独立可查、可二次验证）：

### 调研报告
- **全城总表**：[ALL-HEFEI-HOSPITALS-MASTER.md](./research/ALL-HEFEI-HOSPITALS-MASTER.md)（254 家机构完整清单）
- **专题调研 01–12**：
  - [01 - 合肥市医疗资源与危重症救治能力深度调研清单](./research/01-hefei-critical-care-and-hospitals.md)
  - [02 - 合肥市 ECMO 与极危重症转院现状专题报告](./research/02-hefei-ecmo-and-transfer-map.md)
  - [03 - 合肥与安徽公立医院“自负盈亏、独立负责”及托管断层政策调研](./research/03-hefei-hospital-finance-and-governance.md)
  - [04 - 合肥社区医院为什么分“公立”和“民营”及 3 步自查指南](./research/04-hefei-community-hospitals-public-vs-private.md)
  - [05 - 普通家庭危重症就医避坑手册（官方核验、120 沟通与开放清单）](./research/05-emergency-decision-and-verification-guide.md)
  - [06 - 合肥各区社区医院公私结构起底与就医/报销“隐形的坑”全景研究](./research/06-district-community-models-and-hidden-traps.md)
  - [07 - 合肥市 6 大特种专科急救定点与公共急救入口指南](./research/07-hefei-specialty-emergency-points.md)
  - [08 - 合肥核心医院夜间急诊（22:00–07:00）可用性与缺口二轮攻关](./research/08-hefei-night-er-and-gaps.md)
  - [09 - 一线急诊与重症医生视角：普通家庭院前自救与急诊避坑科普手册](./research/09-clinician-perspective-public-guide.md)
  - [10a - 合肥医疗机构举办性质、统一社会信用代码与挂牌口径专项审计](./research/10a-ownership-transparency-audit.md)
  - [10b - 合肥医疗机构临床能力与夜间急诊透明度补充核查报告](./research/10b-capabilities-night-audit.md)
  - [11 - 全国前 20 重点城市与合肥医疗水平横向对比调研报告](./research/11-china-top20-cities-medical-benchmark.md)
  - [12 - 合肥医疗资源透明度深度调查长文报告](./research/12-hefei-medical-investigative-report.md)
  - [13 - 安徽省 16 地市 L1 救命网与呼吸机分层专题报告](./research/13-anhui-province-l1-network.md)
- **皖北 / 皖中 / 皖南 L1 区域调研档案**：
  - [皖北 5 市（蚌埠、阜阳、宿州、淮北、亳州）](./research/provinces/anhui-north-l1.md)
  - [皖中及东西 5 市（安庆、六安、滁州、淮南、宣城）](./research/provinces/anhui-central-l1.md)
  - [皖南 5 市（芜湖、马鞍山、铜陵、池州、黄山）](./research/provinces/anhui-south-l1.md)
- **分片区域详细档案**：
  - [蜀山区 / 政务区 / 高新区 / 经开区](./research/districts/01-shushan-gaoxin-jingkai.md)
  - [包河区 / 滨湖新区 / 瑶海区 / 新站区](./research/districts/02-baohe-yaohai-xinzhan.md)
  - [庐阳区及肥西、肥东、长丰、庐江、巢湖](./research/districts/03-luyang-and-counties.md)

### 结构化数据（`research/data/`）
- [`hospitals-master.json`](./research/data/hospitals-master.json) — 全城 254 家医院与基层机构主库
- [`hospitals-raw.json`](./research/data/hospitals-raw.json) — 52 家核心机构精确 WGS-84 坐标与能力明细
- [`night-er-status.json`](./research/data/night-er-status.json) — 42 个院区夜间急诊可用性台账
- [`specialty-emergency-points.json`](./research/data/specialty-emergency-points.json) — 6 类特种专科急救定点（46 条）
- [`audit-ownership.json`](./research/data/audit-ownership.json) & [`audit-capabilities.json`](./research/data/audit-capabilities.json) — 透明度审计与口径冲突专项数据
- [`top20-cities-medical.json`](./research/data/top20-cities-medical.json) — 全国 20 城医疗水平对比数据集
- [`research/data/anhui/`](./research/data/anhui/) — 皖北/皖中/皖南 15 地市 L1 核心救命医院原始核验数据
- `public/data/` 按需分片架构：构建时自动静态发布 `registry.json`（16 市目录）、`anhui/province-l1.json`（全省 198 家 L1 核心院区与 4 条跨省走廊）及 `anhui/cities/<cityId>.json`（16 个地级市独立分片），前端按用户点击按需异步拉取，避免一次性打包全量省域数据。

---

## 本地运行与构建

环境要求：Node.js 20+ 与 npm。

```bash
# 1. 安装依赖
npm install

# 2. 启动本地开发服务器
npm run dev

# 3. 修改 research/data/*.json 后重新编译全站数据集 (src/data/compiledData.json)
npm run compile-data

# 4. 类型检查与生产构建
npx tsc --noEmit
npm run build

# 5. 本地预览生产包
npm run preview -- --port 4173
```

---

## 参与共建与数据纠错

医疗机构的夜间急诊排班、托管合作关系、搬迁停诊与统一社会信用代码均可能动态变化。无论您是否会写代码，都欢迎通过以下方式协助完善（详见 [共建与核验规范 CONTRIBUTING.md](./CONTRIBUTING.md)）：

1. **零代码提交 Issue 表单**：前往 [ClearER Issue 模板选择页](https://github.com/hoshomanky/ClearER/issues/new/choose)，直接填写「认领新城市」「医院纠错/补充 18 位信用代码」或「夜间急诊一线实测」；
2. **使用网站内置纠错器**：在任意医院详情抽屉中点击 **「提交纠错 / 补充信息」** 生成标准 JSON，附上官方出处（国家卫健委 `zgcx.nhc.gov.cn`、医院官网公告、18 位信用代码或现场《医疗机构执业许可证》核对信息）后提交 Issue 或 Pull Request；
3. **本地校验后提 PR**：修改 `research/data/` 后运行 `npm run compile-data && npm run validate-data && npm run build`，仓库 CI 会自动校验数据与构建。

---

## 开源协议

- **网站应用源码（`src/`、`scripts/` 及工程配置文件）**：采用 [MIT License](./LICENSE) 开源。
- **调研报告与结构化医疗数据（`research/` 目录）**：采用 **CC BY 4.0（知识共享 署名 4.0 国际许可协议）** 公开共享，欢迎在保留署名的前提下自由传播、引用与公益二次开发。

---

## 重要医学与法律免责声明

1. **非医疗诊断工具**：本项目整理的信息与院前科普仅用于公众信息透明化与应急参考，**不能替代执业医师的现场评估、诊断与治疗方案**。任何危及生命的突发急症，请第一时间拨打 **120** 急救电话。
2. **客观事实声明**：所有机构属性、急救能力与风险标注均依据调研基准日（2026 年 12 月）可公开检索的政府公报、卫健/民政登记、医院官网及权威媒体报道整理。标注为「信息不透明 · 存在风险」或「存在口径不一致」的条目，仅客观反映公开网络渠道缺失关键法定资质或存在公开表述冲突的事实状态，不构成对任何机构的主观评价或名誉贬损。实际救治床位、夜间排班及血清/药物库存动态变化，急诊前往前仍建议与接诊医院或 120 调度实时确认。
