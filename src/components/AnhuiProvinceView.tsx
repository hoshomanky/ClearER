import { useEffect, useMemo, useRef, useState } from 'react';
import type { JSX } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  AlertTriangle,
  ArrowRight,
  ExternalLink,
  Layers,
  Loader2,
  MapPin,
  Phone,
  RefreshCw,
  TrainFront,
} from 'lucide-react';
import {
  ANHUI_CITIES_GEOJSON,
  ANHUI_CITY_CENTROIDS,
  ANHUI_DEFAULT_ZOOM,
  ANHUI_PROVINCE_CENTER,
  CLAIM_CITY_ISSUE_URL,
  CROSS_PROVINCE_ANCHORS,
  CROSS_PROVINCE_CORRIDORS_GEO,
  type AnhuiCityGeoId,
  type AnhuiCityGeoProperties,
} from '../data/anhuiCitiesGeo';
import type {
  AnhuiCityId,
  AnhuiCityPayload,
  AnhuiL1Hospital,
  AnhuiProvinceOverviewPayload,
  ProvinceRegistry,
  VentilatorSupport,
} from '../types/medical';
import { toTelHref } from '../utils/geo';
import { OWNERSHIP_LABELS, TRANSPARENCY_FLAG_LABELS } from '../utils/triage';

export interface AnhuiProvinceViewProps {
  onJumpToHefeiWorkspace: () => void;
}

type MapPointFilter =
  | 'all_l1'
  | 'pediatric_vent_picu'
  | 'ecmo'
  | 'snakebite_antivenom'
  | 'opaque_risk';

type BasemapMode = 'standard' | 'vector';

const POINT_FILTER_OPTIONS: Array<{ key: MapPointFilter; label: string }> = [
  { key: 'all_l1', label: '全部 L1' },
  { key: 'pediatric_vent_picu', label: '儿童有创呼吸机/PICU' },
  { key: 'ecmo', label: 'ECMO' },
  { key: 'snakebite_antivenom', label: '抗蛇毒血清' },
  { key: 'opaque_risk', label: '信息不透明风险' },
];

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function extractAnhuiPhones(rawPhone?: string): string[] {
  if (!rawPhone) return [];
  const matches = rawPhone.match(
    /(?:055\d[-\s]?\d{7,8}|056\d[-\s]?\d{7,8}|400[-\s]?\d{3}[-\s]?\d{4}|1\d{10}|96\d{3}|12320|12345|120)/g,
  );
  if (!matches) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const m of matches) {
    const cleaned = m.replace(/\s+/g, '');
    if (!seen.has(cleaned)) {
      seen.add(cleaned);
      out.push(cleaned);
    }
  }
  return out;
}

function matchesPointFilter(h: AnhuiL1Hospital, filter: MapPointFilter): boolean {
  switch (filter) {
    case 'pediatric_vent_picu':
      return (
        h.capabilities.ventilatorPediatricInvasive === 'confirmed' ||
        h.capabilities.picu === true
      );
    case 'ecmo':
      return h.capabilities.ecmoAdult === true || h.capabilities.ecmoPediatric === true;
    case 'snakebite_antivenom':
      return h.capabilities.snakebiteAntivenom === 'confirmed';
    case 'opaque_risk':
      return (
        h.transparencyFlag === 'opaque_risk' ||
        h.transparencyFlag === 'discrepancy_warning'
      );
    case 'all_l1':
    default:
      return true;
  }
}

function renderVentStatus(val: VentilatorSupport | undefined): JSX.Element {
  if (val === 'confirmed') {
    return <span className="font-semibold text-[var(--status-ok)]">已确认具备</span>;
  }
  if (val === 'none') {
    return <span className="font-medium text-[var(--status-danger)]">明确不具备</span>;
  }
  return <span className="font-medium text-[var(--status-warn)]">未公开/待核</span>;
}

export function AnhuiProvinceView({
  onJumpToHefeiWorkspace,
}: AnhuiProvinceViewProps): JSX.Element {
  const [registry, setRegistry] = useState<ProvinceRegistry | null>(null);
  const [overview, setOverview] = useState<AnhuiProvinceOverviewPayload | null>(null);
  const [initialLoading, setInitialLoading] = useState(true);
  const [initialError, setInitialError] = useState<string | null>(null);

  const [selectedCityId, setSelectedCityId] = useState<AnhuiCityId>('hefei');
  const [cityCache, setCityCache] = useState<Partial<Record<AnhuiCityId, AnhuiCityPayload>>>({});
  const [cityLoading, setCityLoading] = useState(false);
  const [cityError, setCityError] = useState<string | null>(null);

  const [pointFilter, setPointFilter] = useState<MapPointFilter>('all_l1');
  const [basemapMode, setBasemapMode] = useState<BasemapMode>('standard');

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const geoLayerRef = useRef<L.GeoJSON | null>(null);
  const corridorLayerRef = useRef<L.LayerGroup | null>(null);
  const markerLayerRef = useRef<L.LayerGroup | null>(null);

  const baseUrl =
    (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? '/';

  async function loadProvinceData(): Promise<void> {
    setInitialLoading(true);
    setInitialError(null);
    try {
      const [regRes, ovRes] = await Promise.all([
        fetch(`${baseUrl}data/registry.json`),
        fetch(`${baseUrl}data/anhui/province-l1.json`),
      ]);
      if (!regRes.ok || !ovRes.ok) {
        throw new Error(`HTTP ${regRes.status} / ${ovRes.status}`);
      }
      const [regData, ovData] = (await Promise.all([
        regRes.json(),
        ovRes.json(),
      ])) as [ProvinceRegistry, AnhuiProvinceOverviewPayload];
      setRegistry(regData);
      setOverview(ovData);
    } catch (err) {
      setInitialError(err instanceof Error ? err.message : '数据加载失败');
    } finally {
      setInitialLoading(false);
    }
  }

  useEffect(() => {
    void loadProvinceData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [baseUrl]);

  useEffect(() => {
    if (!registry) return;
    const entry = registry.cities.find((c) => c.cityId === selectedCityId);
    if (!entry) return;
    if (cityCache[selectedCityId]) {
      setCityError(null);
      return;
    }

    let cancelled = false;
    setCityLoading(true);
    setCityError(null);

    fetch(`${baseUrl}${entry.dataUrl}`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<AnhuiCityPayload>;
      })
      .then((payload) => {
        if (cancelled) return;
        setCityCache((prev) => ({ ...prev, [selectedCityId]: payload }));
      })
      .catch((err) => {
        if (cancelled) return;
        setCityError(err instanceof Error ? err.message : '城市分片加载失败');
      })
      .finally(() => {
        if (!cancelled) setCityLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [registry, selectedCityId, cityCache, baseUrl]);

  const filteredHospitals = useMemo(() => {
    if (!overview) return [];
    return overview.hospitals.filter((h) => matchesPointFilter(h, pointFilter));
  }, [overview, pointFilter]);

  const selectedCityRegistry = useMemo(() => {
    if (!registry) return null;
    return registry.cities.find((c) => c.cityId === selectedCityId) ?? null;
  }, [registry, selectedCityId]);

  const selectedCityPayload = cityCache[selectedCityId] ?? null;

  // Initialize Leaflet map once province data is ready and container is mounted
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current || !overview) return;

    const map = L.map(mapContainerRef.current, {
      center: ANHUI_PROVINCE_CENTER,
      zoom: ANHUI_DEFAULT_ZOOM,
      minZoom: 6,
      maxZoom: 15,
      zoomControl: true,
    });

    const tileLayer = L.tileLayer(
      'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',
      {
        attribution: '&copy; OpenStreetMap &copy; CARTO',
        maxZoom: 18,
      },
    );
    tileLayer.addTo(map);
    tileLayerRef.current = tileLayer;

    const corridorGroup = L.layerGroup().addTo(map);
    corridorLayerRef.current = corridorGroup;

    // Render 4 cross-province corridor polylines and target anchors
    for (const corridor of CROSS_PROVINCE_CORRIDORS_GEO) {
      for (const seg of corridor.segments) {
        L.polyline(seg, {
          color: corridor.color,
          weight: 2.5,
          opacity: 0.85,
          dashArray: '6, 6',
        })
          .bindTooltip(`${corridor.title}（${corridor.travelTimeLabel}）`, {
            sticky: true,
          })
          .addTo(corridorGroup);
      }
    }

    for (const anchor of CROSS_PROVINCE_ANCHORS) {
      const icon = L.divIcon({
        className: 'anhui-corridor-anchor',
        html: `<div style="display:inline-flex;align-items:center;gap:4px;background:#0F2137;color:#FFFFFF;padding:2px 8px;border-radius:4px;font-size:13px;font-weight:700;white-space:nowrap;box-shadow:0 2px 6px rgba(15,33,55,0.25);">${escapeHtml(anchor.name.replace('（跨省枢纽）', ''))}</div>`,
        iconSize: [70, 24],
        iconAnchor: [35, 12],
      });
      L.marker([anchor.lat, anchor.lng], { icon })
        .bindPopup(
          `<div style="font-size:13px;line-height:1.5;max-width:240px;"><strong>${escapeHtml(anchor.name)}</strong><div style="margin-top:4px;color:#475B6F;">${escapeHtml(anchor.highlightText)}</div></div>`,
        )
        .addTo(corridorGroup);
    }

    const markerGroup = L.layerGroup().addTo(map);
    markerLayerRef.current = markerGroup;
    mapRef.current = map;

    const ro = new ResizeObserver(() => {
      map.invalidateSize();
    });
    ro.observe(mapContainerRef.current);

    return () => {
      ro.disconnect();
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      geoLayerRef.current = null;
      corridorLayerRef.current = null;
      markerLayerRef.current = null;
    };
  }, [overview]);

  // Toggle basemap layer
  useEffect(() => {
    const map = mapRef.current;
    const tile = tileLayerRef.current;
    if (!map || !tile) return;
    if (basemapMode === 'standard') {
      if (!map.hasLayer(tile)) tile.addTo(map);
    } else {
      if (map.hasLayer(tile)) map.removeLayer(tile);
    }
  }, [basemapMode]);

  // Render & update 16-city GeoJSON polygons when selectedCityId changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (geoLayerRef.current) {
      map.removeLayer(geoLayerRef.current);
      geoLayerRef.current = null;
    }

    const geoLayer = L.geoJSON(ANHUI_CITIES_GEOJSON, {
      style: (feature) => {
        const props = feature?.properties as AnhuiCityGeoProperties | undefined;
        const isSelected = props?.cityId === selectedCityId;
        const isHefei = props?.cityId === 'hefei';
        return {
          color: isSelected ? '#0B5D6B' : '#64748B',
          weight: isSelected ? 2.5 : 1.2,
          fillColor: isSelected ? '#0B5D6B' : isHefei ? '#0F766E' : '#CBD5E1',
          fillOpacity: isSelected ? 0.22 : isHefei ? 0.12 : 0.14,
        };
      },
      onEachFeature: (feature, layer) => {
        const props = feature.properties as AnhuiCityGeoProperties;
        layer.bindTooltip(
          `${props.name}${props.cityId === 'hefei' ? ' (L3)' : ' (L1)'}`,
          {
            direction: 'center',
            className: 'text-[13px] font-semibold',
          },
        );
        layer.on('click', () => {
          setSelectedCityId(props.cityId as AnhuiCityId);
        });
      },
    }).addTo(map);

    geoLayerRef.current = geoLayer;
  }, [selectedCityId, overview]);

  // Update hospital markers on filter or data change
  useEffect(() => {
    const group = markerLayerRef.current;
    if (!group) return;
    group.clearLayers();

    for (const h of filteredHospitals) {
      const hasPedVent = h.capabilities.ventilatorPediatricInvasive === 'confirmed';
      const hasEcmo = h.capabilities.ecmoAdult === true || h.capabilities.ecmoPediatric === true;
      const isOpaque = h.transparencyFlag === 'opaque_risk';
      const isDiscrepancy = h.transparencyFlag === 'discrepancy_warning';

      const coreColor = hasPedVent || h.capabilities.picu === true
        ? '#C81E1E'
        : hasEcmo
          ? '#0B5D6B'
          : '#0F766E';
      const ringStyle = isOpaque
        ? 'box-shadow:0 0 0 2px #FFFFFF,0 0 0 4px #C81E1E;'
        : isDiscrepancy
          ? 'box-shadow:0 0 0 2px #FFFFFF,0 0 0 4px #B45309;'
          : 'box-shadow:0 0 0 2px #FFFFFF;';
      const size = h.cityId === selectedCityId ? 13 : 9;

      const icon = L.divIcon({
        className: 'anhui-l1-pin',
        html: `<span style="display:block;width:${size}px;height:${size}px;border-radius:9999px;background:${coreColor};${ringStyle}"></span>`,
        iconSize: [size + 4, size + 4],
        iconAnchor: [(size + 4) / 2, (size + 4) / 2],
      });

      const pedVentLabel =
        h.capabilities.ventilatorPediatricInvasive === 'confirmed'
          ? '儿童有创呼吸机: 已确认'
          : h.capabilities.ventilatorPediatricInvasive === 'none'
            ? '儿童有创呼吸机: 无'
            : '儿童有创呼吸机: 待核实';

      const popupHtml = `
        <div style="font-size:13px;line-height:1.5;max-width:270px;">
          <div style="font-weight:700;color:#0F2137;">${escapeHtml(h.name)}</div>
          <div style="color:#475B6F;margin-top:2px;">${escapeHtml(h.cityName)} · ${escapeHtml(h.district)} · ${escapeHtml(h.level)}</div>
          <div style="margin-top:6px;color:#0F2137;">
            成人有创: ${h.capabilities.ventilatorAdultInvasive === 'confirmed' ? '有' : h.capabilities.ventilatorAdultInvasive === 'none' ? '无' : '待核'} · ${escapeHtml(pedVentLabel)}
          </div>
          ${
            isOpaque
              ? `<div style="margin-top:6px;padding:4px 6px;background:#FEF2F2;color:#C81E1E;border-radius:4px;font-weight:600;">信息不透明 · 存在风险</div>`
              : isDiscrepancy
                ? `<div style="margin-top:6px;padding:4px 6px;background:#FFFBEB;color:#B45309;border-radius:4px;font-weight:600;">存在口径不一致</div>`
                : ''
          }
          <button type="button" data-select-city="${escapeHtml(h.cityId)}" style="margin-top:8px;width:100%;padding:5px 8px;border:1px solid #0B5D6B;border-radius:4px;background:#E6F3F5;color:#0B5D6B;font-size:13px;font-weight:600;cursor:pointer;">
            查看 ${escapeHtml(h.cityName)} 医院明细
          </button>
        </div>
      `;

      const marker = L.marker([h.coordinates.lat, h.coordinates.lng], { icon });
      marker.bindPopup(popupHtml);
      marker.on('popupopen', (e) => {
        const popupEl = e.popup.getElement();
        const btn = popupEl?.querySelector<HTMLButtonElement>('button[data-select-city]');
        if (btn) {
          btn.onclick = () => {
            const targetCity = btn.getAttribute('data-select-city') as AnhuiCityId | null;
            if (targetCity) setSelectedCityId(targetCity);
            marker.closePopup();
          };
        }
      });
      marker.addTo(group);
    }
  }, [filteredHospitals, selectedCityId]);

  function handleResetMapView(): void {
    const map = mapRef.current;
    if (!map) return;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    map.setView(ANHUI_PROVINCE_CENTER, ANHUI_DEFAULT_ZOOM, { animate: !reduceMotion });
  }

  function handleFocusSelectedCity(cityId: AnhuiCityId): void {
    setSelectedCityId(cityId);
    const map = mapRef.current;
    const meta = ANHUI_CITY_CENTROIDS[cityId as AnhuiCityGeoId];
    if (map && meta) {
      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      map.flyTo([meta.lat, meta.lng], 9, { animate: !reduceMotion, duration: 0.6 });
    }
  }

  if (initialLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 flex items-center justify-center gap-3 text-[14px] text-[var(--ink-secondary)]">
        <Loader2 className="w-5 h-5 animate-spin text-[var(--accent-primary)]" aria-hidden="true" />
        <span>正在按需加载安徽省 16 市 L1 救命网与跨省走廊索引...</span>
      </div>
    );
  }

  if (initialError || !registry || !overview) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-5 space-y-3">
          <h2 className="text-[16px] font-bold text-[var(--status-danger)]">
            安徽全省数据索引加载失败
          </h2>
          <p className="text-[14px] text-[var(--ink-primary)]">
            {initialError ?? '无法读取 registry.json 或 province-l1.json'}
          </p>
          <button
            type="button"
            onClick={() => void loadProvinceData()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[var(--accent-primary)] text-white text-[13px] font-semibold cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" aria-hidden="true" />
            <span>重新加载</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-10">
      {/* 1. Title + Top 4-Cell Stat Strip */}
      <section className="space-y-5">
        <div className="space-y-1.5 border-b border-[var(--border-hairline)] pb-4">
          <h2 className="text-[22px] font-bold text-[var(--ink-primary)] leading-snug">
            安徽省 16 地级市 L1 救命网与跨省急救走廊
          </h2>
          <p className="text-[14px] text-[var(--ink-secondary)] max-w-[65ch]">
            覆盖安徽全部 16 个地级市核心三级医院与县级龙头急救点，显式拆解成人有创、儿童专用有创与新生儿 NICU 呼吸机边界，并标注皖东至南京、皖南至杭州、皖北至徐州、皖西至武汉 4 条跨省救命通道。
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-hairline)]">
          <div className="p-4 space-y-1">
            <div className="text-[13px] font-medium text-[var(--ink-secondary)]">
              全省地市点亮状态
            </div>
            <div className="text-[22px] font-bold text-[var(--accent-primary)] tabular-nums">
              {registry.litCitiesCount} / {registry.citiesTotal} 地级市
            </div>
            <div className="text-[13px] text-[var(--ink-secondary)]">
              合肥 L3 全量 254 家 · 其余 15 市 L1 已点亮
            </div>
          </div>

          <div className="p-4 space-y-1">
            <div className="text-[13px] font-medium text-[var(--ink-secondary)]">
              全省 L1 救命核心医院
            </div>
            <div className="text-[22px] font-bold text-[var(--ink-primary)] tabular-nums">
              {registry.totalL1Hospitals} 家
            </div>
            <div className="text-[13px] text-[var(--ink-secondary)]">
              含市级核心三甲院区与县域龙头人民医院
            </div>
          </div>

          <div className="p-4 space-y-1">
            <div className="text-[13px] font-medium text-[var(--ink-secondary)]">
              儿童有创呼吸机 / PICU
            </div>
            <div className="text-[22px] font-bold text-[var(--status-danger)] tabular-nums">
              {registry.totalPediatricVentilatorHospitals} 家 / {registry.totalPicuHospitals} 家
            </div>
            <div className="text-[13px] text-[var(--ink-secondary)] tabular-nums">
              儿童 ECMO {registry.totalEcmoPediatricHospitals} 家 · 成人 ECMO{' '}
              {registry.totalEcmoAdultHospitals} 家
            </div>
          </div>

          <div className="p-4 space-y-1">
            <div className="text-[13px] font-medium text-[var(--ink-secondary)]">
              跨省高铁急救走廊
            </div>
            <div className="text-[22px] font-bold text-[var(--ink-primary)] tabular-nums">
              {registry.corridorsCount} 条主通道
            </div>
            <div className="text-[13px] text-[var(--ink-secondary)]">
              南京 · 杭州 · 徐州 · 武汉 0.5-1.8 小时圈
            </div>
          </div>
        </div>
      </section>

      {/* 2. Interactive Leaflet Map + Point Filters + 4 Corridors */}
      <section className="space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div
            role="tablist"
            aria-label="全省 L1 救命点位筛选"
            className="flex flex-wrap gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-1"
          >
            {POINT_FILTER_OPTIONS.map((opt) => (
              <button
                key={opt.key}
                type="button"
                role="tab"
                aria-selected={pointFilter === opt.key}
                onClick={() => setPointFilter(opt.key)}
                className={`px-3 py-1.5 rounded-md text-[13px] font-semibold whitespace-nowrap cursor-pointer ${
                  pointFilter === opt.key
                    ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-xs'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div
              role="tablist"
              aria-label="地图底图切换"
              className="inline-flex items-center rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-0.5"
            >
              <button
                type="button"
                role="tab"
                aria-selected={basemapMode === 'standard'}
                onClick={() => setBasemapMode('standard')}
                className={`px-2.5 py-1 rounded text-[13px] font-medium whitespace-nowrap cursor-pointer ${
                  basemapMode === 'standard'
                    ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-xs'
                    : 'text-[var(--ink-secondary)]'
                }`}
              >
                标准底图
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={basemapMode === 'vector'}
                onClick={() => setBasemapMode('vector')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-[13px] font-medium whitespace-nowrap cursor-pointer ${
                  basemapMode === 'vector'
                    ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-xs'
                    : 'text-[var(--ink-secondary)]'
                }`}
              >
                <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                <span>纯净区划图</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleResetMapView}
              className="px-3 py-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[13px] font-medium text-[var(--ink-primary)] hover:border-[var(--accent-primary)] cursor-pointer whitespace-nowrap"
            >
              重置全省视野
            </button>

            <span className="text-[13px] text-[var(--ink-secondary)] tabular-nums">
              地图展示 {filteredHospitals.length} 家医院
            </span>
          </div>
        </div>

        <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden">
          <div
            ref={mapContainerRef}
            className="w-full h-[380px] sm:h-[460px]"
            aria-label="安徽省 16 地级市 L1 医院与跨省急救走廊地图"
          />
          <div className="border-t border-[var(--border-hairline)] bg-[var(--bg-page)] px-4 py-2.5 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[13px] text-[var(--ink-secondary)]">
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-[#C81E1E]" />
              <span>儿童有创呼吸机 / PICU</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-[#0B5D6B]" />
              <span>成人 ECMO 核心</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-[#0F766E]" />
              <span>其他 L1 救命医院</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-[#CBD5E1] ring-2 ring-[#C81E1E]" />
              <span>信息不透明风险红圈</span>
            </span>
            <span>· 虚线为 4 条高铁跨省救命走廊，点击地图任意地市即可下钻</span>
          </div>
        </div>

        {/* 4 Corridor cards strip */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {overview.corridors.map((c) => (
            <div
              key={c.id}
              className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 space-y-2"
            >
              <div className="flex items-center gap-1.5 text-[var(--accent-primary)] font-bold text-[14px]">
                <TrainFront className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{c.name}</span>
              </div>
              <div className="text-[13px] font-semibold text-[var(--ink-primary)] tabular-nums">
                {c.travelTime}
              </div>
              <div className="text-[13px] text-[var(--ink-secondary)] leading-relaxed">
                目标：{c.targetHospitals.join('、')}
              </div>
              <p className="text-[13px] text-[var(--ink-secondary)] leading-relaxed">{c.note}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 3. City Drill-Down Section (On-Demand City JSON Fetch) */}
      <section id="city-drilldown" className="space-y-5 scroll-mt-20">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 border-b border-[var(--border-hairline)] pb-4">
          <div className="space-y-1">
            <h2 className="text-[22px] font-bold text-[var(--ink-primary)]">
              地级市按需下钻：呼吸机分层、L1 医院明细与跨省转诊
            </h2>
            <p className="text-[14px] text-[var(--ink-secondary)] max-w-[65ch]">
              切换城市仅动态加载该市独立分片 JSON（按需加载，不打包进首页体积）。
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <label
              htmlFor="anhui-city-select"
              className="text-[13px] font-semibold text-[var(--ink-primary)] whitespace-nowrap"
            >
              选择地级市
            </label>
            <select
              id="anhui-city-select"
              value={selectedCityId}
              onChange={(e) => handleFocusSelectedCity(e.target.value as AnhuiCityId)}
              className="h-9 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-[13px] font-medium text-[var(--ink-primary)]"
            >
              {registry.cities.map((c) => (
                <option key={c.cityId} value={c.cityId}>
                  {c.cityName}（{c.coverageTier} · {c.l1HospitalsCount} 家 L1）
                </option>
              ))}
            </select>

            {selectedCityId === 'hefei' && (
              <button
                type="button"
                onClick={onJumpToHefeiWorkspace}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[var(--accent-primary)] text-white text-[13px] font-semibold hover:opacity-95 cursor-pointer whitespace-nowrap"
              >
                <span>进入合肥 L3 深度工作台 (254 家)</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {/* City summary + Cross-province recommendations */}
        {selectedCityRegistry && (
          <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2 border-b border-[var(--border-hairline)] pb-3">
              <div className="flex items-baseline gap-3">
                <h3 className="text-[16px] font-bold text-[var(--ink-primary)]">
                  {selectedCityRegistry.cityName}
                </h3>
                <span className="text-[13px] font-semibold text-[var(--accent-primary)] tabular-nums">
                  {selectedCityRegistry.coverageTier === 'L3'
                    ? 'L3 全量建档（254 家全城机构）'
                    : `L1 核心救命网（${selectedCityRegistry.l1HospitalsCount} 家）`}
                </span>
              </div>
              <div className="text-[13px] text-[var(--ink-secondary)] tabular-nums">
                常住人口 {selectedCityRegistry.populationWan} 万 · 儿童有创呼吸机{' '}
                {selectedCityRegistry.pediatricInvasiveVentilatorCount} 家 · PICU{' '}
                {selectedCityRegistry.picuCount} 家 · 成人 ECMO {selectedCityRegistry.ecmoAdultCount} 家
              </div>
            </div>

            <p className="text-[14px] text-[var(--ink-primary)] leading-relaxed max-w-[65ch]">
              {selectedCityRegistry.roleSummary}
            </p>

            {selectedCityRegistry.crossProvinceCorridors.length > 0 && (
              <div className="space-y-2 pt-1">
                <div className="text-[14px] font-semibold text-[var(--ink-primary)]">
                  本市跨省 / 省级上转就近建议
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {selectedCityRegistry.crossProvinceCorridors.map((cor) => (
                    <div
                      key={cor.targetCity}
                      className="rounded-md bg-[var(--bg-page)] p-3.5 space-y-1 text-[13px]"
                    >
                      <div className="font-bold text-[var(--accent-primary)] tabular-nums">
                        前往 {cor.targetCity} · {cor.travelTime}
                      </div>
                      <div className="text-[var(--ink-primary)] leading-relaxed">{cor.whenToUse}</div>
                      <div className="text-[var(--ink-secondary)]">
                        主要接收医院：{cor.targetHospitals.join('、')}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* City hospital cards / list */}
        {cityLoading ? (
          <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8 flex items-center justify-center gap-2.5 text-[14px] text-[var(--ink-secondary)]">
            <Loader2 className="w-4 h-4 animate-spin text-[var(--accent-primary)]" aria-hidden="true" />
            <span>正在加载 {selectedCityRegistry?.cityName ?? selectedCityId} 分片数据...</span>
          </div>
        ) : cityError ? (
          <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-5 text-[14px] text-[var(--status-danger)]">
            加载城市分片失败：{cityError}
          </div>
        ) : selectedCityPayload ? (
          <div className="divide-y divide-[var(--border-hairline)] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
            {selectedCityPayload.hospitals.map((h) => {
              const phones = extractAnhuiPhones(h.phone);
              const cap = h.capabilities;
              const flagMeta = TRANSPARENCY_FLAG_LABELS[h.transparencyFlag];
              return (
                <article key={h.id} className="p-4 sm:p-5 space-y-3">
                  <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-2">
                    <div className="space-y-1">
                      <h4 className="text-[16px] font-bold text-[var(--ink-primary)]">{h.name}</h4>
                      <div className="text-[13px] text-[var(--ink-secondary)] flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                        <span>{h.district}</span>
                        <span>·</span>
                        <span>{h.level}</span>
                        <span>·</span>
                        <span>{OWNERSHIP_LABELS[h.ownership]}</span>
                        {cap.snakebiteAntivenom === 'confirmed' && (
                          <>
                            <span>·</span>
                            <span className="font-semibold text-[var(--status-ok)]">
                              抗蛇毒血清定点
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 shrink-0">
                      {phones.length > 0 ? (
                        phones.map((num) => (
                          <a
                            key={num}
                            href={toTelHref(num)}
                            className="inline-flex items-center gap-1 text-[13px] font-semibold text-[var(--accent-primary)] hover:underline tabular-nums whitespace-nowrap"
                          >
                            <Phone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>{num}</span>
                          </a>
                        ))
                      ) : (
                        <span className="text-[13px] text-[var(--ink-secondary)]">
                          暂无公开直拨电话
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Address */}
                  <div className="flex items-start gap-1.5 text-[13px] text-[var(--ink-secondary)]">
                    <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{h.address}</span>
                  </div>

                  {/* 4-tier Ventilator & Critical Care Matrix */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 rounded-md bg-[var(--bg-page)] p-3 text-[13px]">
                    <div>
                      <span className="text-[var(--ink-secondary)]">成人有创呼吸机：</span>
                      {renderVentStatus(cap.ventilatorAdultInvasive)}
                    </div>
                    <div>
                      <span className="text-[var(--ink-secondary)]">儿童专用有创呼吸机：</span>
                      {renderVentStatus(cap.ventilatorPediatricInvasive)}
                    </div>
                    <div>
                      <span className="text-[var(--ink-secondary)]">新生儿 NICU 呼吸机：</span>
                      {renderVentStatus(cap.ventilatorNeonatal)}
                    </div>
                    <div>
                      <span className="text-[var(--ink-secondary)]">ECMO / PICU：</span>
                      <span className="font-medium text-[var(--ink-primary)]">
                        成人ECMO {cap.ecmoAdult === true ? '✓' : cap.ecmoAdult === false ? '✕' : '?'} · 儿童ECMO{' '}
                        {cap.ecmoPediatric === true ? '✓' : cap.ecmoPediatric === false ? '✕' : '?'} · PICU{' '}
                        {cap.picu === true ? '✓' : cap.picu === false ? '✕' : '?'}
                      </span>
                    </div>
                    {cap.ventilatorNote && (
                      <div className="sm:col-span-2 lg:col-span-4 text-[var(--ink-secondary)] border-t border-[var(--border-hairline)] pt-1.5 leading-relaxed">
                        呼吸机配置说明：{cap.ventilatorNote}
                      </div>
                    )}
                  </div>

                  {/* Can Do / Cannot Do + Commercial Insurance */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[13px]">
                    <div>
                      <span className="font-semibold text-[var(--status-ok)]">能做什么：</span>
                      <span className="text-[var(--ink-primary)]">{h.canDo.join('；')}</span>
                    </div>
                    <div>
                      <span className="font-semibold text-[var(--status-danger)]">不能做什么：</span>
                      <span className="text-[var(--ink-secondary)]">{h.cannotDo.join('；')}</span>
                    </div>
                  </div>
                  <div className="text-[13px] text-[var(--ink-secondary)]">
                    <span className="font-semibold text-[var(--ink-primary)]">商保理赔提示：</span>
                    <span>{h.commercialInsuranceNote}</span>
                  </div>

                  {/* Transparency warning */}
                  {(h.transparencyFlag === 'opaque_risk' ||
                    h.transparencyFlag === 'discrepancy_warning') && (
                    <div
                      className={`rounded-md px-3.5 py-2.5 text-[13px] flex items-start gap-2 ${
                        h.transparencyFlag === 'opaque_risk'
                          ? 'bg-[#FEF2F2] text-[var(--status-danger)]'
                          : 'bg-[#FFFBEB] text-[var(--status-warn)]'
                      }`}
                    >
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                      <div>
                        <span className="font-bold">{flagMeta.shortLabel}：</span>
                        <span>
                          {h.transparencyIssueDetail ?? flagMeta.description}
                        </span>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        ) : null}
      </section>

      {/* 4. Bottom: 16 Cities L1/L2/L3 Lighting Progress & Open Claim Wall */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-[22px] font-bold text-[var(--ink-primary)]">
              安徽省 16 市点亮进度与 L2/L3 开源认领墙
            </h2>
            <p className="text-[14px] text-[var(--ink-secondary)] max-w-[65ch]">
              目前合肥已完成 L3 全量 254 家建档；其余 15 市已全部点亮 L1 核心救命网，欢迎本地居民、医护与研究者认领补充 L2（夜间急诊/特种定点）与 L3（社区医院公私属性）。
            </p>
          </div>

          <a
            href={CLAIM_CITY_ISSUE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 self-start sm:self-auto px-4 py-2 rounded-md bg-[var(--accent-primary)] text-white text-[13px] font-semibold hover:opacity-95 whitespace-nowrap"
          >
            <span>认领城市共建 L2 / L3</span>
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
        </div>

        <div className="overflow-x-auto rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[13px] font-semibold text-[var(--ink-primary)]">
                <th className="py-3 px-3.5 whitespace-nowrap">地级市</th>
                <th className="py-3 px-3 whitespace-nowrap">点亮状态</th>
                <th className="py-3 px-3 whitespace-nowrap text-right">L1 医院数</th>
                <th className="py-3 px-3 whitespace-nowrap text-right">儿童有创呼吸机</th>
                <th className="py-3 px-3 whitespace-nowrap text-right">PICU</th>
                <th className="py-3 px-3 whitespace-nowrap text-right">成人 ECMO</th>
                <th className="py-3 px-3 whitespace-nowrap text-right">信息不透明/冲突</th>
                <th className="py-3 px-3.5 whitespace-nowrap text-right">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)] text-[13px] tabular-nums">
              {registry.cities.map((c) => {
                const isSelected = c.cityId === selectedCityId;
                return (
                  <tr
                    key={c.cityId}
                    className={isSelected ? 'bg-[var(--accent-soft)]' : 'hover:bg-[var(--bg-page)]'}
                  >
                    <td className="py-2.5 px-3.5 font-semibold text-[var(--ink-primary)] text-[14px] whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => {
                          handleFocusSelectedCity(c.cityId);
                          const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
                          document
                            .getElementById('city-drilldown')
                            ?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
                        }}
                        className="text-[var(--accent-primary)] hover:underline cursor-pointer"
                      >
                        {c.cityName}
                      </button>
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      {c.claimStatus === 'completed_l3' ? (
                        <span className="font-semibold text-[var(--status-ok)]">
                          L3 全量已点亮 ({c.totalInstitutionsCount} 家)
                        </span>
                      ) : (
                        <span className="font-medium text-[var(--accent-primary)]">
                          L1 已点亮 · L2/L3 开放认领
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-right font-medium text-[var(--ink-primary)]">
                      {c.l1HospitalsCount}
                    </td>
                    <td className="py-2.5 px-3 text-right text-[var(--ink-primary)]">
                      {c.pediatricInvasiveVentilatorCount}
                    </td>
                    <td className="py-2.5 px-3 text-right text-[var(--ink-primary)]">
                      {c.picuCount}
                    </td>
                    <td className="py-2.5 px-3 text-right text-[var(--ink-primary)]">
                      {c.ecmoAdultCount}
                    </td>
                    <td className="py-2.5 px-3 text-right text-[var(--status-warn)] font-medium">
                      {c.opaqueRiskCount + c.discrepancyWarningCount}
                    </td>
                    <td className="py-2.5 px-3.5 text-right whitespace-nowrap">
                      {c.claimStatus === 'completed_l3' ? (
                        <button
                          type="button"
                          onClick={onJumpToHefeiWorkspace}
                          className="font-semibold text-[var(--accent-primary)] hover:underline cursor-pointer"
                        >
                          打开合肥工作台
                        </button>
                      ) : (
                        <a
                          href={c.claimUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-[var(--accent-primary)] hover:underline"
                        >
                          <span>认领 L2/L3</span>
                          <ExternalLink className="w-3 h-3" aria-hidden="true" />
                        </a>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export default AnhuiProvinceView;
