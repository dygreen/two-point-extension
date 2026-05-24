# TWO POINT

두 주소 사이의 자동차·대중교통 경로를 브라우저 사이드 패널에서 바로 확인하는 크롬 확장 프로그램입니다.

![Chrome Extension](https://img.shields.io/badge/Chrome-Extension-4285F4?logo=googlechrome&logoColor=white)
![Manifest V3](https://img.shields.io/badge/Manifest-V3-green)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react)

## 주요 기능

- **주소 자동완성** — 카카오 키워드 검색 기반 출발지·도착지 입력
- **자동차 경로** — 거리·소요 시간 및 지도 경로 표시 (평일 출근 시간대 옵션)
- **대중교통 경로** — 복수 경로 목록, 호선별 색상 구분 폴리라인, 세부 구간 타임라인
- **드래그 → 자동 입력** — 웹페이지에서 주소 텍스트를 드래그하면 출발지/도착지로 바로 설정

## 기술 스택

| 영역 | 사용 기술 |
|------|-----------|
| 빌드 | Vite + `@crxjs/vite-plugin` |
| UI | React 18 + TypeScript |
| 지도 | Leaflet.js |
| 주소·자동차 경로 | 카카오 로컬 API / 카카오모빌리티 API |
| 대중교통 경로 | ODsay API |

## 개발 환경 설정

### 1. 의존성 설치

```bash
npm install
```

### 2. API 키 설정

프로젝트 루트에 `.env.local` 파일을 생성합니다.

```env
VITE_KAKAO_REST_KEY=카카오_REST_API_키
VITE_ODSAY_KEY=ODsay_API_키
```

- 카카오 API 키: [Kakao Developers](https://developers.kakao.com)
- ODsay API 키: [ODsay](https://lab.odsay.com)

### 3. 빌드

```bash
npm run build
```

### 4. 크롬에 로드

1. `chrome://extensions` 접속
2. 우측 상단 **개발자 모드** 활성화
3. **압축해제된 확장 프로그램 로드** → `dist` 폴더 선택

## 사용 방법

1. 크롬 툴바의 TWO POINT 아이콘 클릭 → 사이드 패널 열기
2. 출발지·도착지 입력 후 **길찾기** 버튼 클릭
3. 자동차 / 대중교통 탭에서 경로 확인
4. 웹페이지에서 주소 텍스트 드래그 → **출발지로 설정** / **도착지로 설정** 버튼 클릭

## 라이선스

MIT
