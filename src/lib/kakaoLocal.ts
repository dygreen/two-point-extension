import { PlaceResult } from '../types/route';
import { KAKAO_REST_KEY, KAKAO_LOCAL_BASE } from './config';

function kakaoHeaders(): HeadersInit {
  return { Authorization: `KakaoAK ${KAKAO_REST_KEY}` };
}

/** 장소명 키워드로 검색 (자동완성용) */
export async function searchKeyword(query: string): Promise<PlaceResult[]> {
  const url = `${KAKAO_LOCAL_BASE}/search/keyword.json?query=${encodeURIComponent(query)}&size=5`;
  const res = await fetch(url, { headers: kakaoHeaders() });
  if (!res.ok) throw new Error(`카카오 키워드 검색 오류: ${res.status}`);
  const data = await res.json();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (data.documents ?? []).map((doc: any): PlaceResult => ({
    name: doc.place_name,
    address: doc.road_address_name || doc.address_name,
    coord: { lng: parseFloat(doc.x), lat: parseFloat(doc.y) },
  }));
}

/** 주소 문자열로 검색 (지번/도로명 주소 → 좌표) */
export async function searchAddress(query: string): Promise<PlaceResult[]> {
  const url = `${KAKAO_LOCAL_BASE}/search/address.json?query=${encodeURIComponent(query)}&size=5`;
  const res = await fetch(url, { headers: kakaoHeaders() });
  if (!res.ok) throw new Error(`카카오 주소 검색 오류: ${res.status}`);
  const data = await res.json();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (data.documents ?? []).map((doc: any): PlaceResult => ({
    name: doc.road_address?.building_name || doc.address_name,
    address: doc.road_address?.address_name || doc.address_name,
    coord: { lng: parseFloat(doc.x), lat: parseFloat(doc.y) },
  }));
}

/** 키워드 검색 + 주소 검색 병렬 실행, 중복 제거 후 최대 5개 반환 */
export async function geocode(query: string): Promise<PlaceResult[]> {
  const [kwResult, addrResult] = await Promise.allSettled([
    searchKeyword(query),
    searchAddress(query),
  ]);

  const results: PlaceResult[] = [];
  if (kwResult.status === 'fulfilled') results.push(...kwResult.value);
  if (addrResult.status === 'fulfilled') {
    addrResult.value.forEach((a) => {
      const isDuplicate = results.some(
        (r) =>
          Math.abs(r.coord.lng - a.coord.lng) < 0.0001 &&
          Math.abs(r.coord.lat - a.coord.lat) < 0.0001,
      );
      if (!isDuplicate) results.push(a);
    });
  }

  if (results.length === 0) {
    const err =
      kwResult.status === 'rejected' ? kwResult.reason : addrResult.status === 'rejected' ? addrResult.reason : null;
    if (err) throw err;
  }

  return results.slice(0, 5);
}
