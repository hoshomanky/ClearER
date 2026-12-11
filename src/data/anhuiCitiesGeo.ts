export type AnhuiCityGeoId =
  | 'hefei'
  | 'wuhu'
  | 'bengbu'
  | 'huainan'
  | 'maanshan'
  | 'huaibei'
  | 'tongling'
  | 'anqing'
  | 'huangshan'
  | 'chuzhou'
  | 'fuyang'
  | 'suzhou_ah'
  | 'luan'
  | 'bozhou'
  | 'chizhou'
  | 'xuancheng';

export interface AnhuiCityGeoProperties {
  cityId: AnhuiCityGeoId;
  name: string;
  region: '皖中' | '皖北' | '皖南' | '皖东' | '皖西';
  centroid: [number, number]; // [lat, lng]
  defaultZoom: number;
}

export interface CrossProvinceTargetAnchor {
  id: 'nanjing' | 'hangzhou' | 'xuzhou' | 'wuhan';
  name: string;
  province: string;
  lat: number;
  lng: number;
  highlightText: string;
}

export interface CrossProvinceCorridorGeo {
  id: string;
  title: string;
  targetId: CrossProvinceTargetAnchor['id'];
  targetName: string;
  sourceCityIds: AnhuiCityGeoId[];
  travelTimeLabel: string;
  color: string;
  segments: Array<[[number, number], [number, number]]>;
}

export const ANHUI_PROVINCE_CENTER: [number, number] = [31.82, 117.25];
export const ANHUI_DEFAULT_ZOOM = 7;

export const CLAIM_CITY_ISSUE_URL =
  'https://github.com/hoshomanky/ClearER/issues/new?template=01-claim-city.yml';

export const ANHUI_CITY_CENTROIDS: Record<
  AnhuiCityGeoId,
  { name: string; lat: number; lng: number; zoom: number }
> = {
  hefei: { name: '合肥市', lat: 31.82, lng: 117.227, zoom: 10 },
  wuhu: { name: '芜湖市', lat: 31.352, lng: 118.433, zoom: 10 },
  bengbu: { name: '蚌埠市', lat: 32.916, lng: 117.389, zoom: 10 },
  huainan: { name: '淮南市', lat: 32.625, lng: 116.999, zoom: 10 },
  maanshan: { name: '马鞍山市', lat: 31.67, lng: 118.506, zoom: 10 },
  huaibei: { name: '淮北市', lat: 33.956, lng: 116.798, zoom: 10 },
  tongling: { name: '铜陵市', lat: 30.944, lng: 117.812, zoom: 10 },
  anqing: { name: '安庆市', lat: 30.543, lng: 117.063, zoom: 9 },
  huangshan: { name: '黄山市', lat: 29.715, lng: 118.337, zoom: 9 },
  chuzhou: { name: '滁州市', lat: 32.255, lng: 118.333, zoom: 9 },
  fuyang: { name: '阜阳市', lat: 32.89, lng: 115.814, zoom: 10 },
  suzhou_ah: { name: '宿州市', lat: 33.646, lng: 116.964, zoom: 9 },
  luan: { name: '六安市', lat: 31.735, lng: 116.519, zoom: 9 },
  bozhou: { name: '亳州市', lat: 33.844, lng: 115.778, zoom: 10 },
  chizhou: { name: '池州市', lat: 30.664, lng: 117.491, zoom: 10 },
  xuancheng: { name: '宣城市', lat: 30.94, lng: 118.758, zoom: 9 },
};

export const CROSS_PROVINCE_ANCHORS: CrossProvinceTargetAnchor[] = [
  {
    id: 'nanjing',
    name: '南京（跨省枢纽）',
    province: '江苏省',
    lat: 32.0603,
    lng: 118.7969,
    highlightText: '滁州 18 分钟 / 马鞍山 30 分钟 / 芜湖 40 分钟高铁直达',
  },
  {
    id: 'hangzhou',
    name: '杭州（跨省枢纽）',
    province: '浙江省',
    lat: 30.2741,
    lng: 120.1551,
    highlightText: '黄山与宣城南部高铁约 1-1.5 小时直达浙大一/二/儿院',
  },
  {
    id: 'xuzhou',
    name: '徐州（跨省枢纽）',
    province: '江苏省',
    lat: 34.2044,
    lng: 117.2858,
    highlightText: '宿州、淮北北部县区 20-35 分钟直达徐医附院/徐州儿童医院',
  },
  {
    id: 'wuhan',
    name: '武汉（跨省枢纽）',
    province: '湖北省',
    lat: 30.5928,
    lng: 114.3055,
    highlightText: '安庆西部及六安金寨方向约 1-1.5 小时对接同济/协和',
  },
];

export const CROSS_PROVINCE_CORRIDORS_GEO: CrossProvinceCorridorGeo[] = [
  {
    id: 'corridor-nanjing',
    title: '皖东 → 南京走廊',
    targetId: 'nanjing',
    targetName: '南京',
    sourceCityIds: ['chuzhou', 'maanshan', 'wuhu', 'xuancheng'],
    travelTimeLabel: '18-45 分钟高铁圈',
    color: '#0B5D6B',
    segments: [
      [
        [32.255, 118.333],
        [32.0603, 118.7969],
      ],
      [
        [31.67, 118.506],
        [32.0603, 118.7969],
      ],
      [
        [31.352, 118.433],
        [32.0603, 118.7969],
      ],
    ],
  },
  {
    id: 'corridor-hangzhou',
    title: '皖南 → 杭州走廊',
    targetId: 'hangzhou',
    targetName: '杭州',
    sourceCityIds: ['huangshan', 'xuancheng'],
    travelTimeLabel: '1-1.5 小时高铁圈',
    color: '#0F766E',
    segments: [
      [
        [29.715, 118.337],
        [30.2741, 120.1551],
      ],
      [
        [30.94, 118.758],
        [30.2741, 120.1551],
      ],
    ],
  },
  {
    id: 'corridor-xuzhou',
    title: '皖北 → 徐州走廊',
    targetId: 'xuzhou',
    targetName: '徐州',
    sourceCityIds: ['suzhou_ah', 'huaibei'],
    travelTimeLabel: '20-40 分钟高铁圈',
    color: '#B45309',
    segments: [
      [
        [33.646, 116.964],
        [34.2044, 117.2858],
      ],
      [
        [33.956, 116.798],
        [34.2044, 117.2858],
      ],
    ],
  },
  {
    id: 'corridor-wuhan',
    title: '大别山/皖西 → 武汉走廊',
    targetId: 'wuhan',
    targetName: '武汉',
    sourceCityIds: ['anqing', 'luan'],
    travelTimeLabel: '1-1.5 小时高铁圈',
    color: '#C81E1E',
    segments: [
      [
        [30.543, 117.063],
        [30.5928, 114.3055],
      ],
      [
        [31.735, 116.519],
        [30.5928, 114.3055],
      ],
    ],
  },
];

export const ANHUI_CITIES_GEOJSON: GeoJSON.FeatureCollection<
  GeoJSON.Polygon,
  AnhuiCityGeoProperties
> = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      properties: {
        cityId: 'bozhou',
        name: '亳州市',
        region: '皖北',
        centroid: [33.844, 115.778],
        defaultZoom: 10,
      },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [115.56, 33.98],
            [116.12, 34.08],
            [116.56, 33.92],
            [116.74, 33.48],
            [116.78, 32.95],
            [116.32, 32.88],
            [116.05, 33.15],
            [115.86, 33.52],
            [115.56, 33.98],
          ],
        ],
      },
    },
    {
      type: 'Feature',
      properties: {
        cityId: 'huaibei',
        name: '淮北市',
        region: '皖北',
        centroid: [33.956, 116.798],
        defaultZoom: 10,
      },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [116.42, 34.08],
            [116.95, 34.08],
            [117.05, 33.65],
            [116.82, 33.28],
            [116.48, 33.42],
            [116.42, 34.08],
          ],
        ],
      },
    },
    {
      type: 'Feature',
      properties: {
        cityId: 'suzhou_ah',
        name: '宿州市',
        region: '皖北',
        centroid: [33.646, 116.964],
        defaultZoom: 9,
      },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [116.16, 34.55],
            [116.88, 34.62],
            [117.28, 34.18],
            [117.95, 33.85],
            [118.14, 33.35],
            [117.55, 33.16],
            [116.85, 33.25],
            [117.05, 33.65],
            [116.95, 34.08],
            [116.42, 34.08],
            [116.16, 34.55],
          ],
        ],
      },
    },
    {
      type: 'Feature',
      properties: {
        cityId: 'fuyang',
        name: '阜阳市',
        region: '皖北',
        centroid: [32.89, 115.814],
        defaultZoom: 10,
      },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [114.9, 33.42],
            [115.65, 33.58],
            [116.05, 33.15],
            [116.52, 32.86],
            [116.38, 32.45],
            [115.55, 32.42],
            [114.96, 32.78],
            [114.9, 33.42],
          ],
        ],
      },
    },
    {
      type: 'Feature',
      properties: {
        cityId: 'bengbu',
        name: '蚌埠市',
        region: '皖北',
        centroid: [32.916, 117.389],
        defaultZoom: 10,
      },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [116.76, 33.25],
            [117.55, 33.32],
            [118.02, 33.18],
            [117.98, 32.8],
            [117.25, 32.72],
            [116.78, 32.88],
            [116.76, 33.25],
          ],
        ],
      },
    },
    {
      type: 'Feature',
      properties: {
        cityId: 'huainan',
        name: '淮南市',
        region: '皖中',
        centroid: [32.625, 116.999],
        defaultZoom: 10,
      },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [116.38, 32.86],
            [116.78, 32.88],
            [117.25, 32.72],
            [117.18, 32.25],
            [116.82, 31.95],
            [116.45, 32.22],
            [116.38, 32.86],
          ],
        ],
      },
    },
    {
      type: 'Feature',
      properties: {
        cityId: 'chuzhou',
        name: '滁州市',
        region: '皖东',
        centroid: [32.255, 118.333],
        defaultZoom: 9,
      },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [117.25, 32.72],
            [117.98, 32.8],
            [118.45, 33.18],
            [119.22, 32.88],
            [119.05, 32.25],
            [118.48, 31.88],
            [117.85, 32.02],
            [117.22, 32.25],
            [117.25, 32.72],
          ],
        ],
      },
    },
    {
      type: 'Feature',
      properties: {
        cityId: 'luan',
        name: '六安市',
        region: '皖西',
        centroid: [31.735, 116.519],
        defaultZoom: 9,
      },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [115.62, 32.42],
            [116.45, 32.58],
            [116.82, 32.1],
            [117.02, 31.55],
            [116.96, 31.08],
            [116.2, 31.02],
            [115.38, 31.32],
            [115.48, 31.95],
            [115.62, 32.42],
          ],
        ],
      },
    },
    {
      type: 'Feature',
      properties: {
        cityId: 'hefei',
        name: '合肥市',
        region: '皖中',
        centroid: [31.82, 117.227],
        defaultZoom: 10,
      },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [116.82, 32.25],
            [117.22, 32.45],
            [117.85, 32.1],
            [117.95, 31.65],
            [117.65, 31.08],
            [117.1, 31.05],
            [116.82, 31.52],
            [116.82, 32.25],
          ],
        ],
      },
    },
    {
      type: 'Feature',
      properties: {
        cityId: 'maanshan',
        name: '马鞍山市',
        region: '皖东',
        centroid: [31.67, 118.506],
        defaultZoom: 10,
      },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [117.88, 31.92],
            [118.48, 31.88],
            [118.82, 31.62],
            [118.55, 31.32],
            [117.95, 31.48],
            [117.88, 31.92],
          ],
        ],
      },
    },
    {
      type: 'Feature',
      properties: {
        cityId: 'wuhu',
        name: '芜湖市',
        region: '皖南',
        centroid: [31.352, 118.433],
        defaultZoom: 10,
      },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [117.65, 31.48],
            [117.95, 31.48],
            [118.55, 31.32],
            [118.68, 31.05],
            [118.2, 30.82],
            [117.62, 31.02],
            [117.65, 31.48],
          ],
        ],
      },
    },
    {
      type: 'Feature',
      properties: {
        cityId: 'xuancheng',
        name: '宣城市',
        region: '皖南',
        centroid: [30.94, 118.758],
        defaultZoom: 9,
      },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [118.2, 31.12],
            [118.68, 31.22],
            [119.55, 31.28],
            [119.62, 30.72],
            [118.95, 30.08],
            [118.25, 30.18],
            [118.08, 30.75],
            [118.2, 31.12],
          ],
        ],
      },
    },
    {
      type: 'Feature',
      properties: {
        cityId: 'tongling',
        name: '铜陵市',
        region: '皖南',
        centroid: [30.944, 117.812],
        defaultZoom: 10,
      },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [117.12, 31.05],
            [117.65, 31.08],
            [118.12, 31.02],
            [118.08, 30.72],
            [117.48, 30.65],
            [117.12, 30.75],
            [117.12, 31.05],
          ],
        ],
      },
    },
    {
      type: 'Feature',
      properties: {
        cityId: 'anqing',
        name: '安庆市',
        region: '皖中',
        centroid: [30.543, 117.063],
        defaultZoom: 9,
      },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [115.88, 31.08],
            [116.95, 31.12],
            [117.15, 30.72],
            [116.82, 30.12],
            [116.18, 29.82],
            [115.82, 30.32],
            [115.88, 31.08],
          ],
        ],
      },
    },
    {
      type: 'Feature',
      properties: {
        cityId: 'chizhou',
        name: '池州市',
        region: '皖南',
        centroid: [30.664, 117.491],
        defaultZoom: 10,
      },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [116.72, 30.35],
            [117.15, 30.72],
            [117.95, 30.72],
            [118.08, 30.22],
            [117.28, 29.62],
            [116.75, 29.85],
            [116.72, 30.35],
          ],
        ],
      },
    },
    {
      type: 'Feature',
      properties: {
        cityId: 'huangshan',
        name: '黄山市',
        region: '皖南',
        centroid: [29.715, 118.337],
        defaultZoom: 9,
      },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [117.28, 30.18],
            [118.08, 30.48],
            [118.88, 30.12],
            [118.82, 29.45],
            [117.75, 29.42],
            [117.22, 29.75],
            [117.28, 30.18],
          ],
        ],
      },
    },
  ],
};
