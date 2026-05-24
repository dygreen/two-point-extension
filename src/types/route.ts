export interface Coord {
  lng: number; // 경도 (x)
  lat: number; // 위도 (y)
}

export interface PlaceResult {
  name: string;
  address: string;
  coord: Coord;
}

export interface CarRoute {
  distance: number; // meters
  duration: number; // seconds
  path: number[][]; // [[lng, lat], ...]
}

export interface TransitSubPath {
  trafficType: number; // 1: 지하철, 2: 버스, 3: 도보
  distance: number; // meters
  sectionTime: number; // minutes
  stationCount?: number; // 경유 역/정류장 수
  stationName?: string; // 출발 역/정류장
  endName?: string;     // 도착 역/정류장
  lane?: Array<{ name: string; busNo?: string }>;
}

/** 호선/버스 노선 하나의 좌표+색상 묶음 */
export interface LaneSegment {
  coords: number[][];        // [[lng, lat], ...]
  color: string;             // hex color
  kind: 'subway' | 'bus';   // 지하철/버스 구분 (렌더 순서·스타일용)
}

export interface TransitPath {
  totalTime: number; // minutes
  payment: number; // 원
  transferCount: number;
  subPaths: TransitSubPath[];
  segments: LaneSegment[]; // 색상별 세그먼트 — 선택 시 lazy load
  mapObj: string;          // ODsay loadLane 호출용 식별자
}

export type RouteMode = 'car' | 'transit';
