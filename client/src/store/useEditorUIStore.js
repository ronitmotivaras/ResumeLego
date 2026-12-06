import { create } from 'zustand';

const STORAGE_KEY = 'editorSidebarOpen';

function loadSidebarPref() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw !== null) return raw === 'true';
  } catch {
    // ignore storage errors
  }
  return typeof window !== 'undefined' ? window.innerWidth >= 1024 : true;
}

function saveSidebarPref(open) {
  try {
    localStorage.setItem(STORAGE_KEY, String(open));
  } catch {
    // ignore storage errors
  }
}

export const MIN_ZOOM = 25;
export const MAX_ZOOM = 200;
const clampZoom = (z) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Math.round(z)));

export const useEditorUIStore = create((set, get) => ({
  sidebarOpen: loadSidebarPref(),
  openSectionId: null,
  openDesignTopic: null,
  focusMode: false,
  preFocusSidebar: null,
  preFocusSectionId: null,
  zoom: 100,
  fitMode: 'width', // 'width' | 'page' | 'manual'
  computedScale: 1,
  pageCount: 1,
  showMarginGuides: false,
  hoveredTextStyle: null,
  setPageCount: (pageCount) => set({ pageCount }),
  setShowMarginGuides: (showMarginGuides) => set({ showMarginGuides }),
  setHoveredTextStyle: (hoveredTextStyle) => set({ hoveredTextStyle }),

  toggleSidebar: () =>
    set((state) => {
      const next = !state.sidebarOpen;
      saveSidebarPref(next);
      return { sidebarOpen: next };
    }),

  setSidebarOpen: (open) =>
    set(() => {
      saveSidebarPref(open);
      return { sidebarOpen: open };
    }),

  openSection: (id) => set({ openSectionId: id, openDesignTopic: null }),

  closeSection: () => set({ openSectionId: null }),

  toggleSection: (id) =>
    set((state) => ({
      openSectionId: state.openSectionId === id ? null : id,
      openDesignTopic: null,
    })),

  openDesign: (topic) => set({ openDesignTopic: topic, openSectionId: null }),

  closeDesign: () => set({ openDesignTopic: null }),

  toggleDesign: (topic) =>
    set((state) => ({
      openDesignTopic: state.openDesignTopic === topic ? null : topic,
      openSectionId: null,
    })),

  closeMiddlePanel: () => set({ openSectionId: null, openDesignTopic: null }),

  enterFocusMode: () =>
    set((state) => {
      if (state.focusMode) return state;
      return {
        focusMode: true,
        preFocusSidebar: state.sidebarOpen,
        preFocusSectionId: state.openSectionId,
        sidebarOpen: false,
        openSectionId: null,
      };
    }),

  exitFocusMode: () =>
    set((state) => {
      if (!state.focusMode) return state;
      return {
        focusMode: false,
        sidebarOpen: state.preFocusSidebar ?? true,
        openSectionId: state.preFocusSectionId ?? null,
        preFocusSidebar: null,
        preFocusSectionId: null,
      };
    }),

  toggleFocusMode: () => {
    const { focusMode, enterFocusMode, exitFocusMode } = get();
    if (focusMode) exitFocusMode();
    else enterFocusMode();
  },

  setZoom: (zoom) => set({ zoom: clampZoom(zoom), fitMode: 'manual' }),

  zoomBy: (delta) =>
    set((state) => {
      const current = state.fitMode === 'manual' ? state.zoom : Math.round(state.computedScale * 100);
      return { zoom: clampZoom(current + delta), fitMode: 'manual' };
    }),

  zoomIn: () => get().zoomBy(1),

  zoomOut: () => get().zoomBy(-1),

  setFitMode: (fitMode) => set({ fitMode }),

  setComputedScale: (computedScale) => set({ computedScale }),
}));
