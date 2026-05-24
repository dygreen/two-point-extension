/**
 * 콘텐츠 스크립트
 * 웹페이지에서 텍스트를 드래그하면 "출발지로 설정" / "도착지로 설정" 버튼이 나타납니다.
 * Shadow DOM을 사용하여 페이지 CSS와 완전히 격리합니다.
 */

let toolbar: HTMLElement | null = null;

// 콘텐츠 스크립트는 chrome.storage에 직접 접근 가능.
// 서비스 워커(수명 불안정)를 거치지 않고 storage.local에 직접 씀.
function setPoint(role: 'origin' | 'destination', text: string) {
  if (!chrome.runtime?.id) return;
  const key = role === 'origin' ? '__ext_origin__' : '__ext_dest__';
  chrome.storage.local.set({ [key]: text }).catch(() => {});
}

function removeToolbar() {
  if (toolbar) {
    toolbar.remove();
    toolbar = null;
  }
}

function createToolbar(x: number, y: number, selectedText: string): HTMLElement {
  const host = document.createElement('div');
  host.setAttribute('id', '__route_ext_toolbar__');
  host.style.cssText = [
    'position: fixed',
    `left: ${Math.min(x, window.innerWidth - 250)}px`,
    `top: ${Math.max(y - 50, 8)}px`,
    'z-index: 2147483647',
    'pointer-events: auto',
  ].join(';');

  const shadow = host.attachShadow({ mode: 'open' });
  shadow.innerHTML = `
    <style>
      :host { all: initial; }
      .toolbar {
        display: flex;
        gap: 6px;
        background: #ffffff;
        border: 1px solid #d0d0d0;
        border-radius: 10px;
        padding: 6px 10px;
        box-shadow: 0 3px 12px rgba(0,0,0,0.18);
        font-family: -apple-system, 'Malgun Gothic', 'Apple SD Gothic Neo', sans-serif;
        white-space: nowrap;
        animation: fadeIn 0.12s ease-out;
      }
      @keyframes fadeIn {
        from { opacity: 0; transform: translateY(4px); }
        to { opacity: 1; transform: translateY(0); }
      }
      button {
        cursor: pointer;
        border: none;
        border-radius: 6px;
        padding: 5px 11px;
        font-size: 12px;
        font-weight: 600;
        font-family: inherit;
        transition: background 0.12s;
        line-height: 1.4;
      }
      .btn-origin { background: #e8f5e9; color: #2e7d32; }
      .btn-origin:hover { background: #c8e6c9; }
      .btn-dest { background: #e3f2fd; color: #1565c0; }
      .btn-dest:hover { background: #bbdefb; }
    </style>
    <div class="toolbar">
      <button class="btn-origin">🟢 출발지로 설정</button>
      <button class="btn-dest">🔵 도착지로 설정</button>
    </div>
  `;

  const [originBtn, destBtn] = shadow.querySelectorAll('button');

  originBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    e.preventDefault();
    setPoint('origin', selectedText);
    removeToolbar();
  });

  destBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    e.preventDefault();
    setPoint('destination', selectedText);
    removeToolbar();
  });

  return host;
}

// 마우스 버튼을 뗄 때 선택 텍스트 확인
document.addEventListener('mouseup', (e) => {
  // 기존 툴바 내부 클릭이면 무시
  if (toolbar && (toolbar === e.target || toolbar.contains(e.target as Node))) {
    return;
  }

  // 약간의 딜레이로 selection이 확정된 후 처리
  setTimeout(() => {
    const selected = window.getSelection()?.toString().trim() ?? '';
    // 2자 이상 100자 미만의 텍스트만 (주소 범위)
    if (selected.length >= 2 && selected.length < 100) {
      removeToolbar();
      toolbar = createToolbar(e.clientX, e.clientY, selected);
      document.body.appendChild(toolbar);
    } else {
      removeToolbar();
    }
  }, 60);
});

// Escape 키 또는 다른 곳 클릭 시 툴바 닫기
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') removeToolbar();
});

document.addEventListener('mousedown', (e) => {
  if (toolbar && !toolbar.contains(e.target as Node)) {
    removeToolbar();
  }
});
