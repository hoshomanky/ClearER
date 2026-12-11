/**
 * 全国前 20 重点城市与合肥医疗水平横向对比数据模块
 * 忠实源自 research/data/top20-cities-medical.json 与 research/11-china-top20-cities-medical-benchmark.md
 * 严格禁止使用 em-dash 或带空格 en-dash
 */

export type CityTier = 'national_peak' | 'regional_hub' | 'economic_catchup';

export interface CitySourceRef {
  label: string;
  url: string;
}

export interface CityBenchmarkItem {
  id: string;
  name: string;
  tier: CityTier;
  gdp2024BillionRmb: number;
  gdpRank2024: number;
  populationWan: number;
  statsYear: string;
  tertiaryGradeAHospitals: number | null;
  tertiaryHospitalsNote: string;
  fudanTop100Count: number;
  fudanTop100BestRank: string;
  fudanTop100Hospitals: string[];
  nationalMedicalCenters: string[];
  nationalRegionalCentersCount: number;
  physiciansPer1000: number | null;
  bedsPer1000: number;
  pediatricPeakSummary: string;
  medicalSchools: string[];
  hefeiComparisonTakeaway: string;
  sources: CitySourceRef[];
}

export interface HefeiRankingsSummary {
  gdp2024BillionRmb: number;
  gdpRankNationwide: number;
  gdpRankInSample: number;
  populationWan: number;
  fudanTop100Count: number;
  fudanTop100RankInSample: number;
  fudanTop100CountTieNote: string;
  physiciansPer1000: number;
  physiciansPer1000RankInSample: number;
  physiciansPer1000SampleSize: number;
  physiciansPer1000Note: string;
  bedsPer1000: number;
  bedsPer1000RankInSample: number;
  bedsPer1000SampleSize: number;
  nationalMedicalCentersCount: number;
  nationalMedicalCentersCitiesCount: number;
  nationalRegionalCentersCount: number;
  nationalRegionalCentersRankInSample: number;
  tertiaryGradeAHospitals: number | null;
  tertiaryGradeANote: string;
  scissorsGapSummary: string;
}

export interface HefeiBenchmarkInsight {
  id: string;
  title: string;
  metricBadge: string;
  detail: string;
}

export interface CatchupPathItem {
  city: string;
  gdpRankLabel: string;
  populationLabel: string;
  fudanTop100Summary: string;
  physiciansAndBeds: string;
  strategyName: string;
  strategyDetail: string;
  advantagesAndGaps: string;
}

export interface ReferralCorridorCity {
  city: string;
  railTimeFromHefei: string;
  topHospitals: string[];
  strongestSpecialties: string;
  whenToRefer: string;
  localBridgeNote?: string;
}

export const CITY_TIER_LABELS: Record<CityTier, string> = {
  national_peak: '国家医疗高地',
  regional_hub: '大区医疗中心',
  economic_catchup: '强经济追赶型',
};

export const FUDAN_EDITION =
  '2023年度（2024年11月16日发布，首次实行A++++至A五级分档，为当前最新公开正式版）';

export const HEFEI_RANKINGS_SUMMARY: HefeiRankingsSummary = {
  gdp2024BillionRmb: 13507.69,
  gdpRankNationwide: 19,
  gdpRankInSample: 19,
  populationWan: 1000.2,
  fudanTop100Count: 2,
  fudanTop100RankInSample: 15,
  fudanTop100CountTieNote:
    '在20城样本中，合肥（2家A+）与郑州（2家：A++++/A）、福州（2家：A++/A）、济南（2家：A+++/A++）同为2家并列数量第12位；按入围医院最高等级分档排序列第15位，高于深圳(1家A)、苏州(1家A++)、青岛(1家A++)、宁波(0家)、无锡(0家)。',
  physiciansPer1000: 3.65,
  physiciansPer1000RankInSample: 18,
  physiciansPer1000SampleSize: 19,
  physiciansPer1000Note:
    '深圳2024年期末执业医师数未单列置null；在有公开数据的19城中合肥排第18位（倒数第2，仅高于3190万人口的重庆3.41人）。',
  bedsPer1000: 7.66,
  bedsPer1000RankInSample: 10,
  bedsPer1000SampleSize: 20,
  nationalMedicalCentersCount: 0,
  nationalMedicalCentersCitiesCount: 7,
  nationalRegionalCentersCount: 5,
  nationalRegionalCentersRankInSample: 2,
  tertiaryGradeAHospitals: null,
  tertiaryGradeANote:
    '2024年合肥市统计公报未单列三甲医院总家数（本地hospitals-master.json收录多院区共36个三甲院区、约18家独立法人三甲主体）；20城中仅成都(55)、广州(48)、深圳(33)、武汉(30)、济南(30)、苏州(16)、无锡(11)、宁波(10)等8城有明确官方单列三甲数。',
  scissorsGapSummary:
    '合肥医疗呈现典型的“床位硬件追赶快（7.66张/千人居20城第10）、但执业医师密度低（3.65人/千人居19城第18）且缺少A++及以上顶尖高峰医院”的剪刀差结构；同时依靠5个国家区域医疗中心（20城第2，仅次于郑州7个）加速补齐专科短板。',
};

import top20Json from '../../research/data/top20-cities-medical.json';

export const TOP20_CITIES_BENCHMARK: CityBenchmarkItem[] =
  top20Json.cities as CityBenchmarkItem[];

export const HEFEI_BENCHMARK_INSIGHTS: HefeiBenchmarkInsight[] = [
  {
    id: 'late-medical-foundation',
    title: '1. 城市大发展与医学院校历史积淀存在时间差',
    metricBadge: '中科大生医部 2017 年末组建',
    detail:
      '北京、上海、广州、成都、武汉、长沙、济南均有百年医学院校传承；合肥 1952 年才成为省会，长期主要依托安医大与安中医两所省属医科高校，中国科大生命科学与医学部直到 2017 年底才通过校院合并托管省立医院正式组建，学术型名医梯队尚处 10-20 年培育期。',
  },
  {
    id: 'population-dilution',
    title: '2. 千万人口快速扩容显著稀释千人医师密度',
    metricBadge: '千人医师 3.65 人（19 城第 18）',
    detail:
      '2024 年末合肥常住人口突破 1000.2 万人。新院区基建使合肥千人床位迅速追至 7.66 张（20 城第 10 位），但高年资执业医师培养周期长达 8-10 年，医师密度 3.65 人/千人明显低于济南（5.36）、郑州（4.58）、长沙（4.25）及青岛（4.29）。',
  },
  {
    id: 'missing-super-peak',
    title: '3. 省内强单核集聚但缺国家医学中心与前 60 强超级专科',
    metricBadge: 'A++ 及以上医院 0 家',
    detail:
      '中科大附一院（A+）与安医大一附院（A+）承担全省危重症兜底，使合肥百强数优于深圳、苏州、宁波、无锡；但全国前 60 强（A++++/A+++/A++）与国家医学中心主体均为空白，极端疑难罕见病临床研究厚度与北京、上海、杭州仍有差距。',
  },
  {
    id: 'extreme-concentration',
    title: '4. 儿童 ECMO 与 PICU 高度集中于极少数院区，分院扩建易生错配',
    metricBadge: '儿童 ECMO 集中于 3 个核心体系',
    detail:
      '虽多院区与托管分院数量快速增加，但儿童 ECMO 与成熟 PICU 仍高度集中在安徽省儿童医院（望江路/深圳路）、安医大一附院绩溪路本部与中科大附一院总院，分院夜间与危重症断层放大了市民就医焦虑。',
  },
];

export const CATCHUP_PATH_COMPARISON: CatchupPathItem[] = [
  {
    city: '合肥',
    gdpRankLabel: 'GDP 第 19（13507.69 亿）',
    populationLabel: '1000.2 万人',
    fudanTop100Summary: '2 家（双 A+：中科大附一院、安医大一附院）',
    physiciansAndBeds: '千人医师 3.65 人 / 床位 7.66 张',
    strategyName: '省会双高校 + 5 家国家区域医疗中心强输入',
    strategyDetail:
      '中科大赋能省立 + 安医大体系稳住基本盘，同时密集引入复旦儿科、上海六院、仁济、曙光、北京安贞共建 5 个国家区域医疗中心（20 城第 2）。',
    advantagesAndGaps:
      '国家级输入平台与床位厚度领先深圳与苏州；短板是千人医师密度最低，且本土尚未突破 A++ 级高峰。',
  },
  {
    city: '深圳',
    gdpRankLabel: 'GDP 第 3（36801.87 亿）',
    populationLabel: '1798.95 万人',
    fudanTop100Summary: '1 家（A：深圳市人民医院）',
    physiciansAndBeds: '医师未单列 / 床位 4.42 张（20 城最低）',
    strategyName: '巨额财政三名工程 + 整建制引入国家队',
    strategyDetail:
      '依托强劲财政推进“三名工程”，整建制引入中国医科院肿瘤医院、阜外医院建设 2 个国家区域医疗中心，并引进港大、中大、南方科大新建医学院。',
    advantagesAndGaps:
      '三甲数量已扩至 33 家、经费与硬件极强；但庞大年轻人口使千人床位仅 4.42 张，复旦百强总量仍少于合肥。',
  },
  {
    city: '苏州',
    gdpRankLabel: 'GDP 第 6（26727.00 亿）',
    populationLabel: '1298.7 万人',
    fudanTop100Summary: '1 家（A++：苏州大学附属第一医院）',
    physiciansAndBeds: '千人医师 3.70 人 / 床位 7.10 张',
    strategyName: '原生强专科 + 县域三甲全覆盖 + 借力上海半小时圈',
    strategyDetail:
      '以苏大附一院（A++，血液科全国顶尖）为核心，16 家三甲实现全部县级市综合医院全覆盖，同时引入西苑医院建设 1 个国家区域医疗中心。',
    advantagesAndGaps:
      '拥有 A++ 综合医院且县域均衡度极高；但千人医师（3.70）与合肥接近且偏紧，复杂重疾高频赴上海就诊。',
  },
];

export const REFERRAL_CORRIDOR_CITIES: ReferralCorridorCity[] = [
  {
    city: '南京',
    railTimeFromHefei: '高铁约 50 分钟',
    topHospitals: [
      '江苏省人民医院（A+++）',
      '南京鼓楼医院（A+++）',
      '东部战区总医院（A++）',
      '南京医科大学附属儿童医院（国家儿童区域医疗中心）',
    ],
    strongestSpecialties: '肾脏病（东部战区总医院）、骨科与风湿免疫（鼓楼医院）、儿科危重症、心血管与消化内科',
    whenToRefer: '需要高时效往返复诊、肾脏风湿疑难诊治或苏皖近距离儿科协同会诊时效率最高。',
  },
  {
    city: '上海',
    railTimeFromHefei: '高铁约 1.5-2 小时',
    topHospitals: [
      '上海瑞金 / 仁济 / 复旦中山 / 复旦华山（4 家 A++++）',
      '复旦大学附属儿科医院（A+++，国家儿童医学中心）',
      '上海儿童医学中心（A，国家儿童医学中心）',
      '上海市第六人民医院（A+++）/ 复旦附属肿瘤医院（A+++）',
    ],
    strongestSpecialties: '全国最密集国家医学中心：儿童复杂先心与罕见病、恶性肿瘤 MDT、神经外科、骨科与心肺移植',
    whenToRefer: '极低龄儿童罕见危重症、复杂恶性肿瘤规范手术/临床试验及大型骨科翻修；是合肥跨省首推目的地。',
    localBridgeNote:
      '复旦儿科、上海六院、上海仁济、上海曙光均已在合肥共建国家区域医疗中心，可先在本地院区评估沪上派驻专家，再衔接赴沪绿色通道。',
  },
  {
    city: '杭州',
    railTimeFromHefei: '高铁约 1.5-2 小时',
    topHospitals: [
      '浙江大学医学院附属第一医院（A++++）',
      '浙江大学医学院附属第二医院（A++++）',
      '浙江大学医学院附属儿童医院（A+）',
      '浙江大学医学院附属邵逸夫医院（A++）',
    ],
    strongestSpecialties: '传染病与终末期肝病/肝移植（浙大一院）、创伤与心脏介入（浙大二院）、儿童 ECMO 与微创外科（浙大儿院）',
    whenToRefer: '肝肾器官移植评估、重症感染与儿童疑难微创手术。',
  },
  {
    city: '武汉',
    railTimeFromHefei: '高铁约 1.5-2 小时',
    topHospitals: [
      '华中科大同济医院（A++++）',
      '华中科大协和医院（A++++）',
      '武汉大学人民医院 / 中南医院（A++）',
      '武汉大学口腔医院（A）',
    ],
    strongestSpecialties: '重大公共卫生与重症救治、血液病、心血管外科与大器官移植、口腔颌面外科',
    whenToRefer: '血液系统疑难恶性肿瘤、复杂心外科及华中方向就近跨省转诊。',
  },
  {
    city: '北京',
    railTimeFromHefei: '高铁约 3.5-4.5 小时',
    topHospitals: [
      '北京协和医院 / 解放军总医院 / 北大一院 / 北医三院（4 家 A++++）',
      '中国医科院阜外医院（A+++）/ 医科院肿瘤医院（A+++）',
      '北京儿童医院（A+++）/ 北京天坛医院（A+++）',
      '北京积水潭医院（A++）',
    ],
    strongestSpecialties: '12 家国家医学中心坐镇：全国罕见病疑难确诊、顶尖心血管/神外/骨肿瘤手术与权威病理会诊',
    whenToRefer: '各地久治不愈的罕见疑难病终极诊断、顶尖专科会诊与前沿临床试验入组。',
  },
];

export const CROSS_PROVINCE_REFERRAL_TIPS: string[] = [
  '1. 先备案后结算：赴外省住院前，通过“国家医保服务平台” APP 或微信小程序“安徽医保公共服务”在线办理跨省异地就医备案（经规范转诊的报销比例明显高于自主临时外出就医）。',
  '2. 急诊抢救免事先备案：在外省因危及生命的突发急症就近急诊抢救住院的，按规则视同已备案，保留急诊抢救证明即可按规定联网或回肥报销，严禁因跑备案延误抢救。',
  '3. 认准跨省直接结算定点：出院时凭身份证或电子医保码在开通跨省直接结算的三甲医院直接结算（执行就医地医保目录、合肥参保地起付线与报销比例）。',
  '4. 商业医疗险同步报备：外省公立三甲普通部住院同样符合常规百万医疗险“二级及以上公立医院普通部”条件（特需部、国际医疗部与 VIP 病房除外），住院前建议联系保险公司电话报备留痕。',
];
