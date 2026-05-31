/**
 * API 설정 및 엔드포인트
 *
 * 키는 클라이언트(확장)에 포함하지 않는다. 모든 API 호출은 프록시 Worker를 거치며,
 * 프록시가 서버에 보관된 키를 주입한다. (proxy/ 디렉터리 참고)
 *
 * 배포 절차:
 * 1. proxy/ 를 Cloudflare에 배포 (proxy/README.md 참고)
 * 2. VITE_PROXY_BASE 환경변수에 배포된 Worker URL을 넣고 빌드
 *    예: VITE_PROXY_BASE=https://two-point-proxy.your-name.workers.dev
 */

// 프록시 베이스 URL — .env.local의 VITE_PROXY_BASE에서 읽는다 (끝의 슬래시는 제거)
export const PROXY_BASE = ((import.meta.env.VITE_PROXY_BASE as string) ?? '').replace(/\/+$/, '');

// 엔드포인트 — 모두 프록시 경로를 가리킨다.
//   /kakao/local → dapi.kakao.com/v2/local
//   /kakao/navi  → apis-navi.kakaomobility.com/v1
//   /odsay       → api.odsay.com/v1/api
export const KAKAO_LOCAL_BASE = `${PROXY_BASE}/kakao/local`;
export const KAKAO_NAVI_BASE = `${PROXY_BASE}/kakao/navi`;
export const ODSAY_BASE = `${PROXY_BASE}/odsay`;
