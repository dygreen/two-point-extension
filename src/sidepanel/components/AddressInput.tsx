import { useState, useEffect, useRef, useCallback } from 'react';
import { PlaceResult } from '../../types/route';
import { geocode } from '../../lib/kakaoLocal';

interface Props {
  label: string;
  placeholder: string;
  value: PlaceResult | null;
  onSelect: (place: PlaceResult) => void;
  onClear: () => void;
  defaultText?: string;
  onDefaultTextConsumed?: () => void;
}

// 디바운스 헬퍼
function debounce<Args extends unknown[]>(
  fn: (...args: Args) => void,
  delay: number,
): (...args: Args) => void {
  let timer: ReturnType<typeof setTimeout>;
  return (...args: Args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

export function AddressInput({
  label,
  placeholder,
  value,
  onSelect,
  onClear,
  defaultText,
  onDefaultTextConsumed,
}: Props) {
  const [inputText, setInputText] = useState(value?.name ?? '');
  const [suggestions, setSuggestions] = useState<PlaceResult[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // 외부에서 value가 변경되면 입력 텍스트 동기화
  useEffect(() => {
    if (value) {
      setInputText(value.name);
      setSuggestions([]);
      setShowSuggestions(false);
    }
  }, [value]);

  // defaultText가 주어지면 자동 입력 + 검색 트리거
  useEffect(() => {
    if (defaultText && !value) {
      setInputText(defaultText);
      performSearch(defaultText);
      onDefaultTextConsumed?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [defaultText]);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const performSearch = useCallback(
    debounce(async (query: string) => {
      if (!query.trim() || query.length < 2) {
        setSuggestions([]);
        return;
      }
      setIsLoading(true);
      try {
        const results = await geocode(query);
        setSuggestions(results);
        if (results.length > 0) setShowSuggestions(true);
      } catch {
        setSuggestions([]);
      } finally {
        setIsLoading(false);
      }
    }, 350),
    [],
  );

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const text = e.target.value;
    setInputText(text);
    if (value) onClear(); // 재입력 시 이전 선택값 초기화
    performSearch(text);
  };

  const handleSelect = (place: PlaceResult) => {
    onSelect(place);
    setShowSuggestions(false);
  };

  // Enter 키: 목록 첫 번째 항목 자동 선택
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && suggestions.length > 0) {
      e.preventDefault();
      handleSelect(suggestions[0]);
    }
  };

  // 포커스 이탈 시 목록 첫 번째 항목 자동 선택 (클릭 이벤트보다 늦게 실행되도록 지연)
  const handleBlur = () => {
    setTimeout(() => {
      if (!value && suggestions.length > 0 && inputText.trim()) {
        handleSelect(suggestions[0]);
      } else {
        setShowSuggestions(false);
      }
    }, 150);
  };

  const handleClear = () => {
    setInputText('');
    setSuggestions([]);
    setShowSuggestions(false);
    onClear();
    inputRef.current?.focus();
  };

  // 외부 클릭 시 드롭다운 닫기
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <div className="address-input" ref={containerRef}>
      <div className="address-input__label">{label}</div>
      <div className="address-input__field">
        <input
          ref={inputRef}
          type="text"
          value={inputText}
          onChange={handleChange}
          onFocus={() => {
            if (suggestions.length > 0) setShowSuggestions(true);
          }}
          onKeyDown={handleKeyDown}
          onBlur={handleBlur}
          placeholder={placeholder}
          className={value ? 'is-selected' : ''}
        />
        {isLoading && <span className="address-input__loading">●</span>}
        {inputText && !isLoading && (
          <button className="address-input__clear" onClick={handleClear} type="button" aria-label="지우기">
            ✕
          </button>
        )}
      </div>

      {showSuggestions && suggestions.length > 0 && (
        <ul className="address-input__suggestions">
          {suggestions.map((place, i) => (
            <li key={i} onMouseDown={() => handleSelect(place)}>
              <span className="suggestion-name">{place.name}</span>
              <span className="suggestion-addr">{place.address}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
