import { Coord, CarRoute } from '../types/route';
import { KAKAO_REST_KEY, KAKAO_NAVI_BASE } from './config';

/**
 * 다음 평일 오전 8시의 날짜시각 문자열 반환 (YYYYMMDDHHmm)
 * 카카오모빌리티 departure_time 파라미터에 사용.
 */
export function getNextWeekdayRushHour(): string {
  const now = new Date();
  const day = now.getDay(); // 0=일, 1=월 … 6=토

  // 이미 평일이고 아직 8시 이전이면 오늘 사용, 그 외엔 다음 평일로 이동
  let daysToAdd = 0;
  if (day === 0) daysToAdd = 1;       // 일 → 월
  else if (day === 6) daysToAdd = 2;  // 토 → 월
  else if (now.getHours() >= 8) {     // 오늘 출근 시간 지남
    daysToAdd = day === 5 ? 3 : 1;    // 금 → 월, 그 외 → 다음날
  }

  const target = new Date(now);
  target.setDate(target.getDate() + daysToAdd);
  target.setHours(8, 0, 0, 0);

  const yyyy = target.getFullYear();
  const mm = String(target.getMonth() + 1).padStart(2, '0');
  const dd = String(target.getDate()).padStart(2, '0');
  return `${yyyy}${mm}${dd}0800`;
}

/**
 * 카카오모빌리티 자동차 길찾기
 * @param departureTime YYYYMMDDHHmm 형식 — 미지정 시 현재 시각 기준
 */
export async function getCarRoute(
  origin: Coord,
  destination: Coord,
  departureTime?: string,
): Promise<CarRoute> {
  let url =
    `${KAKAO_NAVI_BASE}/directions` +
    `?origin=${origin.lng},${origin.lat}` +
    `&destination=${destination.lng},${destination.lat}` +
    `&priority=RECOMMEND`;

  if (departureTime) {
    url += `&departure_time=${departureTime}`;
  }

  const res = await fetch(url, {
    headers: { Authorization: `KakaoAK ${KAKAO_REST_KEY}` },
  });

  if (!res.ok) throw new Error(`카카오 자동차 경로 오류: ${res.status}`);

  const data = await res.json();
  if (!data.routes || data.routes.length === 0 || data.routes[0].result_code !== 0) {
    throw new Error('자동차 경로를 찾을 수 없습니다.');
  }

  const route = data.routes[0];
  const { distance, duration } = route.summary;

  const path: number[][] = [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (route.sections ?? []).forEach((section: any) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (section.roads ?? []).forEach((road: any) => {
      const v: number[] = road.vertexes ?? [];
      for (let i = 0; i + 1 < v.length; i += 2) {
        path.push([v[i], v[i + 1]]);
      }
    });
  });

  return { distance, duration, path };
}
