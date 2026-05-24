# 두 주소 간 길찾기 크롬 확장 프로그램 — 구현 계획

## 개요

웹 어디서든 **한국 주소 두 개**를 입력(또는 페이지 텍스트 드래그)하면, 두 지점 간
**거리 / 소요 시간(자동차·대중교통)** 을 보여주고 **지도에 경로**를 그려주는 크롬
확장 프로그램. 네이버 지도 [길찾기] 같은 경험을 브라우저 사이드 패널에서 제공.

## 확정된 기술 스택

| 항목 | 선택 | 이유 |
|------|------|------|
| 프레임워크 | React 18 + Vite 5 + TypeScript | |
| 확장 빌드 | `@crxjs/vite-plugin` | MV3 자동 처리 |
| 지도 | **Leaflet.js** (NPM 번들) | MV3 원격 스크립트 제한 우회 |
| 지도 타일 | OpenStreetMap | 무료, 한국 지도 지원 |
| 주소/자동완성 | 카카오 로컬 REST API | |
| 자동차 경로 | 카카오모빌리티 REST API | |
| 대중교통 경로 | ODsay REST API | |
| UI 위치 | Chrome Side Panel (MV3) | |

## MV3 핵심 제약과 해결책

- **원격 스크립트 로드 완전 차단**: MV3 확장 페이지는 CSP `script-src 'self'` 강제
- **해결**: Kakao 지도 SDK 대신 Leaflet(NPM 설치)을 번들에 포함
- **REST API 호출**: `host_permissions`에 도메인 추가 → CORS 없이 `fetch` 가능

## 프로젝트 구조

```
two-point-extension/
├─ PLAN.md
├─ package.json
├─ manifest.json              # Chrome 확장 매니페스트 (CRXJS가 처리)
├─ vite.config.ts
├─ tsconfig.json
├─ sidepanel.html             # 사이드패널 React 앱 진입점
├─ .env.local                 # API 키 (gitignore)
└─ src/
   ├─ types/route.ts          # 공통 타입 정의
   ├─ lib/
   │  ├─ config.ts            # API 키/엔드포인트 (추후 프록시 전환 용이)
   │  ├─ kakaoLocal.ts        # 주소검색 / 키워드검색 (지오코딩)
   │  ├─ kakaoMobility.ts     # 자동차 길찾기
   │  └─ odsay.ts             # 대중교통 길찾기
   ├─ background/
   │  └─ service-worker.ts    # 사이드패널 동작, 메시지 중계
   ├─ content/
   │  └─ content.ts           # 텍스트 선택 → 출발/도착지 설정 버튼
   └─ sidepanel/
      ├─ main.tsx
      ├─ App.tsx
      ├─ App.css
      └─ components/
         ├─ AddressInput.tsx  # 자동완성 주소 입력
         ├─ RouteResult.tsx   # 거리/시간 결과 카드
         └─ MapView.tsx       # Leaflet 지도 + 경로 폴리라인
```

## API 연동

| 기능 | API | 엔드포인트 |
|------|-----|-----------|
| 주소→좌표 | 카카오 로컬 | `dapi.kakao.com/v2/local/search/address.json` |
| 장소명 자동완성 | 카카오 로컬 | `dapi.kakao.com/v2/local/search/keyword.json` |
| 자동차 경로 | 카카오모빌리티 | `apis-navi.kakaomobility.com/v1/directions` |
| 대중교통 경로 | ODsay | `api.odsay.com/v1/api/searchPubTransPathT` |
| 대중교통 노선 그래픽 | ODsay | `api.odsay.com/v1/api/loadLane` |

**필요한 키**: 카카오 REST 키 + ODsay API 키

## API 키 관리 (단계별)

- **1단계(개인/개발)**: `.env.local`에 키 저장, Vite `import.meta.env`로 주입
- **2단계(공개 배포)**: `src/lib/config.ts`의 엔드포인트만 프록시 서버 URL로 교체

## 주요 기능

1. **주소 자동완성**: 입력 시 카카오 키워드/주소 검색으로 후보 목록 표시
2. **자동차/대중교통 경로**: 병렬 API 호출 → 거리·시간·환승 정보 표시
3. **지도 표시**: Leaflet + OSM 타일, 출발/도착 마커 + 경로 폴리라인
4. **텍스트 드래그 설정**: 웹페이지에서 주소 텍스트 드래그 → 출발지/도착지 설정 버튼

## 발급 필요한 API 키

1. **카카오 REST 키**: https://developers.kakao.com → 앱 생성 → REST API 키
2. **ODsay API 키**: https://lab.odsay.com → 회원가입 → API 키 발급
