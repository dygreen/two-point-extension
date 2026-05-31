import { useEffect, useState } from 'react';

type InputMode = 'context' | 'toolbar';

const MODE_KEY = '__ext_input_mode__';
const ALL_URLS = '<all_urls>';

interface SettingsProps {
  onClose: () => void;
}

/**
 * 입력 방식 설정.
 * - 'context'(기본): 우클릭 컨텍스트 메뉴. 추가 권한 불필요.
 * - 'toolbar': 모든 페이지 플로팅 툴바. <all_urls> 런타임 권한이 필요하므로
 *   사용자가 이 옵션을 고르는 순간 권한을 요청한다.
 */
export function Settings({ onClose }: SettingsProps) {
  const [mode, setMode] = useState<InputMode>('context');
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void chrome.storage.local.get(MODE_KEY).then((d) => {
      setMode((d[MODE_KEY] as InputMode) ?? 'context');
    });
  }, []);

  const selectContext = () => {
    setBusy(true);
    setNote(null);
    // 광범위 권한 회수 (옵트아웃)
    chrome.permissions.remove({ origins: [ALL_URLS] }, () => {
      void chrome.storage.local.set({ [MODE_KEY]: 'context' }).then(() => {
        setMode('context');
        setBusy(false);
      });
    });
  };

  // 사용자 제스처(클릭) 컨텍스트를 유지하기 위해 콜백 형태로 권한을 즉시 요청한다.
  const selectToolbar = () => {
    setNote(null);
    chrome.permissions.request({ origins: [ALL_URLS] }, (granted) => {
      if (!granted) {
        setNote('플로팅 툴바를 쓰려면 모든 사이트 접근 권한이 필요합니다.');
        return;
      }
      setBusy(true);
      void chrome.storage.local.set({ [MODE_KEY]: 'toolbar' }).then(() => {
        setMode('toolbar');
        setBusy(false);
      });
    });
  };

  return (
    <div className="settings">
      <div className="settings__header">
        <span className="settings__title">선택 텍스트 입력 방식</span>
        <button className="settings__close" onClick={onClose} aria-label="설정 닫기">
          ✕
        </button>
      </div>

      <label className={`settings__option${mode === 'context' ? ' is-active' : ''}`}>
        <input
          type="radio"
          name="input-mode"
          checked={mode === 'context'}
          disabled={busy}
          onChange={selectContext}
        />
        <span className="settings__option-body">
          <span className="settings__option-title">우클릭 메뉴 (기본)</span>
          <span className="settings__option-desc">
            텍스트를 선택하고 우클릭해 출발지/도착지로 설정합니다. 추가 권한이 필요 없습니다.
          </span>
        </span>
      </label>

      <label className={`settings__option${mode === 'toolbar' ? ' is-active' : ''}`}>
        <input
          type="radio"
          name="input-mode"
          checked={mode === 'toolbar'}
          disabled={busy}
          onChange={selectToolbar}
        />
        <span className="settings__option-body">
          <span className="settings__option-title">플로팅 툴바</span>
          <span className="settings__option-desc">
            텍스트를 드래그하면 버튼이 바로 떠오릅니다. 모든 사이트 접근 권한이 필요합니다.
          </span>
        </span>
      </label>

      {note && <div className="settings__note">{note}</div>}
    </div>
  );
}
