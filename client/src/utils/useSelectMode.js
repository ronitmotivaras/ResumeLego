import { useState, useEffect, useCallback } from 'react';

export function useSelectMode() {
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);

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
  };
}
