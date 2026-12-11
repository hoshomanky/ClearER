import type { HefeiDistrict } from '../types/medical';

export interface DistrictGeoProperties {
  name: HefeiDistrict;
  kind: 'urban_district' | 'county';
  centroid: [number, number]; // [lat, lng]
  defaultZoom: number;
}

export interface ChaoLakeProperties {
  name: '巢湖水体';
  kind: 'water';
}

export interface FunctionalZoneMarker {
  name: Extract<HefeiDistrict, '政务区' | '经开区' | '高新区' | '滨湖新区' | '新站区'>;
  parentDistrict: HefeiDistrict;
  lat: number;
  lng: number;
  defaultZoom: number;
}

export const HEFEI_CITY_CENTER: [number, number] = [31.818, 117.275];
export const HEFEI_DEFAULT_ZOOM = 11;

export const HEFEI_DISTRICT_META: Record<
  HefeiDistrict,
  { lat: number; lng: number; zoom: number; parentAdmin?: HefeiDistrict }
> = {
  庐阳区: { lat: 31.882, lng: 117.265, zoom: 12 },
  蜀山区: { lat: 31.845, lng: 117.185, zoom: 12 },
  包河区: { lat: 31.785, lng: 117.295, zoom: 12 },
  瑶海区: { lat: 31.878, lng: 117.335, zoom: 12 },
  政务区: { lat: 31.816, lng: 117.232, zoom: 13, parentAdmin: '蜀山区' },
  高新区: { lat: 31.838, lng: 117.145, zoom: 13, parentAdmin: '蜀山区' },
  经开区: { lat: 31.786, lng: 117.210, zoom: 13, parentAdmin: '蜀山区' },
  滨湖新区: { lat: 31.732, lng: 117.292, zoom: 13, parentAdmin: '包河区' },
  新站区: { lat: 31.936, lng: 117.348, zoom: 13, parentAdmin: '瑶海区' },
  肥西县: { lat: 31.695, lng: 117.105, zoom: 11 },
  肥东县: { lat: 31.885, lng: 117.520, zoom: 11 },
  长丰县: { lat: 32.195, lng: 117.185, zoom: 10 },
  庐江县: { lat: 31.260, lng: 117.310, zoom: 11 },
  巢湖市: { lat: 31.620, lng: 117.835, zoom: 11 },
};

export const URBAN_FUNCTIONAL_ZONES: FunctionalZoneMarker[] = [
  { name: '政务区', parentDistrict: '蜀山区', lat: 31.816, lng: 117.232, defaultZoom: 13 },
  { name: '高新区', parentDistrict: '蜀山区', lat: 31.838, lng: 117.145, defaultZoom: 13 },
  { name: '经开区', parentDistrict: '蜀山区', lat: 31.786, lng: 117.210, defaultZoom: 13 },
  { name: '滨湖新区', parentDistrict: '包河区', lat: 31.732, lng: 117.292, defaultZoom: 13 },
  { name: '新站区', parentDistrict: '瑶海区', lat: 31.936, lng: 117.348, defaultZoom: 13 },
];

export const HEFEI_DISTRICTS_GEOJSON: GeoJSON.FeatureCollection<
  GeoJSON.Polygon,
  DistrictGeoProperties
> = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      properties: {
        name: '庐阳区',
        kind: 'urban_district',
        centroid: [31.882, 117.265],
        defaultZoom: 12,
      },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [117.125, 31.915],
            [117.175, 31.958],
            [117.245, 31.960],
            [117.295, 31.940],
            [117.298, 31.880],
            [117.295, 31.854],
            [117.268, 31.855],
            [117.252, 31.864],
            [117.246, 31.875],
            [117.225, 31.878],
            [117.170, 31.888],
            [117.125, 31.915],
          ],
        ],
      },
    },
    {
      type: 'Feature',
      properties: {
        name: '瑶海区',
        kind: 'urban_district',
        centroid: [31.878, 117.335],
        defaultZoom: 12,
      },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [117.298, 31.940],
            [117.365, 31.975],
            [117.415, 31.948],
            [117.405, 31.882],
            [117.382, 31.842],
            [117.318, 31.848],
            [117.295, 31.854],
            [117.298, 31.880],
            [117.298, 31.940],
          ],
        ],
      },
    },
    {
      type: 'Feature',
      properties: {
        name: '蜀山区',
        kind: 'urban_district',
        centroid: [31.845, 117.185],
        defaultZoom: 12,
      },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [116.955, 31.860],
            [117.015, 31.912],
            [117.125, 31.915],
            [117.170, 31.888],
            [117.225, 31.878],
            [117.246, 31.875],
            [117.252, 31.864],
            [117.268, 31.855],
            [117.266, 31.842],
            [117.256, 31.835],
            [117.254, 31.812],
            [117.242, 31.772],
            [117.195, 31.768],
            [117.152, 31.788],
            [117.040, 31.810],
            [116.955, 31.860],
          ],
        ],
      },
    },
    {
      type: 'Feature',
      properties: {
        name: '包河区',
        kind: 'urban_district',
        centroid: [31.785, 117.295],
        defaultZoom: 12,
      },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [117.268, 31.855],
            [117.295, 31.854],
            [117.318, 31.848],
            [117.382, 31.842],
            [117.405, 31.768],
            [117.388, 31.710],
            [117.322, 31.696],
            [117.262, 31.698],
            [117.242, 31.735],
            [117.242, 31.772],
            [117.254, 31.812],
            [117.256, 31.835],
            [117.266, 31.842],
            [117.268, 31.855],
          ],
        ],
      },
    },
    {
      type: 'Feature',
      properties: {
        name: '长丰县',
        kind: 'county',
        centroid: [32.195, 117.185],
        defaultZoom: 10,
      },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [116.885, 32.185],
            [116.920, 32.430],
            [117.090, 32.575],
            [117.265, 32.555],
            [117.375, 32.360],
            [117.410, 32.120],
            [117.365, 31.975],
            [117.298, 31.940],
            [117.245, 31.960],
            [117.175, 31.958],
            [117.125, 31.915],
            [117.015, 31.912],
            [116.935, 31.995],
            [116.885, 32.185],
          ],
        ],
      },
    },
    {
      type: 'Feature',
      properties: {
        name: '肥东县',
        kind: 'county',
        centroid: [31.885, 117.520],
        defaultZoom: 11,
      },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [117.365, 31.975],
            [117.410, 32.120],
            [117.560, 32.220],
            [117.715, 32.105],
            [117.745, 31.925],
            [117.655, 31.785],
            [117.565, 31.705],
            [117.465, 31.695],
            [117.388, 31.710],
            [117.405, 31.768],
            [117.382, 31.842],
            [117.405, 31.882],
            [117.415, 31.948],
            [117.365, 31.975],
          ],
        ],
      },
    },
    {
      type: 'Feature',
      properties: {
        name: '肥西县',
        kind: 'county',
        centroid: [31.695, 117.105],
        defaultZoom: 11,
      },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [116.735, 31.785],
            [116.865, 31.895],
            [116.955, 31.860],
            [117.040, 31.810],
            [117.152, 31.788],
            [117.195, 31.768],
            [117.242, 31.772],
            [117.242, 31.735],
            [117.262, 31.698],
            [117.285, 31.630],
            [117.265, 31.515],
            [117.140, 31.430],
            [116.985, 31.460],
            [116.835, 31.585],
            [116.735, 31.785],
          ],
        ],
      },
    },
    {
      type: 'Feature',
      properties: {
        name: '庐江县',
        kind: 'county',
        centroid: [31.260, 117.310],
        defaultZoom: 11,
      },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [116.985, 31.460],
            [117.140, 31.430],
            [117.265, 31.515],
            [117.385, 31.485],
            [117.505, 31.445],
            [117.635, 31.385],
            [117.595, 31.185],
            [117.460, 31.020],
            [117.245, 30.960],
            [117.035, 31.055],
            [116.960, 31.265],
            [116.985, 31.460],
          ],
        ],
      },
    },
    {
      type: 'Feature',
      properties: {
        name: '巢湖市',
        kind: 'county',
        centroid: [31.620, 117.835],
        defaultZoom: 11,
      },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [117.565, 31.705],
            [117.655, 31.785],
            [117.745, 31.925],
            [117.895, 31.940],
            [118.020, 31.760],
            [118.015, 31.535],
            [117.865, 31.355],
            [117.635, 31.385],
            [117.505, 31.445],
            [117.535, 31.575],
            [117.565, 31.705],
          ],
        ],
      },
    },
  ],
};

export const CHAO_LAKE_GEOJSON: GeoJSON.Feature<GeoJSON.Polygon, ChaoLakeProperties> = {
  type: 'Feature',
  properties: {
    name: '巢湖水体',
    kind: 'water',
  },
  geometry: {
    type: 'Polygon',
    coordinates: [
      [
        [117.278, 31.675],
        [117.345, 31.702],
        [117.445, 31.695],
        [117.555, 31.698],
        [117.675, 31.682],
        [117.785, 31.648],
        [117.855, 31.605],
        [117.840, 31.555],
        [117.755, 31.515],
        [117.655, 31.472],
        [117.555, 31.445],
        [117.445, 31.468],
        [117.355, 31.495],
        [117.285, 31.535],
        [117.272, 31.605],
        [117.278, 31.675],
      ],
    ],
  },
};
