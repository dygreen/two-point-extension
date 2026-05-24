import { Coord, TransitPath, TransitSubPath, LaneSegment } from '../types/route';
import { ODSAY_KEY, ODSAY_BASE } from './config';

// ODsay class 값 → 호선 공식 색상
// ODsay subwayCode 기준 (searchPubTransPathT lane.subwayCode = loadLane lane.type)
// loadLane: class=2 → 지하철/광역철도, class=1 → 버스
const SUBWAY_COLORS: Record<number, string> = {
  1:   '#0052A4', // 1호선
  2:   '#009246', // 2호선
  3:   '#EF7C1C', // 3호선
  4:   '#00A5DE', // 4호선
  5:   '#996CAC', // 5호선
  6:   '#CD7C2F', // 6호선
  7:   '#747F00', // 7호선
  8:   '#E6186C', // 8호선 (핑크) — subwayCode=8 확인
  9:   '#BDB092', // 9호선
  21:  '#7CA8D5', // 인천1호선
  22:  '#F5A200', // 인천2호선
  100: '#0090D2', // 공항철도
  101: '#77C4A3', // 경의중앙선
  102: '#6EBF46', // 에버라인
  104: '#F5A200', // GTX-A (추정)
  105: '#D31145', // 신분당선
  106: '#BB8336', // 의정부경전철
  107: '#0054A6', // 서해선
  108: '#2DB84B', // 경춘선 — subwayCode=108 확인
  109: '#BB8336', // 우이신설선
  116: '#F5A200', // 수인분당선 — subwayCode=116 확인
};

const BUS_COLOR = '#FF6B35'; // 버스 공통 (주황)

/**
 * ODsay loadLane 응답 기준 (실측):
 *   class = 2 → 지하철/광역철도 (type = subwayCode)
 *   class = 1 → 버스
 */
function laneColor(laneClass: number, lineType: number): string {
  if (laneClass === 2) return SUBWAY_COLORS[lineType] ?? '#555555';
  return BUS_COLOR;
}

/**
 * ODsay 대중교통 길찾기 — 전체 경로 목록 반환
 * 노선 좌표(coords)는 빈 배열로 반환하고, 사용자가 경로 선택 시 loadTransitLane으로 별도 로드.
 */
export async function getTransitRoutes(origin: Coord, destination: Coord): Promise<TransitPath[]> {
  const url =
    `${ODSAY_BASE}/searchPubTransPathT` +
    `?SX=${origin.lng}&SY=${origin.lat}` +
    `&EX=${destination.lng}&EY=${destination.lat}` +
    `&OPT=0&SearchType=0&SearchPathType=0` +
    `&apiKey=${encodeURIComponent(ODSAY_KEY)}`;

  const res = await fetch(url);
  if (!res.ok) throw new Error(`ODsay 대중교통 경로 오류: ${res.status}`);
  const data = await res.json();

  if (data.result?.error) {
    throw new Error(data.result.error.msg ?? '대중교통 경로 오류');
  }
  if (!data.result?.path || data.result.path.length === 0) {
    throw new Error('대중교통 경로를 찾을 수 없습니다.');
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return data.result.path.map((path: any): TransitPath => {
    const { totalTime, payment, transferCount, mapObj } = path.info;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const subPaths: TransitSubPath[] = (path.subPath ?? []).map((sp: any) => {
      return {
        trafficType: sp.trafficType,
        distance: sp.distance ?? 0,
        sectionTime: sp.sectionTime ?? 0,
        stationCount: sp.stationCount ?? 0,
        stationName: sp.startName,
        endName: sp.endName,
        lane: sp.lane,
      };
    });
    return {
      totalTime,
      payment: payment ?? 0,
      transferCount: transferCount ?? 0,
      subPaths,
      segments: [], // 선택 시 loadTransitLane으로 채움
      mapObj: mapObj ?? '',
    };
  });
}

/** 선택한 경로의 노선 그래픽 좌표 로드 → 호선/버스별 색상 세그먼트 배열 */
export async function loadTransitLane(mapObj: string): Promise<LaneSegment[]> {
  if (!mapObj) return [];
  const url = `${ODSAY_BASE}/loadLane?mapObject=0:0@${mapObj}&apiKey=${encodeURIComponent(ODSAY_KEY)}`;
  const res = await fetch(url);
  if (!res.ok) return [];
  const data = await res.json();

  const segments: LaneSegment[] = [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (data.result?.lane ?? []).forEach((lane: any) => {
    const laneClass: number = lane.class ?? 2;
    const color = laneColor(laneClass, lane.type ?? 0);
    const kind: 'subway' | 'bus' = laneClass === 2 ? 'subway' : 'bus';
    const coords: number[][] = [];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (lane.section ?? []).forEach((section: any) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (section.graphPos ?? []).forEach((pos: any) => {
        coords.push([pos.x, pos.y]);
      });
    });
    if (coords.length > 0) segments.push({ coords, color, kind });
  });
  return segments;
}
