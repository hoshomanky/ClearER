# 合肥市医疗机构临床能力（ECMO/PICU/24h急诊）与夜间急诊透明度补充核查报告

> 核查日期：2026-12-10
> 核查原则：凡可通过医院官网、卫健/高校官方平台及权威新闻（人民网、中新网、新浪安徽等）确凿印证者，更新为明确 `true` / `false`；凡分院区边界不清、官网未公示夜间 `22:00-07:00` 排班或第三方口径与官方公告冲突者，**严禁猜测**，统一标示 `opaque_risk`（信息不透明·存在风险）或 `discrepancy_warning`（存在口径不一致）。

## 一、核心核查汇总

- **13 项 `unknown` 临床能力核查**：已攻克消缺 **8 家**（其中 7 家确认成人 ECMO 或 24h 急诊边界，1 家查实全院区停诊改造），其余 **5 家**仍因分院区或专科边界未公开披露而保留 `unknown` 并明确标红警示。
- **16 家 `needs_phone_check` 夜间急诊（22:00-07:00）院区核查**：发现 **1 起重大停诊变更**（合肥市三院望江路院区 2026-07-17 起全面停诊升级改造，业务分流至上海路院区）、**2 处口径冲突**（市一院淮河路本部儿科急诊冲突、金色童年儿童医院第三方“24小时”与官网缺失冲突），以及 **13 家**仍缺失 22:00-07:00 独立儿科或夜间专科接诊公示，全部标为 `opaque_risk` 或 `discrepancy_warning`。
- **风险与不透明去重总计**：13 + 16 合计覆盖 **24 家独立院区/机构**，其中 **3 家**临床能力核验透明（`transparent_verified`：`cf-ustc-north`、`fx-rmyy-ayfy-south`、`ahzy1f-meishan`），**21 家**因关键能力或夜间急诊信息公开缺失/冲突而被标示 `opaque_risk` 或 `discrepancy_warning`（注：`ch-ayfy` 成人 ECMO 已确凿核实，但其夜间儿科急诊仍属 `opaque_risk`）。

---

## 二、13 项 `unknown` ECMO / PICU / 24h 急诊边界核查明细

| 机构 ID | 机构名称 | 原未知项 | 核查结论与更新值 | 透明度标记 | 核查依据与风险提示 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `cf-ustc-north` | 中国科学技术大学附属第一医院（北区） | `ecmoAdult` | `ecmoAdult: true`；同步修正 `pediatricEr24h: true` | `transparent_verified` | 人民网报道北区急诊重症医学科成功实施 VV-ECMO 救治重症肺炎 ARDS 患者；官网及新浪安徽确认北区门诊 2 楼 5 区已开设 24 小时儿科急诊。 |
| `bh-ustc-infection` | 中科大附一院感染病院（合肥市传染病医院） | `ecmoAdult` | `ecmoAdult: true`（仅限传染病重症 ICU） | `opaque_risk` | 官网及中科大资料证实感染病院 ICU 按国家定点医院规范配置 ECMO；但官网未明确公示夜间发热门诊/传染病急诊 22:00-07:00 接诊规则。 |
| `fx-rmyy-ayfy-south` | 肥西县人民医院（安医大一附院南区） | `ecmoAdult` | `ecmoAdult: true` | `transparent_verified` | 安医大一附院官网（2024-01、2025-05、2026-03）多次公开报道南区重症医学科三病区成功实施 VA-ECMO/ECPR 及 ECMO 辅助取栓。 |
| `hfsy-huaihe-luyang` | 合肥市第一人民医院（淮河路院区） | `ecmoAdult` | `ecmoAdult: true`；`pediatricEr24h: unknown` | `discrepancy_warning` | 人民网报道本部急危重症医学部常规开展 VA-ECMO 救治心梗与暴发性心肌炎；但官网称儿科重点资源与夜专家门诊在滨湖院区，与原表 `pediatricEr24h=true` 口径冲突。 |
| `bh-hfsy-wangjiang` | 合肥市第三人民医院（望江路院区） | `ecmoAdult` | `ecmoAdult: false`、`adultEr24h: false`、`pediatricEr24h: false` | `discrepancy_warning` | **重大停诊**：市三院官网 2026-07-17 公告望江路院区升级改造期间停诊所有医疗服务，业务分流至上海路院区，原名录仍标 24h 急诊存在误导风险。 |
| `ahzy1f-meishan` | 安徽中医药大学第一附属医院（安徽省中医院） | `ecmoAdult` | `ecmoAdult: true` | `transparent_verified` | 安徽中医药大学及第一附属医院官网明确重症医学科（内科 ICU）常规开展 ECMO（体外膜肺氧合）技术；儿童极危重仍须就近去安医大一附院本部或省儿童医院。 |
| `ch-ayfy` | 安徽医科大学附属巢湖医院 | `ecmoAdult` | `ecmoAdult: true`（夜间儿科仍未知） | `transparent_verified`（能力）；夜间表为 `opaque_risk` | 人民网公开报道该院（安医大第四附属医院）急诊科与重症医学科成功实施 ECMO 救治重度 ARDS 患者；但官网未公示 22:00-07:00 儿科急诊独立值班。 |
| `gaoxin-cardio` | 合肥高新心血管病医院 | `adultEr24h` | `adultEr24h: false`（非全科成人急诊） | `opaque_risk` | 民营三级心血管专科医院，不接收综合外伤与全科急诊；虽宣传“夹层不过夜”绿色通道，但官网未公开 22:00-07:00 夜间急诊与导管室全天候值守规则，且多址混用。 |
| `bhxq-hfsy-binhu` | 合肥市第一人民医院（滨湖院区） | `ecmoPediatric`, `picu` | 维持 `unknown` | `opaque_risk` | 官网明确滨湖院区设儿科病区、新生儿病区（NICU）及成人 ICU（含成人 ECPR），但未公开披露是否设独立 PICU 或开展儿童 ECMO，危重患儿存在误送转院风险。 |
| `ay2f-furong` | 安徽医科大学第二附属医院（芙蓉路院区） | `ecmoPediatric` | 维持 `unknown` | `opaque_risk` | 中新网等证实该院设 PICU 与成人 ECMO/ECPR，但官网与省级 ECMO 调研均未见独立常规开展低龄儿童 ECMO 的明确公开案例。 |
| `ayfy-gaoxin` | 安徽医科大学第一附属医院 高新院区 | `ecmoPediatric` | 维持 `unknown` | `opaque_risk` | 安医大一附院全院确有儿童 VA-ECMO 成功案例（2022-02 救治 2 岁烧伤患儿），但官网未明确区分独立 PICU 与儿童 ECMO 究竟常驻高新院区还是集中于绩溪路本部。 |
| `yh-hfey-heping` | 合肥市第二人民医院（和平路院区） | `ecmoAdult` | 维持 `unknown` | `opaque_risk` | 学术文献与省级调研证实市二院具备成人 ECMO/ECPR 能力，但官网与报道未明确披露 ECMO 设备与团队常驻和平路老院区还是广德路新院区。 |
| `jinse-tongnian` | 合肥金色童年儿童医院 | `picu`, `pediatricEr24h` | 维持 `unknown` | `discrepancy_warning` | 第三方网页标注“24小时”营业，但官网仅在综合内科下提及重症监护病房，缺失独立 PICU 资质床位数与 22:00-07:00 夜间急诊值班表，存在严重口径矛盾。 |

---

## 三、16 家 `needs_phone_check` 夜间急诊（22:00-07:00）院区核查明细

| 夜间 ID | 对应主表 ID | 院区名称 | 更新夜间状态 | 成人 / 儿童 24h | 透明度标记 | 核查发现与风险说明 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `ahch-sanlian` | `ahch-sanlian` | 安徽省儿童医院（三里庵院区/西区） | `needs_phone_check` | `false` / `needs_phone_check` | `opaque_risk` | 官网仅见常规日间门诊信息，未公示淠河路 14 号院区 22:00-07:00 儿科急诊及夜间 CT/检验，且网络常与市妇幼西区混淆。 |
| `hfsy-huaihe` | `hfsy-huaihe-luyang` | 合肥市第一人民医院（淮河路院区/本部） | `confirmed_24h_adult_only` | `true` / `needs_phone_check` | `discrepancy_warning` | 成人 24h 急诊明确，但官网明确儿科重点与夜专家门诊在滨湖院区，未公示本部深夜儿科独立值班（修正原能力表口径冲突）。 |
| `hfsy-shushan` | `hfsy-shushan` | 合肥市第一人民医院（蜀山分院） | `needs_phone_check` | `needs_phone_check` / `needs_phone_check` | `opaque_risk` | 官网仅公开长江西路 974 号地址与电话 0551-62182803，未公开任何 22:00-07:00 急诊及医技值守信息。 |
| `hfsanyuan-wangjiang` | `bh-hfsy-wangjiang` | 合肥市第三人民医院（望江路院区） | `confirmed_closed_at_night` | `false` / `false` | `discrepancy_warning` | **2026-07-17 官网公告停诊所有医疗服务**（升级改造），急诊业务全部迁至上海路院区，旧地图仍误标 24h 急诊。 |
| `hfsanyuan-shanghai` | `bh-hfsy-shanghai` | 合肥市第三人民医院（上海路院区） | `confirmed_24h_adult_only` | `true` / `needs_phone_check` | `opaque_risk` | 承接全部分流，24h 成人急诊（0551-68998120）明确；但官网未公示 22:00-07:00 儿科急诊独立值班规则。 |
| `hffy-west` | `hffy-west` | 安徽省妇女儿童医学中心（西区） | `confirmed_24h_specialty` | `false` / `needs_phone_check` | `opaque_risk` | 公开西区急诊电话 0551-62160159（妇产绿色通道 24h 开放），但官网明确提醒夜间儿科急诊随季节调整且未明示夜间 CT 可用性。 |
| `hffy-binhu` | `bhxq-hffy-binhu` | 安徽省妇女儿童医学中心（南区/滨湖院区） | `confirmed_24h_specialty` | `false` / `needs_phone_check` | `opaque_risk` | 已启用南区住院部及急诊热线 0551-68116199，但官网未公开说明 22:00 后普通大龄儿童内外科急诊及夜间 CT 是否全覆盖。 |
| `ahs2y-dangshan` | `yh-ahs2y-dangshan` | 安徽省第二人民医院（砀山路主院区） | `confirmed_24h_full` | `true` / `needs_phone_check` | `opaque_risk` | 24h 急救医学中心（0551-64286009）与 24h 眼科急诊明确，但官网未公开 22:00-07:00 儿科急诊排班。 |
| `ahs2y-huangshan` | `ahs2y-huangshan` | 安徽省第二人民医院 黄山路院区（南区） | `needs_phone_check` | `needs_phone_check` / `false` | `opaque_risk` | 公开资料示黄山路 199 号以体检为主，主体 24h 急救设于砀山路主院区；官网未明确公布南区夜间是否停诊急诊，易跑空。 |
| `ahzxy-shihe` | `ahzxy-shihe` | 安徽省中西医结合医院（史河路） | `confirmed_24h_full` | `true` / `needs_phone_check` | `opaque_risk` | 24h 急诊开放，但官网未公开披露 22:00-07:00 儿科急诊独立值守与夜间血库保障清单。 |
| `cas-cancer-yangqiao` | `cas-cancer-yangqiao` | 中国科学院合肥肿瘤医院 | `confirmed_24h_specialty` | `true` / `needs_phone_check` | `opaque_risk` | 中科院官网证实设急诊医学中心（含儿科亚专科），但未公开 22:00-07:00 儿科急诊与夜间影像/血库/手术独立接诊边界。 |
| `boe-hospital` | `xz-boe-hospital` | 合肥京东方医院 | `confirmed_24h_full` | `true` / `needs_phone_check` | `opaque_risk` | 官网明确急诊科与急诊骨科 7x24 小时开诊（0551-66981666），但未公示妇儿中心儿科 22:00-07:00 夜间急诊排班。 |
| `jinse-tongnian` | `jinse-tongnian` | 合肥金色童年儿童医院 | `needs_phone_check` | `false` / `needs_phone_check` | `discrepancy_warning` | 第三方平台标“24小时”，但官网无夜间急诊排班、无夜间 CT 公示、无独立 PICU 资质说明。 |
| `gaoxin-cardio` | `gaoxin-cardio` | 合肥高新心血管病医院 | `needs_phone_check` | `false` / `false` | `opaque_risk` | 官网未公开 22:00-07:00 急诊及导管室全天候值守规则，第三方平台营业时间仅标 08:00-17:00 且地址混杂。 |
| `changfeng-rmyy` | `cf-rmyy` | 长丰县人民医院 | `confirmed_24h_full` | `true` / `needs_phone_check` | `opaque_risk` | 官网确认急诊科 24h 值班制，但未公开 22:00-07:00 儿科独立夜班及血库明细（南部夜间儿科急重症建议直奔中科大附一院北区）。 |
| `chaohu-ayfy` | `ch-ayfy` | 安徽医科大学附属巢湖医院 | `confirmed_24h_full` | `true` / `needs_phone_check` | `opaque_risk` | 人民网确认急诊科及 EICU 24h 运行（含成人 ECMO），但官网未公开 22:00-07:00 儿科急诊独立值班与血库明细。 |
