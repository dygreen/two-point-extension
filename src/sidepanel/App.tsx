import { useState, useEffect, useCallback } from 'react';
import { AddressInput } from './components/AddressInput';
import { RouteResult } from './components/RouteResult';
import { MapView } from './components/MapView';
import { Settings } from './components/Settings';
import { getCarRoute, getNextWeekdayRushHour } from '../lib/kakaoMobility';
import { getTransitRoutes, loadTransitLane } from '../lib/odsay';
import { geocode } from '../lib/kakaoLocal';
import type { PlaceResult, CarRoute, TransitPath, RouteMode } from '../types/route';
import './App.css';

export function App() {
  const [origin, setOrigin] = useState<PlaceResult | null>(null);
  const [destination, setDestination] = useState<PlaceResult | null>(null);

  const [pendingOrigin, setPendingOrigin] = useState<string | undefined>();
  const [pendingDest, setPendingDest] = useState<string | undefined>();

  const [rushHour, setRushHour] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [carRoute, setCarRoute] = useState<CarRoute | null>(null);
  const [transitRoutes, setTransitRoutes] = useState<TransitPath[]>([]);
  const [selectedTransitIdx, setSelectedTransitIdx] = useState(0);
  const [laneLoading, setLaneLoading] = useState(false);
  const [activeMode, setActiveMode] = useState<RouteMode>('car');
  const [hasResult, setHasResult] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  // 콘텐츠 스크립트가 storage.local에 직접 쓴 값을 감지
  useEffect(() => {
    // 패널이 열릴 때 이미 저장된 값이 있으면 즉시 처리
    chrome.storage.local.get(['__ext_origin__', '__ext_dest__']).then((data) => {
      if (data['__ext_origin__']) {
        setPendingOrigin(data['__ext_origin__'] as string);
        void chrome.storage.local.remove('__ext_origin__');
      }
      if (data['__ext_dest__']) {
        setPendingDest(data['__ext_dest__'] as string);
        void chrome.storage.local.remove('__ext_dest__');
      }
    });

    const listener = (
      changes: Record<string, chrome.storage.StorageChange>,
      areaName: string,
    ) => {
      if (areaName !== 'local') return;
      if (changes['__ext_origin__']?.newValue) {
        setPendingOrigin(changes['__ext_origin__'].newValue as string);
        void chrome.storage.local.remove('__ext_origin__');
      }
      if (changes['__ext_dest__']?.newValue) {
        setPendingDest(changes['__ext_dest__'].newValue as string);
        void chrome.storage.local.remove('__ext_dest__');
      }
    };
    chrome.storage.onChanged.addListener(listener);
    return () => chrome.storage.onChanged.removeListener(listener);
  }, []);

  // pendingOrigin/pendingDest → 자동 지오코딩
  useEffect(() => {
    if (!pendingOrigin) return;
    const text = pendingOrigin;
    setPendingOrigin(undefined);
    geocode(text)
      .then((results) => { if (results[0]) { setOrigin(results[0]); setHasResult(false); } })
      .catch(() => {});
  }, [pendingOrigin]);

  useEffect(() => {
    if (!pendingDest) return;
    const text = pendingDest;
    setPendingDest(undefined);
    geocode(text)
      .then((results) => { if (results[0]) { setDestination(results[0]); setHasResult(false); } })
      .catch(() => {});
  }, [pendingDest]);

  const handleSearch = useCallback(async () => {
    if (!origin || !destination) {
      setError('출발지와 도착지를 모두 입력해주세요.');
      return;
    }
    setLoading(true);
    setError(null);
    setCarRoute(null);
    setTransitRoutes([]);
    setSelectedTransitIdx(0);
    setHasResult(false);

    const departureTime = rushHour ? getNextWeekdayRushHour() : undefined;

    const [carResult, transitResult] = await Promise.allSettled([
      getCarRoute(origin.coord, destination.coord, departureTime),
      getTransitRoutes(origin.coord, destination.coord),
    ]);

    const car = carResult.status === 'fulfilled' ? carResult.value : null;
    const routes = transitResult.status === 'fulfilled' ? transitResult.value : [];

    setCarRoute(car);
    setHasResult(true);
    setLoading(false);

    if (!car && routes.length === 0) {
      setError('경로를 찾을 수 없습니다. 주소를 다시 확인해주세요.');
      return;
    }

    // 경로 목록 먼저 표시 후 첫 번째 경로 노선 좌표 로드
    setTransitRoutes(routes);
    if (routes.length > 0 && routes[0].mapObj) {
      setLaneLoading(true);
      try {
        const segments = await loadTransitLane(routes[0].mapObj);
        setTransitRoutes((prev) =>
          prev.map((r, i) => (i === 0 ? { ...r, segments } : r)),
        );
      } catch { /* 좌표 없이 마커만 표시 */ }
      setLaneLoading(false);
    }
  }, [origin, destination, rushHour]);

  // 대중교통 경로 선택 — 이미 세그먼트가 있으면 재사용, 없으면 loadLane 호출
  const handleTransitSelect = useCallback(async (idx: number) => {
    setSelectedTransitIdx(idx);
    const route = transitRoutes[idx];
    if (!route || route.segments.length > 0 || !route.mapObj) return;

    setLaneLoading(true);
    try {
      const segments = await loadTransitLane(route.mapObj);
      setTransitRoutes((prev) =>
        prev.map((r, i) => (i === idx ? { ...r, segments } : r)),
      );
    } catch { /* 좌표 없이 마커만 표시 */ }
    setLaneLoading(false);
  }, [transitRoutes]);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Enter' && origin && destination && !loading) void handleSearch();
    },
    [origin, destination, loading, handleSearch],
  );

  // 러시아워 토글 시 결과가 있으면 자동 재검색
  useEffect(() => {
    if (hasResult && origin && destination) void handleSearch();
    // rushHour 변경 시에만 실행 — hasResult/origin/destination은 의존성 제외
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rushHour]);

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  const selectedTransit = transitRoutes[selectedTransitIdx] ?? null;
  const currentPath = activeMode === 'car' ? (carRoute?.path ?? null) : null;
  const currentSegments = activeMode === 'transit' ? (selectedTransit?.segments ?? null) : null;

  return (
    <div className="app">
      <header className="app-header">
        <h1>TWO POINT</h1>
        <button
          className="app-settings-btn"
          onClick={() => setShowSettings((v) => !v)}
          aria-label="설정"
          title="설정"
        >
          ⚙
        </button>
      </header>

      {showSettings && <Settings onClose={() => setShowSettings(false)} />}

      <div className="app-inputs">
        <AddressInput
          label="출발지"
          placeholder="출발지 주소나 장소명 입력"
          value={origin}
          onSelect={(place) => { setOrigin(place); setHasResult(false); }}
          onClear={() => { setOrigin(null); setHasResult(false); }}
        />
        <AddressInput
          label="도착지"
          placeholder="도착지 주소나 장소명 입력"
          value={destination}
          onSelect={(place) => { setDestination(place); setHasResult(false); }}
          onClear={() => { setDestination(null); setHasResult(false); }}
        />
        <label className="rush-hour-toggle">
          <input
            type="checkbox"
            checked={rushHour}
            onChange={(e) => setRushHour(e.target.checked)}
          />
          <span>평일 출근 시간대 기준 (08:00)</span>
        </label>
        <button
          className="btn-search"
          onClick={() => void handleSearch()}
          disabled={loading || !origin || !destination}
        >
          {loading ? '탐색 중…' : '길찾기'}
        </button>
      </div>

      {error && <div className="app-error">{error}</div>}

      {hasResult && (
        <div className="app-map">
          <MapView
            origin={origin?.coord ?? null}
            destination={destination?.coord ?? null}
            path={currentPath}
            segments={currentSegments}
            mode={activeMode}
          />
          <RouteResult
            car={carRoute}
            transitRoutes={transitRoutes}
            selectedTransitIdx={selectedTransitIdx}
            activeMode={activeMode}
            laneLoading={laneLoading}
            rushHour={rushHour}
            onModeChange={setActiveMode}
            onTransitSelect={(idx) => void handleTransitSelect(idx)}
          />
        </div>
      )}

      {!hasResult && !loading && (
        <div className="app-hint">
          <div className="app-hint__icon">🏁</div>
          <p>출발지와 도착지를 입력하고</p>
          <p>길찾기 버튼을 누르세요.</p>
          <p className="hint-secondary">
            웹페이지에서 주소 텍스트를 선택하고 우클릭하면
            <br />
            출발지/도착지로 설정할 수 있습니다.
            <br />
            (설정 ⚙ 에서 플로팅 툴바 방식으로 바꿀 수 있어요)
          </p>
        </div>
      )}

      <footer className="app-footer">
        대중교통 정보 powered by{' '}
        <a href="https://www.odsay.com" target="_blank" rel="noreferrer">
          ODsay
        </a>
      </footer>
    </div>
  );
}
