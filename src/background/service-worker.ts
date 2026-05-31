/**
 * 배경 서비스 워커
 *
 * 역할:
 * 1. 액션 버튼 클릭 시 사이드패널 열기
 * 2. 입력 방식(mode)에 따라 다음 둘 중 하나를 활성화
 *    - 'context'(기본): 우클릭 컨텍스트 메뉴로 선택 텍스트를 출발지/도착지로 설정
 *    - 'toolbar': 모든 페이지에 플로팅 툴바 콘텐츠 스크립트를 동적 주입
 *
 * 'toolbar' 모드는 광범위(<all_urls>) 권한이 필요하므로, 사이드패널 설정에서
 * 사용자가 직접 선택해 런타임 권한을 허용했을 때만 콘텐츠 스크립트를 등록한다.
 * (manifest의 optional_host_permissions + chrome.scripting.registerContentScripts)
 */

// @crxjs/vite-plugin: '?script' 쿼리는 빌드된 콘텐츠 스크립트의 출력 파일명을 반환한다.
import contentScript from '../content/content.ts?script';

type InputMode = 'context' | 'toolbar';

const MODE_KEY = '__ext_input_mode__';
const DEFAULT_MODE: InputMode = 'context';

const MENU_ORIGIN = 'tp-set-origin';
const MENU_DEST = 'tp-set-destination';
const TOOLBAR_SCRIPT_ID = 'tp-toolbar';

// 액션 버튼 클릭 시 사이드패널 자동 열기
chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(console.error);

async function getMode(): Promise<InputMode> {
  const data = await chrome.storage.local.get(MODE_KEY);
  return (data[MODE_KEY] as InputMode) ?? DEFAULT_MODE;
}

function createContextMenus(): void {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: MENU_ORIGIN,
      title: '🟢 출발지로 설정',
      contexts: ['selection'],
    });
    chrome.contextMenus.create({
      id: MENU_DEST,
      title: '🔵 도착지로 설정',
      contexts: ['selection'],
    });
  });
}

function removeContextMenus(): void {
  chrome.contextMenus.removeAll();
}

async function unregisterToolbar(): Promise<void> {
  try {
    const existing = await chrome.scripting.getRegisteredContentScripts({
      ids: [TOOLBAR_SCRIPT_ID],
    });
    if (existing.length > 0) {
      await chrome.scripting.unregisterContentScripts({ ids: [TOOLBAR_SCRIPT_ID] });
    }
  } catch {
    /* 등록된 스크립트가 없으면 무시 */
  }
}

async function registerToolbar(): Promise<void> {
  await unregisterToolbar(); // 중복 등록 방지
  try {
    await chrome.scripting.registerContentScripts([
      {
        id: TOOLBAR_SCRIPT_ID,
        js: [contentScript],
        matches: ['<all_urls>'],
        runAt: 'document_idle',
        persistAcrossSessions: true,
      },
    ]);
  } catch (e) {
    console.error('툴바 콘텐츠 스크립트 등록 실패:', e);
  }
}

/** 현재 모드와 권한 상태에 맞춰 컨텍스트 메뉴/툴바를 동기화한다. */
async function applyMode(mode: InputMode): Promise<void> {
  if (mode === 'toolbar') {
    const granted = await chrome.permissions.contains({ origins: ['<all_urls>'] });
    if (granted) {
      removeContextMenus();
      await registerToolbar();
      return;
    }
    // 권한이 회수된 상태면 컨텍스트 메뉴로 안전하게 폴백
  }
  await unregisterToolbar();
  createContextMenus();
}

async function init(): Promise<void> {
  await applyMode(await getMode());
}

chrome.runtime.onInstalled.addListener(() => {
  void init();
});

chrome.runtime.onStartup.addListener(() => {
  void init();
});

// 컨텍스트 메뉴 클릭 → 선택 텍스트를 storage.local에 기록 (사이드패널이 감지)
chrome.contextMenus.onClicked.addListener((info) => {
  const text = info.selectionText?.trim();
  if (!text) return;
  if (info.menuItemId === MENU_ORIGIN) {
    void chrome.storage.local.set({ __ext_origin__: text });
  } else if (info.menuItemId === MENU_DEST) {
    void chrome.storage.local.set({ __ext_dest__: text });
  }
});

// 설정에서 모드 변경 시 즉시 반영
chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local') return;
  if (changes[MODE_KEY]) {
    void applyMode((changes[MODE_KEY].newValue as InputMode) ?? DEFAULT_MODE);
  }
});
