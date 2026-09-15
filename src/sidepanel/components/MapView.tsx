import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { setWorkerUrl } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import '@maplibre/maplibre-gl-leaflet';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import type { Coord, LaneSegment, RouteMode } from '../../types/route';

setWorkerUrl(maplibreWorkerUrl);

// OSM.org 공개 타일 서버는 쓸 수 없지만, 같은 OSM 데이터를 OSM Bright 스타일로 렌더한다.
const OPENFREEMAP_STYLE = 'https://tiles.openfreemap.org/styles/bright';

/** 한국 지도에서는 쓰이지 않고, 속성 타입이 안 맞아 MapLibre 경고만 내는 미국 고속도로 표지 레이어 */
const US_SHIELD_LAYER_IDS = new Set([
  'highway-shield-non-us',
  'highway-shield-us-interstate',
  'road_shield_us',
]);

async function loadBasemapStyle(): Promise<object> {
  const res = await fetch(OPENFREEMAP_STYLE);
  if (!res.ok) throw new Error(`Failed to load map style: ${res.status}`);
  const style = (await res.json()) as { layers?: Array<{ id?: string }> };
  if (Array.isArray(style.layers)) {
    style.layers = style.layers.filter((layer) => !US_SHIELD_LAYER_IDS.has(layer.id ?? ''));
  }
  return style;
}

interface Props {
  origin: Coord | null;
  destination: Coord | null;
  path: number[][] | null;       // 자동차 경로 [[lng, lat], ...]
  segments: LaneSegment[] | null; // 대중교통 색상별 세그먼트
  mode: RouteMode;
}

const SEOUL_CENTER: [number, number] = [37.5665, 126.978];

export function MapView({ origin, destination, path, segments, mode }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layersRef = useRef<L.Layer[]>([]);

  // 지도 초기화 (최초 1회)
  useEffect(() => {
    const container = containerRef.current;
    if (!container || mapRef.current) return;

    // Leaflet이 동일 컨테이너를 이미 초기화했는지 확인 (StrictMode 이중 마운트 대응)
    if ((container as HTMLElement & { _leaflet_id?: number })._leaflet_id) {
      return;
    }

    const map = L.map(container, {
      center: SEOUL_CENTER,
      zoom: 12,
      zoomControl: true,
    });

    map.attributionControl.addAttribution(
      '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> © <a href="https://openfreemap.org/">OpenFreeMap</a>',
    );

    mapRef.current = map;

    let cancelled = false;
    void loadBasemapStyle()
      .then((style) => {
        if (cancelled) return;
        L.maplibreGL({ style, attributionControl: false }).addTo(map);
      })
      .catch(() => {
        if (cancelled) return;
        L.maplibreGL({ style: OPENFREEMAP_STYLE, attributionControl: false }).addTo(map);
      });

    return () => {
      cancelled = true;
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // 경로/마커 업데이트
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    // 기존 레이어 제거
    layersRef.current.forEach((layer) => layer.remove());
    layersRef.current = [];

    if (!origin || !destination) return;

    const originLatLng = L.latLng(origin.lat, origin.lng);
    const destLatLng = L.latLng(destination.lat, destination.lng);

    // 출발지 마커 (초록)
    const originMarker = L.circleMarker(originLatLng, {
      radius: 9,
      fillColor: '#2e7d32',
      color: '#fff',
      weight: 2,
      opacity: 1,
      fillOpacity: 1,
    }).bindTooltip('출발지', { permanent: false });

    // 도착지 마커 (파랑)
    const destMarker = L.circleMarker(destLatLng, {
      radius: 9,
      fillColor: '#1565c0',
      color: '#fff',
      weight: 2,
      opacity: 1,
      fillOpacity: 1,
    }).bindTooltip('도착지', { permanent: false });

    originMarker.addTo(map);
    destMarker.addTo(map);
    layersRef.current = [originMarker, destMarker];

    const allLatLngs: L.LatLng[] = [];

    // 자동차 경로: 단색 폴리라인
    if (path && path.length > 1) {
      const latlngs = path.map(([lng, lat]) => L.latLng(lat, lng));
      const poly = L.polyline(latlngs, {
        color: '#3a86ff',
        weight: 5,
        opacity: 0.85,
        lineJoin: 'round',
        lineCap: 'round',
      }).addTo(map);
      layersRef.current.push(poly);
      allLatLngs.push(...latlngs);
    }

    // 대중교통 경로: 버스 먼저, 지하철 나중 순으로 렌더 (지하철이 위에 표시됨)
    if (segments && segments.length > 0) {
      const sorted = [...segments].sort((a, b) => {
        if (a.kind === 'bus' && b.kind === 'subway') return -1;
        if (a.kind === 'subway' && b.kind === 'bus') return 1;
        return 0;
      });
      sorted.forEach((seg) => {
        if (seg.coords.length < 2) return;
        const latlngs = seg.coords.map(([lng, lat]) => L.latLng(lat, lng));
        const isSubway = seg.kind === 'subway';
        const poly = L.polyline(latlngs, {
          color: seg.color,
          weight: isSubway ? 7 : 4,
          opacity: isSubway ? 1 : 0.75,
          lineJoin: 'round',
          lineCap: 'round',
        }).addTo(map);
        layersRef.current.push(poly);
        allLatLngs.push(...latlngs);
      });
    }

    if (allLatLngs.length > 0) {
      const bounds = L.latLngBounds([originLatLng, destLatLng, ...allLatLngs]);
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 16 });
    } else {
      map.fitBounds(L.latLngBounds([originLatLng, destLatLng]), {
        padding: [60, 60],
        maxZoom: 14,
      });
    }
  }, [origin, destination, path, segments, mode]);

  return <div ref={containerRef} className="map-view" />;
}
