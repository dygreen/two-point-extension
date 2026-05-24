import { useState, useEffect } from 'react';
import type { CarRoute, TransitPath, TransitSubPath, RouteMode } from '../../types/route';

interface Props {
  car: CarRoute | null;
  transitRoutes: TransitPath[];
  selectedTransitIdx: number;
  activeMode: RouteMode;
  laneLoading: boolean;
  rushHour: boolean;
  onModeChange: (mode: RouteMode) => void;
  onTransitSelect: (idx: number) => void;
}

// ── 포매팅 헬퍼 ────────────────────────────────────────────────────────────
function formatDistance(m: number) {
  return m >= 1000 ? `${(m / 1000).toFixed(1)}km` : `${m}m`;
}
function formatSeconds(s: number) {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h > 0 && m > 0) return `${h}시간 ${m}분`;
  if (h > 0) return `${h}시간`;
  return `${m}분`;
}
function formatMinutes(min: number) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h > 0 && m > 0) return `${h}시간 ${m}분`;
  if (h > 0) return `${h}시간`;
  return `${m}분`;
}

function trafficIcon(type: number) {
  if (type === 1) return '🚇';
  if (type === 2) return '🚌';
  return '🚶';
}

function withStation(name: string) {
  return name.endsWith('역') ? name : `${name}역`;
}

// ── 경로 요약 아이콘 ────────────────────────────────────────────────────────
function ModeIcons({ subPaths }: { subPaths: TransitSubPath[] }) {
  const main = subPaths.filter((sp) => sp.trafficType !== 3 && sp.sectionTime > 0);
  if (main.length === 0) return <span className="mode-icons">🚶</span>;
  return (
    <span className="mode-icons">
      {main.map((sp, i) => (
        <span key={i}>
          {i > 0 && <span className="mode-arrow">›</span>}
          {trafficIcon(sp.trafficType)}
        </span>
      ))}
    </span>
  );
}

// ── 세부 구간 행 ────────────────────────────────────────────────────────────
function SubPathRow({ sp, isLast, nextSp }: { sp: TransitSubPath; isLast: boolean; nextSp?: TransitSubPath }) {
  const icon = trafficIcon(sp.trafficType);

  let label = '';
  let route = '';
  let meta = '';

  if (sp.trafficType === 3) {
    label = '도보';
    const destName = sp.endName ?? nextSp?.stationName;
    if (destName) {
      if (nextSp?.trafficType === 2) {
        route = `${destName} 정류장까지`;
      } else {
        route = `${withStation(destName)}까지`;
      }
    }
    meta = [sp.distance > 0 ? formatDistance(sp.distance) : '', sp.sectionTime > 0 ? `${sp.sectionTime}분` : '']
      .filter(Boolean).join(' · ');
  } else if (sp.trafficType === 1) {
    label = sp.lane?.[0]?.name ?? '지하철';
    const from = sp.stationName ? withStation(sp.stationName) : '';
    const to   = sp.endName    ? withStation(sp.endName)    : '';
    if (from && to) route = `${from} 승차 → ${to} 하차`;
    meta = [sp.stationCount ? `${sp.stationCount}개 역` : '', sp.sectionTime > 0 ? `${sp.sectionTime}분` : '']
      .filter(Boolean).join(' · ');
  } else {
    const busNo = sp.lane?.[0]?.busNo ?? sp.lane?.[0]?.name ?? '';
    label = busNo ? `${busNo}번 버스` : '버스';
    if (sp.stationName && sp.endName) route = `${sp.stationName} 승차 → ${sp.endName} 하차`;
    meta = [sp.stationCount ? `${sp.stationCount}개 정류장` : '', sp.sectionTime > 0 ? `${sp.sectionTime}분` : '']
      .filter(Boolean).join(' · ');
  }

  return (
    <div className="sp-row">
      <div className="sp-left">
        <span className="sp-icon">{icon}</span>
        {!isLast && <div className="sp-line" />}
      </div>
      <div className="sp-info">
        <span className="sp-label">{label}</span>
        {route && <span className="sp-route">{route}</span>}
        {meta  && <span className="sp-meta">{meta}</span>}
      </div>
    </div>
  );
}

// ── 메인 컴포넌트 ────────────────────────────────────────────────────────────
export function RouteResult({
  car, transitRoutes, selectedTransitIdx, activeMode,
  laneLoading, rushHour, onModeChange, onTransitSelect,
}: Props) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<'list' | 'detail'>('list');

  const selected = transitRoutes[selectedTransitIdx] ?? null;

  // 모드/결과 변경 시 시트 동작
  useEffect(() => {
    if (activeMode === 'transit') {
      setOpen(transitRoutes.length > 0);
      setView('list');
    } else {
      setOpen(false); // 자동차 모드: 요약만 항상 표시
    }
  }, [activeMode, transitRoutes.length]);

  const handleSelect = (idx: number) => {
    onTransitSelect(idx);
    setView('detail');
    setOpen(true);
  };

  // ── 자동차 요약 ────────────────────────────────────────────────────────
  const carSummary = car ? (
    <div className="sheet-summary">
      <span className="ss-main">{formatDistance(car.distance)}</span>
      <span className="ss-sep">·</span>
      <span className="ss-main ss-blue">{formatSeconds(car.duration)}</span>
      {rushHour && <span className="ss-badge">평일 08:00</span>}
    </div>
  ) : (
    <span className="ss-empty">경로를 찾을 수 없습니다</span>
  );

  // ── 대중교통 요약 ─────────────────────────────────────────────────────
  const transitSummary = selected ? (
    <div className="sheet-summary">
      <span className="ss-main ss-blue">{formatMinutes(selected.totalTime)}</span>
      <ModeIcons subPaths={selected.subPaths} />
      {selected.payment > 0 && <span className="ss-sub">{selected.payment.toLocaleString()}원</span>}
      {selected.transferCount > 0 && <span className="ss-sub">환승 {selected.transferCount}회</span>}
      {laneLoading && <span className="ss-loading">지도 로딩 중…</span>}
    </div>
  ) : (
    <span className="ss-empty">경로를 선택하세요</span>
  );

  // ── 대중교통 바디 콘텐츠 ──────────────────────────────────────────────
  const transitBody = transitRoutes.length === 0 ? (
    <p className="sheet-error">대중교통 경로를 찾을 수 없습니다.</p>
  ) : (
    <>
      {/* 서브 탭 */}
      <div className="sheet-subtabs">
        <button
          className={`sheet-subtab ${view === 'list' ? 'on' : ''}`}
          onClick={() => setView('list')}
        >
          경로 목록
        </button>
        <button
          className={`sheet-subtab ${view === 'detail' ? 'on' : ''}`}
          onClick={() => setView('detail')}
          disabled={!selected}
        >
          세부 경로
        </button>
      </div>

      {/* 경로 목록 */}
      {view === 'list' && (
        <ul className="transit-list">
          {transitRoutes.map((r, idx) => (
            <li
              key={idx}
              className={`transit-item ${idx === selectedTransitIdx ? 'active' : ''}`}
              onClick={() => handleSelect(idx)}
            >
              <div className="transit-item__top">
                <span className="transit-item__time">{formatMinutes(r.totalTime)}</span>
                <ModeIcons subPaths={r.subPaths} />
              </div>
              <div className="transit-item__bottom">
                {r.payment > 0 && <span className="transit-item__fare">{r.payment.toLocaleString()}원</span>}
                {r.transferCount > 0 && <span className="transit-item__transfer">환승 {r.transferCount}회</span>}
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* 세부 경로 */}
      {view === 'detail' && (
        <div className="subpath-list">
          {selected
            ? selected.subPaths
                .filter((sp) => sp.sectionTime > 0)
                .map((sp, i, arr) => (
                  <SubPathRow key={i} sp={sp} isLast={i === arr.length - 1} nextSp={arr[i + 1]} />
                ))
            : <p className="sheet-hint-sm">목록에서 경로를 선택하세요.</p>
          }
        </div>
      )}
    </>
  );

  return (
    <div className={`result-sheet ${open ? 'open' : ''}`}>
      {/* 드래그 핸들 */}
      <div className="sheet-drag" onClick={() => setOpen((v) => !v)}>
        <div className="sheet-drag__bar" />
      </div>

      {/* 모드 탭 */}
      <div className="sheet-mode-tabs">
        <button
          className={`sheet-mode-tab ${activeMode === 'car' ? 'active' : ''}`}
          onClick={() => onModeChange('car')}
        >
          🚗 자동차
        </button>
        <button
          className={`sheet-mode-tab ${activeMode === 'transit' ? 'active' : ''}`}
          onClick={() => onModeChange('transit')}
        >
          🚌 대중교통
        </button>
      </div>

      {/* 요약 행 (항상 보임) */}
      <div
        className={`sheet-summary-row ${activeMode === 'transit' ? 'clickable' : ''}`}
        onClick={activeMode === 'transit' ? () => setOpen((v) => !v) : undefined}
      >
        <div className="sheet-summary-row__content">
          {activeMode === 'car' ? carSummary : transitSummary}
        </div>
        {activeMode === 'transit' && (
          <span className="sheet-chevron">{open ? '▼' : '▲'}</span>
        )}
      </div>

      {/* 확장 바디 (대중교통만) */}
      {activeMode === 'transit' && (
        <div className="sheet-body">
          {transitBody}
        </div>
      )}
    </div>
  );
}
