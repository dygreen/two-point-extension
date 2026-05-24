/**
 * 배경 서비스 워커
 * - 사이드패널 동작 설정 (액션 버튼 클릭 시 열기)
 *
 * 출발지/도착지 설정은 콘텐츠 스크립트가 chrome.storage.local에 직접 씁니다.
 * 서비스 워커 수명 주기 문제를 피하기 위해 메시지 중계를 제거했습니다.
 */

// 액션 버튼 클릭 시 사이드패널 자동 열기
chrome.sidePanel
  .setPanelBehavior({ openPanelOnActionClick: true })
  .catch(console.error);
