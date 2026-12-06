import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

export const PINCH_SPEED = 0.006; // trackpad pinch (ctrlKey true, real Ctrl not held)
export const TOUCHPAD_SPEED = 0.0015; // Ctrl + two-finger scroll on a touchpad
export const WHEEL_SPEED = 0.0004; // mouse wheel (about 4% per normal notch)
export const MAX_FRAME_STEP = 0.02; // max 2% change per animation frame
export const SMOOTH_MS = 120; // time constant of the glide
export const MIN_ZOOM = 25;
export const MAX_ZOOM = 300;

export const SENSITIVITY_MULTIPLIERS = {
  low: 0.5,
  medium: 1,
  high: 1.6,
};

const MIN_SCALE = MIN_ZOOM / 100;
const MAX_SCALE = MAX_ZOOM / 100;

export function clampZoom(percent) {
  return Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Math.round(percent)));
}

export function clampScale(s) {
  return Math.max(MIN_SCALE, Math.min(MAX_SCALE, s));
}

export function normalizeDeltaY(e) {
  let dy = e.deltaY;
  if (e.deltaMode === 1) dy *= 16;
  else if (e.deltaMode === 2) dy *= 100;
  return dy;
}

export function computePagePoint(scrollPos, cursorPos, contentOffset, oldScale) {
  const safeScale = oldScale || 1;
  return {
    x: (scrollPos.left + cursorPos.x - contentOffset.left) / safeScale,
    y: (scrollPos.top + cursorPos.y - contentOffset.top) / safeScale,
  };
}

export function computeScrollForPoint(pagePoint, cursorPos, contentOffset, newScale) {
  return {
    left: pagePoint.x * newScale + contentOffset.left - cursorPos.x,
    top: pagePoint.y * newScale + contentOffset.top - cursorPos.y,
  };
}

function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Reusable hook for laptop-touchpad-friendly smooth zoom-to-cursor with:
 * - Input type detection (pinch / touchpad scroll / mouse wheel)
 * - Per-frame MAX_FRAME_STEP cap + low-pass inertia filter + 120ms idle reset + 300ms reverse drop
 * - Time-based rAF glide with DOM-direct transform/scroll/wrapper updates
 * - Space+drag / middle-mouse pan, touch pinch, double-click Fit width <-> 100%
 */
export function useZoomToCursor({
  containerRef,
  contentRef,
  transformRef,
  scrollContainerRef,
  zoom,
  fitMode,
  setZoom,
  setFitMode,
  setComputedScale,
  pageWidthPx,
  pageHeightPx,
  pageCount = 1,
  sensitivity = 'medium',
  debugEnabled = false,
}) {
  const [scale, setScale] = useState(1);
  const [isSpacePressed, setIsSpacePressed] = useState(false);
  const [isPanning, setIsPanning] = useState(false);
  const [debugInfo, setDebugInfo] = useState(null);

  const scaleRef = useRef(1);
  const targetScaleRef = useRef(1);
  const glideRafRef = useRef(null);
  const lastSizeRef = useRef({ w: 0, h: 0, mode: null, z: null });
  const pointerAnchorRef = useRef(null);
  const activeAnchorRef = useRef(null);
  const pendingAnchorRef = useRef(null);
  const panStateRef = useRef(null);
  const lastUiUpdateRef = useRef(0);
  const realCtrlRef = useRef(false);
  const sensitivityRef = useRef(sensitivity);
  sensitivityRef.current = sensitivity;
  const debugEnabledRef = useRef(debugEnabled);
  debugEnabledRef.current = debugEnabled;

  const applyScaleToDom = useCallback(
    (s, gliding) => {
      scaleRef.current = s;
      if (transformRef?.current) {
        transformRef.current.style.transform = `scale(${s})`;
        transformRef.current.style.willChange = gliding ? 'transform' : '';
      }
      if (contentRef?.current) {
        contentRef.current.style.width = `${pageWidthPx * s}px`;
        contentRef.current.style.height = `${pageHeightPx * pageCount * s}px`;
      }
    },
    [transformRef, contentRef, pageWidthPx, pageHeightPx, pageCount]
  );

  const stopGlide = useCallback(() => {
    if (glideRafRef.current) {
      cancelAnimationFrame(glideRafRef.current);
      glideRafRef.current = null;
    }
    if (transformRef?.current) {
      transformRef.current.style.willChange = '';
    }
  }, [transformRef]);

  const getContentOffset = useCallback(() => {
    const scrollEl = scrollContainerRef?.current;
    const contentEl = contentRef?.current;
    if (!scrollEl || !contentEl) return { left: 0, top: 0 };
    const scrollRect = scrollEl.getBoundingClientRect();
    const contentRect = contentEl.getBoundingClientRect();
    return {
      left: contentRect.left - scrollRect.left + scrollEl.scrollLeft,
      top: contentRect.top - scrollRect.top + scrollEl.scrollTop,
    };
  }, [scrollContainerRef, contentRef]);

  const captureAnchor = useCallback(
    (anchor) => {
      const scrollEl = scrollContainerRef?.current;
      const contentEl = contentRef?.current;
      if (!scrollEl || !contentEl) return null;
      const offset = getContentOffset();
      const pt = computePagePoint(
        { left: scrollEl.scrollLeft, top: scrollEl.scrollTop },
        anchor,
        offset,
        scaleRef.current
      );
      return {
        contentX: pt.x,
        contentY: pt.y,
        anchorX: anchor.x,
        anchorY: anchor.y,
      };
    },
    [scrollContainerRef, contentRef, getContentOffset]
  );

  const startGlideTo = useCallback(
    (nextTargetScale, anchor, smoothMs = SMOOTH_MS) => {
      targetScaleRef.current = nextTargetScale;

      if (prefersReducedMotion()) {
        stopGlide();
        const scrollEl = scrollContainerRef?.current;
        const captured = anchor && scrollEl ? captureAnchor(anchor) : null;
        applyScaleToDom(nextTargetScale, false);
        if (captured && scrollEl) {
          const offset = getContentOffset();
          const nextScroll = computeScrollForPoint(
            { x: captured.contentX, y: captured.contentY },
            { x: captured.anchorX, y: captured.anchorY },
            offset,
            nextTargetScale
          );
          scrollEl.scrollLeft = nextScroll.left;
          scrollEl.scrollTop = nextScroll.top;
        }
        setScale(nextTargetScale);
        setComputedScale(nextTargetScale);
        return;
      }

      if (anchor) {
        activeAnchorRef.current = anchor;
      }

      if (glideRafRef.current) return;

      let lastTime = performance.now();

      const step = (now) => {
        const dt = Math.min(50, Math.max(0, now - lastTime));
        lastTime = now;

        const current = scaleRef.current;
        const target = targetScaleRef.current;
        const relDiff = Math.abs(target - current) / (target || 1);

        const scrollEl = scrollContainerRef?.current;
        const curAnchor = activeAnchorRef.current;
        const captured = curAnchor && scrollEl ? captureAnchor(curAnchor) : null;

        if (relDiff < 0.0005) {
          applyScaleToDom(target, false);
          if (captured && scrollEl) {
            const offset = getContentOffset();
            const nextScroll = computeScrollForPoint(
              { x: captured.contentX, y: captured.contentY },
              { x: captured.anchorX, y: captured.anchorY },
              offset,
              target
            );
            scrollEl.scrollLeft = nextScroll.left;
            scrollEl.scrollTop = nextScroll.top;
          }
          activeAnchorRef.current = null;
          glideRafRef.current = null;
          setScale(target);
          setComputedScale(target);
          return;
        }

        const alpha = 1 - Math.exp(-dt / smoothMs);
        const next = current + (target - current) * alpha;

        applyScaleToDom(next, true);
        if (captured && scrollEl) {
          const offset = getContentOffset();
          const nextScroll = computeScrollForPoint(
            { x: captured.contentX, y: captured.contentY },
            { x: captured.anchorX, y: captured.anchorY },
            offset,
            next
          );
          scrollEl.scrollLeft = nextScroll.left;
          scrollEl.scrollTop = nextScroll.top;
        }

        if (now - lastUiUpdateRef.current >= 100) {
          lastUiUpdateRef.current = now;
          setComputedScale(next);
        }

        glideRafRef.current = requestAnimationFrame(step);
      };

      glideRafRef.current = requestAnimationFrame(step);
    },
    [stopGlide, scrollContainerRef, captureAnchor, applyScaleToDom, getContentOffset, setComputedScale]
  );

  // Track real Ctrl / Meta key state
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Control' || e.key === 'Meta') {
        realCtrlRef.current = true;
      }
    };
    const onKeyUp = (e) => {
      if (e.key === 'Control' || e.key === 'Meta') {
        realCtrlRef.current = false;
      }
    };
    const onBlur = () => {
      realCtrlRef.current = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  // Compute scale on fitMode/zoom/container resize
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    let rafId = null;

    const updateScale = (force = false) => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      const prev = lastSizeRef.current;
      if (!force && prev.w === w && prev.h === h && prev.mode === fitMode && prev.z === zoom) {
        return;
      }
      const modeChangedToFit = prev.mode !== fitMode && fitMode !== 'manual';
      const switchedTo100 =
        prev.mode !== 'manual' && fitMode === 'manual' && zoom === 100 && !pointerAnchorRef.current;
      lastSizeRef.current = { w, h, mode: fitMode, z: zoom };

      if (fitMode === 'manual') {
        const nextTarget = clampScale(zoom / 100);
        const scrollEl = scrollContainerRef?.current;
        if (switchedTo100) {
          pendingAnchorRef.current = { type: 'top' };
          startGlideTo(nextTarget, null, 180);
        } else if (scrollEl) {
          const anchor = pointerAnchorRef.current || {
            x: scrollEl.clientWidth / 2,
            y: scrollEl.clientHeight / 2,
          };
          pointerAnchorRef.current = null;
          startGlideTo(nextTarget, anchor, SMOOTH_MS);
        } else {
          stopGlide();
          applyScaleToDom(nextTarget, false);
          setScale(nextTarget);
          setComputedScale(nextTarget);
        }
      } else {
        const availW = Math.max(240, w - 32);
        const availH = Math.max(320, h - 32);
        let nextScale = 1;
        if (fitMode === 'page') {
          nextScale = Math.max(
            MIN_SCALE,
            Math.min(availW / pageWidthPx, availH / pageHeightPx, MAX_SCALE)
          );
        } else {
          nextScale = Math.max(MIN_SCALE, Math.min(availW / pageWidthPx, MAX_SCALE));
        }
        if (modeChangedToFit) {
          pendingAnchorRef.current = { type: 'top' };
          startGlideTo(nextScale, null, 180);
        } else {
          stopGlide();
          targetScaleRef.current = nextScale;
          applyScaleToDom(nextScale, false);
          setScale(nextScale);
          setComputedScale(nextScale);
        }
      }
    };

    updateScale(true);
    const observer = new ResizeObserver(() => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => updateScale(false));
    });
    observer.observe(el);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [
    fitMode,
    zoom,
    setComputedScale,
    scrollContainerRef,
    containerRef,
    pageWidthPx,
    pageHeightPx,
    startGlideTo,
    stopGlide,
    applyScaleToDom,
  ]);

  // Reset scroll to top & center horizontally when switching to Fit width / Fit page / 100%
  useLayoutEffect(() => {
    const pending = pendingAnchorRef.current;
    const scrollEl = scrollContainerRef?.current;
    if (!pending || !scrollEl) return;
    pendingAnchorRef.current = null;

    if (pending.type === 'top') {
      scrollEl.scrollTop = 0;
      const maxLeft = Math.max(0, scrollEl.scrollWidth - scrollEl.clientWidth);
      scrollEl.scrollLeft = maxLeft > 0 ? maxLeft / 2 : 0;
    }
  }, [scale, scrollContainerRef]);

  useEffect(() => () => stopGlide(), [stopGlide]);

  // Laptop-touchpad-friendly Ctrl/Meta + wheel listener attached ONLY to scrollContainerRef
  useEffect(() => {
    const scrollEl = scrollContainerRef?.current;
    if (!scrollEl) return;

    let wheelRaf = null;
    let accumulated = 0;
    let filtered = 0;
    let lastWheelTime = 0;
    let lastDir = 0;
    let lastDirTime = 0;
    let lastClientX = 0;
    let lastClientY = 0;
    let lastEventMeta = null;

    const processFrame = () => {
      wheelRaf = null;
      const now = performance.now();

      // 120ms idle reset: stop adding to target when fingers lift
      if (now - lastWheelTime > 120) {
        accumulated = 0;
        filtered = 0;
        return;
      }

      // Low-pass filter on accumulated delta
      filtered = filtered * 0.6 + accumulated * 0.4;
      accumulated = 0;

      if (Math.abs(filtered) < 0.0001) {
        filtered = 0;
        return;
      }

      const rawFactor = Math.exp(-filtered);
      const factor = Math.max(1 - MAX_FRAME_STEP, Math.min(1 + MAX_FRAME_STEP, rawFactor));

      const rect = scrollEl.getBoundingClientRect();
      const anchor = {
        x: lastClientX - rect.left,
        y: lastClientY - rect.top,
      };

      const baseScale = targetScaleRef.current || scaleRef.current || 1;
      const nextScale = clampScale(baseScale * factor);
      const newPercent = clampZoom(nextScale * 100);

      if (debugEnabledRef.current && lastEventMeta) {
        setDebugInfo({
          ...lastEventMeta,
          factor: factor.toFixed(4),
          targetZoom: `${newPercent}%`,
          currentZoom: `${Math.round((scaleRef.current || 1) * 100)}%`,
        });
      }

      pointerAnchorRef.current = anchor;
      setZoom(newPercent);
    };

    const onWheel = (e) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();

      const now = performance.now();
      const realCtrl = realCtrlRef.current;
      const normDy = normalizeDeltaY(e);
      if (normDy === 0) return;

      let inputType = 'wheel';
      let baseSpeed = WHEEL_SPEED;
      if (e.ctrlKey && !realCtrl) {
        inputType = 'pinch';
        baseSpeed = PINCH_SPEED;
      } else if (realCtrl && e.deltaMode === 0 && Math.abs(e.deltaY) < 50) {
        inputType = 'touchpad scroll';
        baseSpeed = TOUCHPAD_SPEED;
      }

      const mult = SENSITIVITY_MULTIPLIERS[sensitivityRef.current] ?? 1;
      const weighted = normDy * baseSpeed * mult;
      const dir = Math.sign(weighted);

      // Opposite direction within 300ms: drop old accumulated/filtered momentum immediately
      if (dir !== 0 && lastDir !== 0 && dir !== lastDir && now - lastDirTime <= 300) {
        accumulated = 0;
        filtered = 0;
        targetScaleRef.current = scaleRef.current;
      }
      if (dir !== 0) {
        lastDir = dir;
        lastDirTime = now;
      }

      accumulated += weighted;
      lastWheelTime = now;
      lastClientX = e.clientX;
      lastClientY = e.clientY;
      lastEventMeta = {
        inputType,
        deltaY: Math.round(e.deltaY * 100) / 100,
        deltaMode: e.deltaMode,
        ctrlKey: e.ctrlKey,
        realCtrl,
      };

      if (!wheelRaf) {
        wheelRaf = requestAnimationFrame(processFrame);
      }
    };

    scrollEl.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      scrollEl.removeEventListener('wheel', onWheel);
      if (wheelRaf) cancelAnimationFrame(wheelRaf);
    };
  }, [scrollContainerRef, setZoom]);

  // Touch pinch zoom toward midpoint of two fingers
  useEffect(() => {
    const scrollEl = scrollContainerRef?.current;
    if (!scrollEl) return;
    let initialDist = null;
    let initialPercent = 100;

    const getDistance = (t1, t2) => Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);

    const onTouchStart = (e) => {
      if (e.touches.length === 2) {
        stopGlide();
        initialDist = getDistance(e.touches[0], e.touches[1]);
        initialPercent = Math.round((scaleRef.current || 1) * 100);
      }
    };

    const onTouchMove = (e) => {
      if (e.touches.length !== 2 || !initialDist) return;
      e.preventDefault();
      const dist = getDistance(e.touches[0], e.touches[1]);
      const rect = scrollEl.getBoundingClientRect();
      const midX = (e.touches[0].clientX + e.touches[1].clientX) / 2 - rect.left;
      const midY = (e.touches[0].clientY + e.touches[1].clientY) / 2 - rect.top;
      const newPercent = clampZoom(initialPercent * (dist / initialDist));
      if (newPercent !== Math.round((scaleRef.current || 1) * 100)) {
        pointerAnchorRef.current = { x: midX, y: midY };
        setZoom(newPercent);
      }
    };

    const onTouchEnd = (e) => {
      if (e.touches.length < 2) {
        initialDist = null;
      }
    };

    scrollEl.addEventListener('touchstart', onTouchStart, { passive: true });
    scrollEl.addEventListener('touchmove', onTouchMove, { passive: false });
    scrollEl.addEventListener('touchend', onTouchEnd, { passive: true });
    return () => {
      scrollEl.removeEventListener('touchstart', onTouchStart);
      scrollEl.removeEventListener('touchmove', onTouchMove);
      scrollEl.removeEventListener('touchend', onTouchEnd);
    };
  }, [scrollContainerRef, setZoom, stopGlide]);

  // Space + drag or middle-mouse-button pan
  useEffect(() => {
    const scrollEl = scrollContainerRef?.current;
    if (!scrollEl) return;

    const isEditableTarget = (target) => {
      if (!target) return false;
      const tag = target.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
    };

    const onKeyDown = (e) => {
      if (e.code === 'Space' && !e.repeat && !isEditableTarget(e.target)) {
        e.preventDefault();
        setIsSpacePressed(true);
      }
    };

    const onKeyUp = (e) => {
      if (e.code === 'Space') {
        setIsSpacePressed(false);
        panStateRef.current = null;
        setIsPanning(false);
      }
    };

    const onPointerDown = (e) => {
      const isMiddle = e.button === 1;
      const isSpaceDrag = e.button === 0 && isSpacePressed;
      if (!isMiddle && !isSpaceDrag) return;
      e.preventDefault();
      stopGlide();
      panStateRef.current = {
        startX: e.clientX,
        startY: e.clientY,
        scrollLeft: scrollEl.scrollLeft,
        scrollTop: scrollEl.scrollTop,
      };
      setIsPanning(true);
    };

    const onPointerMove = (e) => {
      const pan = panStateRef.current;
      if (!pan) return;
      scrollEl.scrollLeft = pan.scrollLeft - (e.clientX - pan.startX);
      scrollEl.scrollTop = pan.scrollTop - (e.clientY - pan.startY);
    };

    const onPointerUp = () => {
      if (panStateRef.current) {
        panStateRef.current = null;
        setIsPanning(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    scrollEl.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      scrollEl.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, [scrollContainerRef, isSpacePressed, stopGlide]);

  const handleDoubleClick = useCallback(
    (e) => {
      if (e.target.closest('section, button, a, input, textarea, [data-section-id]')) return;
      stopGlide();
      if (fitMode === 'width') {
        setZoom(100);
      } else {
        setFitMode('width');
      }
    },
    [fitMode, setZoom, setFitMode, stopGlide]
  );

  return {
    scale,
    isSpacePressed,
    isPanning,
    handleDoubleClick,
    debugInfo,
  };
}
