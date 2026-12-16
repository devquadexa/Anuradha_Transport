import { createContext, useContext, useState, useEffect, useCallback } from 'react';

const KEY = 'tms_font_size';

// 4 levels: 85% / 100% / 115% / 130%
export const FS_LEVELS = [
  { scale: 0.85,  label: 'Small',   letter: 'A', size: 11 },
  { scale: 1,     label: 'Normal',  letter: 'A', size: 13 },
  { scale: 1.15,  label: 'Large',   letter: 'A', size: 15 },
  { scale: 1.30,  label: 'X-Large', letter: 'A', size: 17 },
];

const FontSizeContext = createContext(null);

function readSaved() {
  try { return parseInt(localStorage.getItem(KEY), 10) || 1; } catch { return 1; }
}

export function FontSizeProvider({ children }) {
  const [level, setLevel] = useState(readSaved);

  useEffect(() => {
    const { scale } = FS_LEVELS[level];
    document.documentElement.style.setProperty('--fs', String(scale));
    try { localStorage.setItem(KEY, String(level)); } catch { /* ignore */ }
  }, [level]);

  const change = useCallback((idx) => {
    setLevel(Math.max(0, Math.min(FS_LEVELS.length - 1, idx)));
  }, []);

  return (
    <FontSizeContext.Provider value={{ level, change, levels: FS_LEVELS }}>
      {children}
    </FontSizeContext.Provider>
  );
}

export function useFontSize() {
  const ctx = useContext(FontSizeContext);
  if (!ctx) throw new Error('useFontSize must be used within FontSizeProvider');
  return ctx;
}
