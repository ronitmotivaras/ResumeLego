import { useState, useEffect, useCallback, useRef } from 'react';

export function useSelectMode() {
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const selectButtonRef = useRef(null);
  const selectAllRef = useRef(null);
  const emptyFallbackRef = useRef(null);
  const prevSelectModeRef = useRef(false);

  const enterSelectMode = useCallback(() => {
    setSelectMode(true);
    setSelectedIds([]);
  }, []);

  const exitSelectMode = useCallback(() => {
    setSelectMode(false);
    setSelectedIds([]);
  }, []);

  const toggleSelect = useCallback((id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }, []);

  const toggleSelectAll = useCallback((allIds) => {
    setSelectedIds((prev) => (prev.length === allIds.length ? [] : [...allIds]));
  }, []);

  useEffect(() => {
    const wasSelectMode = prevSelectModeRef.current;
    prevSelectModeRef.current = selectMode;

    if (!wasSelectMode && selectMode) {
      selectAllRef.current?.focus({ preventScroll: true });
    } else if (wasSelectMode && !selectMode) {
      if (selectButtonRef.current) {
        selectButtonRef.current.focus({ preventScroll: true });
      } else {
        emptyFallbackRef.current?.focus({ preventScroll: true });
      }
    }
  }, [selectMode]);

  useEffect(() => {
    if (!selectMode) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        exitSelectMode();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectMode, exitSelectMode]);

  return {
    selectMode,
    selectedIds,
    setSelectedIds,
    enterSelectMode,
    exitSelectMode,
    toggleSelect,
    toggleSelectAll,
    selectButtonRef,
    selectAllRef,
    emptyFallbackRef,
  };
}
