import { useEffect, useMemo, useRef, useState } from 'react';
import type { JSX } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { ChevronDown, ChevronUp, Layers, LocateFixed } from 'lucide-react';
import type {
  EmergencyTier,
  HefeiDistrict,
  TriageMode,
  UnifiedInstitution,
} from '../types/medical';
import { NIGHT_STATUS_LABELS, OWNERSHIP_LABELS } from '../utils/triage';
import {
  CHAO_LAKE_GEOJSON,
  HEFEI_CITY_CENTER,
  HEFEI_DEFAULT_ZOOM,
  HEFEI_DISTRICT_META,
  HEFEI_DISTRICTS_GEOJSON,
  URBAN_FUNCTIONAL_ZONES,
  type DistrictGeoProperties,
} from '../data/hefeiDistricts';

export interface HefeiMapProps {
  institutions: UnifiedInstitution[];
  selectedId: string | null;
  onSelect: (inst: UnifiedInstitution) => void;
  activeDistrict: HefeiDistrict | 'ALL';
  onSelectDistrict?: (district: HefeiDistrict | 'ALL') => void;
  triageMode: TriageMode;
}

type BasemapMode = 'standard' | 'vector';

const TIER_LABELS: Record<EmergencyTier, string> = {
  critical_center: '危重症救治中心',
  comprehensive_er: '综合急诊医院',
  specialty_er: '专科急诊/特定救治',
  basic_clinic_only: '社区门诊/公卫中心',
};

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

type MarkerVisualKind = 'critical' | 'public_er' | 'amber_specialty_private' | 'community';

function classifyMarker(inst: UnifiedInstitution): MarkerVisualKind {
  if (inst.emergencyTier === 'critical_center') {
    return 'critical';
  }
  if (inst.emergencyTier === 'basic_clinic_only') {
    return 'community';
  }
  if (
    inst.emergencyTier === 'specialty_er' ||
    inst.ownership === 'private_forprofit' ||
    inst.ownership === 'private_nonprofit_minfei' ||
    inst.ownership === 'needs_verification'
  ) {
    return 'amber_specialty_private';
  }
  return 'public_er';
}

function wrapWithTransparencyAlert(
  innerHtml: string,
  innerSize: number,
  transparencyFlag: UnifiedInstitution['transparencyFlag']
): { html: string; size: number } {
  if (transparencyFlag === 'opaque_risk') {
    const outerSize = innerSize + 10;
    const html = `
      <div style="position:relative;width:${outerSize}px;height:${outerSize}px;border-radius:9999px;border:2px solid #C81E1E;background:rgba(200,30,30,0.12);display:flex;align-items:center;justify-content:center;">
        ${innerHtml}
        <span style="position:absolute;top:-4px;right:-4px;width:14px;height:14px;border-radius:9999px;background:#C81E1E;border:1.5px solid #FFFFFF;display:flex;align-items:center;justify-content:center;" aria-hidden="true">
          <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
            <path d="M4 1.4V4.6M4 6.2V6.6" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round"/>
          </svg>
        </span>
      </div>
    `;
    return { html, size: outerSize };
  }

  if (transparencyFlag === 'discrepancy_warning') {
    const outerSize = innerSize + 8;
    const html = `
      <div style="position:relative;width:${outerSize}px;height:${outerSize}px;border-radius:9999px;border:1.5px dashed #B45309;background:rgba(180,83,9,0.08);display:flex;align-items:center;justify-content:center;">
        ${innerHtml}
      </div>
    `;
    return { html, size: outerSize };
  }

  return { html: innerHtml, size: innerSize };
}

function buildMarkerIcon(
  inst: UnifiedInstitution,
  isSelected: boolean,
  prominentCommunity: boolean
): { icon: L.DivIcon; zIndexOffset: number } {
  const kind = classifyMarker(inst);
  const isApprox = inst.coordinatePrecision === 'approx_district';
  const isOpaque = inst.transparencyFlag === 'opaque_risk';
  const ringStyle = isSelected
    ? 'box-shadow:0 0 0 3px #0F2137, 0 2px 8px rgba(15,33,55,0.35);'
    : 'box-shadow:0 1px 4px rgba(15,33,55,0.28);';

  if (kind === 'critical') {
    const size = isSelected ? 28 : 24;
    const innerHtml = `
      <div style="position:relative;width:${size}px;height:${size}px;display:flex;align-items:center;justify-content:center;">
        <span style="position:absolute;inset:0;border-radius:9999px;background:rgba(200,30,30,0.22);border:1.5px solid rgba(200,30,30,0.55);"></span>
        <span style="position:relative;width:${size - 8}px;height:${size - 8}px;border-radius:9999px;background:#C81E1E;border:2px solid #FFFFFF;display:flex;align-items:center;justify-content:center;${ringStyle}">
          <span style="width:6px;height:6px;border-radius:9999px;background:#FFFFFF;"></span>
        </span>
      </div>
    `;
    const wrapped = wrapWithTransparencyAlert(innerHtml, size, inst.transparencyFlag);
    return {
      icon: L.divIcon({
        className: 'hefei-marker-critical',
        html: wrapped.html,
        iconSize: [wrapped.size, wrapped.size],
        iconAnchor: [wrapped.size / 2, wrapped.size / 2],
        popupAnchor: [0, -wrapped.size / 2],
      }),
      zIndexOffset: isSelected ? 950 : isOpaque ? 650 : 600,
    };
  }

  if (kind === 'public_er') {
    const size = isSelected ? 24 : 20;
    const innerHtml = `
      <div style="width:${size}px;height:${size}px;border-radius:6px;background:#0B5D6B;border:2px solid #FFFFFF;display:flex;align-items:center;justify-content:center;${ringStyle}">
        <svg width="11" height="11" viewBox="0 0 12 12" fill="none" aria-hidden="true">
          <path d="M6 1.5V10.5M1.5 6H10.5" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round"/>
        </svg>
      </div>
    `;
    const wrapped = wrapWithTransparencyAlert(innerHtml, size, inst.transparencyFlag);
    return {
      icon: L.divIcon({
        className: 'hefei-marker-public-er',
        html: wrapped.html,
        iconSize: [wrapped.size, wrapped.size],
        iconAnchor: [wrapped.size / 2, wrapped.size / 2],
        popupAnchor: [0, -wrapped.size / 2],
      }),
      zIndexOffset: isSelected ? 950 : isOpaque ? 480 : 420,
    };
  }

  if (kind === 'amber_specialty_private') {
    const size = isSelected ? 22 : 18;
    const inner = size - 4;
    const innerHtml = `
      <div style="width:${size}px;height:${size}px;display:flex;align-items:center;justify-content:center;">
        <div style="width:${inner}px;height:${inner}px;transform:rotate(45deg);border-radius:3px;background:#B45309;border:2px solid #FFFFFF;${ringStyle}"></div>
      </div>
    `;
    const wrapped = wrapWithTransparencyAlert(innerHtml, size, inst.transparencyFlag);
    return {
      icon: L.divIcon({
        className: 'hefei-marker-amber',
        html: wrapped.html,
        iconSize: [wrapped.size, wrapped.size],
        iconAnchor: [wrapped.size / 2, wrapped.size / 2],
        popupAnchor: [0, -wrapped.size / 2],
      }),
      zIndexOffset: isSelected ? 950 : isOpaque ? 380 : 320,
    };
  }

  // community (basic_clinic_only)
  const isPrivateOrPending =
    inst.ownership === 'private_nonprofit_minfei' ||
    inst.ownership === 'private_forprofit' ||
    inst.ownership === 'needs_verification';
  const dotColor = isPrivateOrPending ? '#B45309' : '#0F766E';
  const showProminent = isSelected || prominentCommunity || !isApprox || isOpaque;
  const size = isSelected ? 18 : showProminent ? 14 : 8;
  const opacity = isSelected ? 1 : showProminent ? 0.94 : 0.38;
  const dashedOuter = isApprox
    ? `border:1.5px dashed ${dotColor};background:rgba(255,255,255,0.85);`
    : `border:1.5px solid #FFFFFF;background:${dotColor};`;

  const innerHtml = isApprox
    ? `
      <div style="width:${size}px;height:${size}px;border-radius:9999px;display:flex;align-items:center;justify-content:center;opacity:${opacity};${dashedOuter}${isSelected ? 'box-shadow:0 0 0 3px #0F2137;' : ''}">
        <span style="width:${Math.max(4, Math.floor(size * 0.45))}px;height:${Math.max(4, Math.floor(size * 0.45))}px;border-radius:9999px;background:${dotColor};"></span>
      </div>
    `
    : `
      <div style="width:${size}px;height:${size}px;border-radius:9999px;opacity:${opacity};${dashedOuter}${ringStyle}"></div>
    `;

  const wrapped = wrapWithTransparencyAlert(innerHtml, size, inst.transparencyFlag);
  return {
    icon: L.divIcon({
      className: 'hefei-marker-community',
      html: wrapped.html,
      iconSize: [wrapped.size, wrapped.size],
      iconAnchor: [wrapped.size / 2, wrapped.size / 2],
      popupAnchor: [0, -wrapped.size / 2],
    }),
    zIndexOffset: isSelected ? 950 : isOpaque ? 260 : showProminent ? 180 : 60,
  };
}

function buildPopupHtml(inst: UnifiedInstitution): string {
  const ownershipText = OWNERSHIP_LABELS[inst.ownership];
  const tierText = TIER_LABELS[inst.emergencyTier];

  const capabilityItems: string[] = [];
  if (inst.capabilities?.ecmoAdult === true) capabilityItems.push('成人ECMO');
  if (inst.capabilities?.ecmoPediatric === true) capabilityItems.push('儿童ECMO');
  if (inst.capabilities?.picu === true) capabilityItems.push('PICU');
  if (inst.capabilities?.nicu === true) capabilityItems.push('NICU');
  if (inst.capabilities?.pediatricEr24h === true) capabilityItems.push('24h儿科急诊');
  if (inst.capabilities?.adultEr24h === true) capabilityItems.push('24h成人急诊');

  const nightText = inst.nightStatus ? NIGHT_STATUS_LABELS[inst.nightStatus] : null;
  const phoneDisplay = inst.emergencyPhone || inst.phone;

  const transparencyHtml =
    inst.transparencyFlag === 'opaque_risk'
      ? `<div style="margin-top:8px;padding:7px 9px;border-radius:6px;background:#FEF2F2;border:1px solid #FCA5A5;color:#991B1B;font-size:13px;line-height:1.45;">
           <div style="font-weight:700;">信息不透明 · 存在风险</div>
           ${
             inst.transparencyIssueDetail
               ? `<div style="margin-top:2px;">${escapeHtml(inst.transparencyIssueDetail)}</div>`
               : ''
           }
         </div>`
      : inst.transparencyFlag === 'discrepancy_warning'
      ? `<div style="margin-top:8px;padding:7px 9px;border-radius:6px;background:#FFFBEB;border:1px solid #FCD34D;color:#92400E;font-size:13px;line-height:1.45;">
           <div style="font-weight:700;">存在口径不一致</div>
           ${
             inst.transparencyIssueDetail
               ? `<div style="margin-top:2px;">${escapeHtml(inst.transparencyIssueDetail)}</div>`
               : ''
           }
         </div>`
      : '';

  const confusionHtml = inst.confusionWarning
    ? `<div style="margin-top:6px;padding:6px 8px;border-radius:6px;background:#FEF3C7;border:1px solid #F59E0B;color:#92400E;font-size:13px;line-height:1.45;">
         <strong>混名提示:</strong> ${escapeHtml(inst.confusionWarning)}
       </div>`
    : '';

  const approxHtml =
    inst.coordinatePrecision === 'approx_district'
      ? `<div style="margin-top:6px;padding:5px 8px;border-radius:6px;background:#EEF2F6;border:1px solid #DCE3EB;color:#475B6F;font-size:13px;line-height:1.4;">
           坐标精度: 区级示意位置(非精确门牌坐标)
         </div>`
      : '';

  return `
    <div style="min-width:240px;max-width:300px;color:#0F2137;font-size:13px;line-height:1.5;">
      <div style="font-size:14px;font-weight:700;color:#0F2137;line-height:1.35;">${escapeHtml(inst.name)}</div>
      <div style="margin-top:3px;color:#475B6F;font-size:13px;">
        ${escapeHtml(inst.district)} · ${escapeHtml(inst.level)} · ${escapeHtml(tierText)}
      </div>
      ${transparencyHtml}
      <div style="margin-top:6px;padding-top:6px;border-top:1px solid #DCE3EB;">
        <div><strong>办医性质:</strong> ${escapeHtml(ownershipText)}</div>
        ${
          inst.creditCode
            ? `<div style="margin-top:2px;font-variant-numeric:tabular-nums;"><strong>信用代码:</strong> ${escapeHtml(inst.creditCode)}</div>`
            : ''
        }
        ${
          capabilityItems.length > 0
            ? `<div style="margin-top:2px;"><strong>核心能力:</strong> ${escapeHtml(capabilityItems.join(' / '))}</div>`
            : ''
        }
        ${
          nightText
            ? `<div style="margin-top:2px;"><strong>夜间状态:</strong> ${escapeHtml(nightText)}</div>`
            : ''
        }
        ${
          phoneDisplay
            ? `<div style="margin-top:2px;font-variant-numeric:tabular-nums;"><strong>电话:</strong> ${escapeHtml(phoneDisplay)}</div>`
            : ''
        }
      </div>
      ${confusionHtml}
      ${approxHtml}
      <div style="margin-top:10px;">
        <button
          type="button"
          data-action="open-detail"
          style="width:100%;padding:7px 12px;border-radius:6px;background:#0B5D6B;color:#FFFFFF;font-size:13px;font-weight:600;border:none;cursor:pointer;text-align:center;"
        >
          查看完整详情
        </button>
      </div>
    </div>
  `;
}

export function HefeiMap({
  institutions,
  selectedId,
  onSelect,
  activeDistrict,
  onSelectDistrict,
  triageMode,
}: HefeiMapProps): JSX.Element {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const districtLayerRef = useRef<L.GeoJSON<DistrictGeoProperties> | null>(null);
  const zoneLayerRef = useRef<L.LayerGroup | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const markerByIdRef = useRef<Map<string, L.Marker>>(new Map());

  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const onSelectDistrictRef = useRef(onSelectDistrict);
  onSelectDistrictRef.current = onSelectDistrict;
  const activeDistrictRef = useRef(activeDistrict);
  activeDistrictRef.current = activeDistrict;
  const prevSelectedIdRef = useRef<string | null>(null);
  const prevDistrictRef = useRef<HefeiDistrict | 'ALL'>(activeDistrict);

  const [basemapMode, setBasemapMode] = useState<BasemapMode>('standard');
  const [tileOffline, setTileOffline] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(HEFEI_DEFAULT_ZOOM);
  const [legendOpen, setLegendOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  );

  // Initialize Leaflet map once
  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const map = L.map(el, {
      center: HEFEI_CITY_CENTER,
      zoom: HEFEI_DEFAULT_ZOOM,
      minZoom: 9,
      maxZoom: 18,
      zoomControl: false,
      attributionControl: true,
    });

    L.control.zoom({ position: 'topright' }).addTo(map);
    map.attributionControl.setPrefix(false);

    // Custom panes for clean z-ordering
    const geoPane = map.createPane('hefei-districts');
    geoPane.style.zIndex = '250';
    const lakePane = map.createPane('hefei-lake');
    lakePane.style.zIndex = '260';
    const zonePane = map.createPane('hefei-zones');
    zonePane.style.zIndex = '350';

    // Online CartoDB Positron tile layer
    const tileLayer = L.tileLayer(
      'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',
      {
        subdomains: 'abcd',
        maxZoom: 19,
        attribution: 'OpenStreetMap / CARTO',
      }
    );
    tileLayer.on('tileerror', () => {
      setTileOffline(true);
    });
    tileLayer.on('tileload', () => {
      setTileOffline(false);
    });
    tileLayer.addTo(map);
    tileLayerRef.current = tileLayer;

    // Local district GeoJSON polygons (always visible so map never appears blank)
    const districtLayer = L.geoJSON(HEFEI_DISTRICTS_GEOJSON, {
      pane: 'hefei-districts',
      style: () => ({
        color: '#64748B',
        weight: 1.4,
        opacity: 0.75,
        fillColor: '#F1F5F9',
        fillOpacity: 0.22,
      }),
      onEachFeature: (feature, layer) => {
        const props = feature.properties as DistrictGeoProperties;
        layer.bindTooltip(props.name, {
          direction: 'center',
          className: 'hefei-district-tooltip',
          sticky: false,
        });
        layer.on('click', () => {
          const next = activeDistrictRef.current === props.name ? 'ALL' : props.name;
          onSelectDistrictRef.current?.(next);
        });
      },
    }).addTo(map);
    districtLayerRef.current = districtLayer;

    // Chao Lake water polygon
    L.geoJSON(CHAO_LAKE_GEOJSON, {
      pane: 'hefei-lake',
      interactive: false,
      style: () => ({
        color: '#93C5FD',
        weight: 1.2,
        opacity: 0.9,
        fillColor: '#DBEAFE',
        fillOpacity: 0.78,
      }),
    }).addTo(map);

    const zoneLayer = L.layerGroup().addTo(map);
    zoneLayerRef.current = zoneLayer;

    const markersLayer = L.layerGroup().addTo(map);
    markersLayerRef.current = markersLayer;

    const handleZoomEnd = () => {
      setZoomLevel(map.getZoom());
    };
    map.on('zoomend', handleZoomEnd);

    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize({ animate: false });
    });
    resizeObserver.observe(el);

    mapRef.current = map;

    return () => {
      map.off('zoomend', handleZoomEnd);
      resizeObserver.disconnect();
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      districtLayerRef.current = null;
      zoneLayerRef.current = null;
      markersLayerRef.current = null;
      markerByIdRef.current.clear();
    };
  }, []);

  // Update basemap mode & district polygon styles
  useEffect(() => {
    const map = mapRef.current;
    const tileLayer = tileLayerRef.current;
    const districtLayer = districtLayerRef.current;
    if (!map || !tileLayer || !districtLayer) return;

    if (basemapMode === 'standard') {
      if (!map.hasLayer(tileLayer)) {
        tileLayer.addTo(map);
      }
    } else if (map.hasLayer(tileLayer)) {
      map.removeLayer(tileLayer);
    }

    const activeMeta = activeDistrict !== 'ALL' ? HEFEI_DISTRICT_META[activeDistrict] : null;
    const highlightedAdmin = activeMeta?.parentAdmin ?? (activeDistrict !== 'ALL' ? activeDistrict : null);

    districtLayer.eachLayer((layer) => {
      const geoLayer = layer as L.Path & { feature?: GeoJSON.Feature<GeoJSON.Polygon, DistrictGeoProperties> };
      const districtName = geoLayer.feature?.properties?.name;
      const isActive = districtName === highlightedAdmin;
      const isVector = basemapMode === 'vector' || tileOffline;

      geoLayer.setStyle({
        color: isActive ? '#0B5D6B' : isVector ? '#64748B' : '#94A3B8',
        weight: isActive ? 2.4 : isVector ? 1.5 : 1.2,
        opacity: isActive ? 0.95 : 0.78,
        fillColor: isActive ? '#E6F3F5' : isVector ? '#F8FAFC' : '#F1F5F9',
        fillOpacity: isActive ? (isVector ? 0.82 : 0.35) : isVector ? 0.92 : 0.18,
      });
    });
  }, [basemapMode, activeDistrict, tileOffline]);

  // Render urban functional zone markers (政务区, 高新区, 经开区, 滨湖新区, 新站区)
  useEffect(() => {
    const zoneLayer = zoneLayerRef.current;
    if (!zoneLayer) return;
    zoneLayer.clearLayers();

    const showFunctionalLabels = zoomLevel >= 11 || basemapMode === 'vector';
    if (!showFunctionalLabels) return;

    for (const zone of URBAN_FUNCTIONAL_ZONES) {
      const isActive = activeDistrict === zone.name;
      const icon = L.divIcon({
        className: 'hefei-zone-label',
        html: `<button type="button" style="padding:2px 7px;border-radius:4px;font-size:13px;font-weight:${isActive ? 700 : 600};line-height:1.3;white-space:nowrap;cursor:pointer;border:1px solid ${isActive ? '#0B5D6B' : '#CBD5E1'};background:${isActive ? '#0B5D6B' : 'rgba(255,255,255,0.92)'};color:${isActive ? '#FFFFFF' : '#334155'};box-shadow:0 1px 3px rgba(15,33,55,0.12);">${zone.name}</button>`,
        iconSize: [68, 24],
        iconAnchor: [34, 12],
      });
      const zoneMarker = L.marker([zone.lat, zone.lng], {
        icon,
        pane: 'hefei-zones',
        zIndexOffset: isActive ? 200 : 50,
      });
      zoneMarker.on('click', () => {
        const next = activeDistrictRef.current === zone.name ? 'ALL' : zone.name;
        onSelectDistrictRef.current?.(next);
      });
      zoneMarker.addTo(zoneLayer);
    }
  }, [zoomLevel, basemapMode, activeDistrict]);

  const prominentCommunity = useMemo(() => {
    return zoomLevel >= 12 || activeDistrict !== 'ALL' || triageMode === 'community_only';
  }, [zoomLevel, activeDistrict, triageMode]);

  const hasDimmedApproxCommunity = useMemo(() => {
    if (prominentCommunity) return false;
    return institutions.some(
      (inst) =>
        inst.emergencyTier === 'basic_clinic_only' &&
        inst.coordinatePrecision === 'approx_district'
    );
  }, [institutions, prominentCommunity]);

  // Render institution markers
  useEffect(() => {
    const markersLayer = markersLayerRef.current;
    if (!markersLayer) return;

    markersLayer.clearLayers();
    markerByIdRef.current.clear();

    for (const inst of institutions) {
      const isSelected = inst.id === selectedId;
      const { icon, zIndexOffset } = buildMarkerIcon(inst, isSelected, prominentCommunity);

      const marker = L.marker([inst.coordinates.lat, inst.coordinates.lng], {
        icon,
        zIndexOffset,
        title: inst.name,
      });

      marker.bindPopup(buildPopupHtml(inst), {
        maxWidth: 310,
        minWidth: 230,
        closeButton: true,
      });

      marker.on('popupopen', (e) => {
        const popupEl = e.popup.getElement();
        if (!popupEl) return;
        const btn = popupEl.querySelector<HTMLButtonElement>('[data-action="open-detail"]');
        if (btn) {
          btn.onclick = () => {
            onSelectRef.current(inst);
          };
        }
      });

      marker.addTo(markersLayer);
      markerByIdRef.current.set(inst.id, marker);
    }
  }, [institutions, selectedId, prominentCommunity]);

  // Fly to selected institution when selectedId changes
  useEffect(() => {
    if (prevSelectedIdRef.current === selectedId) return;
    prevSelectedIdRef.current = selectedId;

    const map = mapRef.current;
    if (!map || !selectedId) return;

    const target = institutions.find((i) => i.id === selectedId);
    if (!target) return;

    const targetZoom = Math.max(map.getZoom(), 14);
    const reduced = prefersReducedMotion();
    const marker = markerByIdRef.current.get(selectedId);
    const alreadyClose =
      map.getCenter().distanceTo([target.coordinates.lat, target.coordinates.lng]) < 5 &&
      map.getZoom() === targetZoom;

    if (alreadyClose || reduced) {
      if (!alreadyClose) {
        map.flyTo([target.coordinates.lat, target.coordinates.lng], targetZoom, {
          animate: false,
          duration: 0,
        });
      }
      if (marker && !marker.isPopupOpen()) {
        marker.openPopup();
      }
      return;
    }

    map.once('moveend', () => {
      if (mapRef.current && marker && markerByIdRef.current.get(selectedId) === marker) {
        if (!marker.isPopupOpen()) {
          marker.openPopup();
        }
      }
    });

    map.flyTo([target.coordinates.lat, target.coordinates.lng], targetZoom, {
      animate: true,
      duration: 0.55,
    });
  }, [selectedId, institutions]);

  // Fly to activeDistrict when activeDistrict changes
  useEffect(() => {
    if (prevDistrictRef.current === activeDistrict) return;
    prevDistrictRef.current = activeDistrict;

    const map = mapRef.current;
    if (!map) return;

    const reduced = prefersReducedMotion();
    if (activeDistrict === 'ALL') {
      map.flyTo(HEFEI_CITY_CENTER, HEFEI_DEFAULT_ZOOM, {
        animate: !reduced,
        duration: reduced ? 0 : 0.55,
      });
      return;
    }

    const meta = HEFEI_DISTRICT_META[activeDistrict];
    if (meta) {
      map.flyTo([meta.lat, meta.lng], meta.zoom, {
        animate: !reduced,
        duration: reduced ? 0 : 0.55,
      });
    }
  }, [activeDistrict]);

  const handleResetView = () => {
    const map = mapRef.current;
    if (!map) return;
    const reduced = prefersReducedMotion();
    if (activeDistrict !== 'ALL' && onSelectDistrict) {
      onSelectDistrict('ALL');
    }
    map.flyTo(HEFEI_CITY_CENTER, HEFEI_DEFAULT_ZOOM, {
      animate: !reduced,
      duration: reduced ? 0 : 0.45,
    });
  };

  return (
    <div
      className="relative w-full h-full min-h-[420px] rounded-lg overflow-hidden border border-[var(--border-hairline)] bg-[var(--bg-subtle)]"
      aria-label="合肥急救与医疗资源分布地图"
    >
      <div ref={containerRef} className="w-full h-full min-h-[420px]" />

      {/* Top-left controls: Basemap segmented switch + Reset view */}
      <div className="absolute top-3 left-3 z-[450] flex flex-wrap items-center gap-2 pointer-events-none">
        <div
          role="tablist"
          aria-label="底图模式切换"
          className="pointer-events-auto inline-flex items-center rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)]/95 p-0.5 shadow-sm"
        >
          <button
            type="button"
            role="tab"
            aria-selected={basemapMode === 'standard'}
            onClick={() => setBasemapMode('standard')}
            className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1.5 text-[13px] font-medium transition-colors duration-150 cursor-pointer ${
              basemapMode === 'standard'
                ? 'bg-[var(--accent-primary)] text-white'
                : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
            }`}
          >
            <Layers className="w-3.5 h-3.5" aria-hidden="true" />
            标准底图
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={basemapMode === 'vector'}
            onClick={() => setBasemapMode('vector')}
            className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1.5 text-[13px] font-medium transition-colors duration-150 cursor-pointer ${
              basemapMode === 'vector'
                ? 'bg-[var(--accent-primary)] text-white'
                : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
            }`}
          >
            纯净区划图
          </button>
        </div>

        <button
          type="button"
          onClick={handleResetView}
          className="pointer-events-auto inline-flex items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)]/95 px-2.5 py-1.5 text-[13px] font-medium text-[var(--ink-primary)] shadow-sm hover:bg-[var(--bg-subtle)] transition-colors duration-150 cursor-pointer"
          title="回到合肥全城视角"
        >
          <LocateFixed className="w-3.5 h-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
          全城视角
        </button>
      </div>

      {/* Offline or zoom-hint notice */}
      {(tileOffline || hasDimmedApproxCommunity) && (
        <div className="absolute top-14 left-3 z-[440] pointer-events-none max-w-[290px]">
          <div className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)]/95 px-2.5 py-1.5 text-[13px] text-[var(--ink-secondary)] shadow-sm">
            {tileOffline
              ? '在线底图未加载，当前已自动切换为本地合肥行政区划底图'
              : '放大地图或选择区县，可清晰展开约位社区卫生服务中心点位'}
          </div>
        </div>
      )}

      {/* Bottom-left collapsible legend */}
      <div className="absolute bottom-3 left-3 z-[450] max-w-[280px]">
        <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]/95 shadow-sm overflow-hidden">
          <button
            type="button"
            onClick={() => setLegendOpen((prev) => !prev)}
            aria-expanded={legendOpen}
            className="w-full flex items-center justify-between gap-3 px-3 py-2 text-[13px] font-semibold text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)] transition-colors duration-150 cursor-pointer"
          >
            <span className="tabular-nums">图例 ({institutions.length} 处)</span>
            {legendOpen ? (
              <ChevronDown className="w-4 h-4 text-[var(--ink-secondary)]" aria-hidden="true" />
            ) : (
              <ChevronUp className="w-4 h-4 text-[var(--ink-secondary)]" aria-hidden="true" />
            )}
          </button>

          {legendOpen && (
            <div className="px-3 pb-2.5 pt-1 border-t border-[var(--border-hairline)] space-y-1.5 text-[13px] text-[var(--ink-primary)]">
              <div className="flex items-center gap-2">
                <span
                  className="inline-block w-3.5 h-3.5 rounded-full bg-[#C81E1E] border-2 border-white shadow-sm shrink-0"
                  aria-hidden="true"
                />
                <span>危重症中心 (ECMO / PICU / NICU)</span>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className="inline-flex items-center justify-center w-3.5 h-3.5 rounded-[3px] bg-[#0B5D6B] shrink-0"
                  aria-hidden="true"
                >
                  <svg width="9" height="9" viewBox="0 0 12 12" fill="none">
                    <path d="M6 1.5V10.5M1.5 6H10.5" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
                  </svg>
                </span>
                <span>公立综合急诊医院</span>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className="inline-block w-3 h-3 rotate-45 rounded-[2px] bg-[#B45309] shrink-0 ml-0.5"
                  aria-hidden="true"
                />
                <span>专科急诊 / 民营 / 待核验医院</span>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className="inline-block w-3.5 h-3.5 rounded-full border border-dashed border-[#0F766E] bg-white shrink-0"
                  aria-hidden="true"
                />
                <span>社区中心 (虚线框为区级示意坐标)</span>
              </div>
              <div className="flex items-center gap-2 text-[#991B1B]">
                <span
                  className="inline-flex items-center justify-center w-4 h-4 rounded-full border-2 border-[#C81E1E] bg-[#FEF2F2] shrink-0"
                  aria-hidden="true"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-[#C81E1E]" />
                </span>
                <span>红圈警示: 信息不透明 · 存在风险</span>
              </div>
              <div className="flex items-center gap-2 pt-0.5 text-[var(--ink-secondary)]">
                <span
                  className="inline-block w-3.5 h-2.5 rounded-[2px] bg-[#DBEAFE] border border-[#93C5FD] shrink-0"
                  aria-hidden="true"
                />
                <span>巢湖水体 (点击行政区划可按区筛选)</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default HefeiMap;
