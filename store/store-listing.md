# Chrome Web Store 등록정보 (Store Listing)

대시보드 입력 항목별로 그대로 복사해 쓸 수 있게 정리한 초안입니다.
게시 전 연락처/정책 URL 등 `[ ]` 부분을 채우세요.

---

## 기본 정보

- **이름 / Name**: TWO POINT
- **카테고리 / Category**: 생산성 (Productivity) — 또는 "도구"
- **언어 / Language**: 한국어 (기본), English (선택)

---

## 짧은 설명 (Short description, 132자 이내)

**한국어**
> 두 지점의 거리와 이동 시간을 자동차·대중교통으로 한 번에. 웹페이지 주소를 선택해 바로 길찾기.

**English**
> Distance and travel time between two points by car and transit. Select an address on any page to route instantly.

---

## 상세 설명 (Detailed description)

### 한국어

```
TWO POINT는 출발지와 도착지, 두 지점 사이의 거리와 이동 시간을 빠르게 확인하는 길찾기 도구입니다.

■ 주요 기능
• 자동차 경로: 거리, 예상 소요 시간, 지도 경로 표시
• 대중교통 경로: 지하철·버스 환승 정보와 노선별 색상 표시
• 평일 출근 시간(08:00) 기준 예상 소요 시간 비교
• 주소·장소명 자동완성 검색
• 웹페이지에서 주소 텍스트를 선택해 출발지/도착지로 바로 설정
   - 기본: 우클릭 메뉴
   - 선택: 설정에서 '플로팅 툴바' 방식으로 변경 가능(권한 별도 동의)

■ 이런 분께 유용해요
• 부동산·이사·통근 거리를 자주 비교하는 분
• 약속 장소까지 자동차/대중교통 소요 시간을 함께 보고 싶은 분

■ 개인정보
입력하거나 선택한 주소는 길찾기 계산을 위해서만 실시간으로 사용되며, 별도로 저장하지 않습니다.
자세한 내용은 개인정보처리방침을 참고하세요: [정책 URL]

대중교통 정보 powered by ODsay. 지도·자동차 경로 powered by Kakao.
```

### English

```
TWO POINT is a route-finding tool that quickly shows the distance and travel time between two points.

■ Features
• Car route: distance, estimated time, route drawn on the map
• Transit route: subway/bus transfers with line colors
• Compare estimated time at weekday rush hour (08:00)
• Address / place-name autocomplete search
• Select address text on any web page to set as origin/destination
   - Default: right-click menu
   - Optional: switch to "floating toolbar" mode in settings (separate consent)

■ Privacy
Addresses you enter or select are used only in real time to compute routes and are not stored.
See our Privacy Policy: [policy URL]

Transit data powered by ODsay. Map and car routes powered by Kakao.
```

---

## 권한 사유 설명문 (Permission Justifications)

> 대시보드의 "개인정보 보호 > 권한 사유" 칸에 각각 입력. 심사 통과의 핵심이므로
> 구체적으로 작성합니다.

| 항목 | 사유 (그대로 복사) |
|---|---|
| **storage** | 사용자의 입력 방식 설정값과 직전에 선택한 출발지/도착지 텍스트를 브라우저 로컬에 임시 저장하기 위해 사용합니다. 외부로 전송하지 않습니다. |
| **contextMenus** | 웹페이지에서 선택한 주소 텍스트를 우클릭 메뉴로 출발지/도착지에 설정하는 기능에 사용합니다. |
| **scripting** | 사용자가 설정에서 '플로팅 툴바' 방식을 직접 선택하고 권한에 동의한 경우에만, 선택 텍스트 위에 버튼 UI를 표시하기 위해 콘텐츠 스크립트를 동적으로 주입하는 데 사용합니다. |
| **sidePanel** | 길찾기 입력 폼과 결과(지도·경로)를 사이드패널에 표시하기 위해 사용합니다. |
| **호스트 권한 (중계 서버 도메인)** | API 키를 클라이언트에 노출하지 않기 위해, 운영자가 관리하는 중계 서버로만 요청을 보내 길찾기 API를 호출합니다. |
| **`<all_urls>` (선택적 호스트 권한)** | 기본 설치 시 요청하지 않습니다. 사용자가 '플로팅 툴바' 방식을 선택할 때만 런타임에 동의를 받아, 모든 페이지에서 선택 텍스트 위에 출발지/도착지 버튼을 표시하기 위해 사용합니다. |

### 단일 목적 설명 (Single purpose)

```
이 확장 프로그램의 단일 목적은 사용자가 지정한 두 지점 사이의 거리와 이동 시간을
자동차·대중교통 기준으로 계산해 보여주는 것입니다.
```

### 원격 코드 사용 여부
- **사용 안 함.** 모든 스크립트는 패키지에 포함되어 있으며 외부에서 코드를 불러와 실행하지 않습니다.
  (중계 서버는 데이터 API 응답만 받으며, 실행 가능한 코드를 받지 않습니다.)

### 데이터 사용 공시 (Data usage) 체크 가이드
- 수집/사용하는 데이터: **위치(주소·좌표)** — 길찾기 기능 제공 목적
- 다음에 모두 **해당**으로 체크:
  - 데이터를 승인된 용도(기능 제공)로만 사용
  - 데이터를 제3자에게 판매하지 않음
  - 신용도/대출 목적 사용 안 함
- 인증 정보·금융정보·건강정보·개인통신·웹기록 등은 **수집 안 함**
