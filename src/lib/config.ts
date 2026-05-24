/**
 * API 설정 및 엔드포인트
 *
 * 공개 배포 시 키를 서버에서 관리하려면:
 * 1. 백엔드 프록시 서버 구축 (예: Cloudflare Workers)
 * 2. KAKAO_LOCAL_BASE, KAKAO_NAVI_BASE, ODSAY_BASE를 프록시 URL로 교체
 * 3. 함수 시그니처는 그대로 유지되므로 lib/*.ts 수정 불필요
 */

export const KAKAO_REST_KEY = (import.meta.env.VITE_KAKAO_REST_KEY as string) ?? '';
export const ODSAY_KEY = (import.meta.env.VITE_ODSAY_KEY as string) ?? '';

// 엔드포인트 (프록시 전환 시 이 값만 교체)
export const KAKAO_LOCAL_BASE = 'https://dapi.kakao.com/v2/local';
export const KAKAO_NAVI_BASE = 'https://apis-navi.kakaomobility.com/v1';
export const ODSAY_BASE = 'https://api.odsay.com/v1/api';
