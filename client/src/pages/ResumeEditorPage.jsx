import { useEffect, useRef, useState } from 'react';
import { useBlocker, useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Save,
  Download,
  Layers,
  Loader2,
  Pencil,
  CheckCircle2,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Check,
  Menu,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { resumeApi } from '../api/resumeApi';
import { buildResumePdfHtml } from '../utils/exportPdfHtml';
import { formatLastEdited } from '../utils/formatLastEdited';
import { useEditorStore } from '../store/useEditorStore';
import { useEditorUIStore } from '../store/useEditorUIStore';
import SectionListPanel from '../features/resumes/SectionListPanel';
import SectionConfigPanel from '../features/resumes/SectionConfigPanel';
import DesignPanel from '../features/resumes/DesignPanel';
import ResumePreview from '../features/resumes/ResumePreview';
import PersonalDetailsDrawer from '../features/resumes/PersonalDetailsDrawer';
import Button from '../components/Button';
import ConfirmDialog from '../components/ConfirmDialog';

export default function ResumeEditorPage() {
  const { id } = useParams();
  const queryClient = useQueryClient();
  const [isExporting, setIsExporting] = useState(false);
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState('');
  const [isPersonalDrawerOpen, setIsPersonalDrawerOpen] = useState(false);
  const [pageCount, setPageCount] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const [zoomMenuOpen, setZoomMenuOpen] = useState(false);
  const [toolbarWidth, setToolbarWidth] = useState(1000);
  const toolbarRef = useRef(null);
  const zoomMenuRef = useRef(null);
  const zoomBtnRef = useRef(null);
  const zoomHoldRef = useRef(null);
  const previewScrollRef = useRef(null);
  const saveAndLeaveRef = useRef(null);

  const {
    sidebarOpen,
    openSectionId,
    openDesignTopic,
    focusMode,
    zoom,
    fitMode,
    computedScale,
    toggleSidebar,
    closeSection,
    closeMiddlePanel,
    toggleFocusMode,
    exitFocusMode,
    zoomBy,
    setZoom,
    setFitMode,
  } = useEditorUIStore();

  const displayZoom = fitMode === 'manual' ? zoom : Math.round(computedScale * 100);

  useEffect(() => {
    const el = toolbarRef.current;
    if (!el) return;
    const obs = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setToolbarWidth(entry.contentRect.width);
      }
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    if (!zoomMenuOpen) return;
    const onDown = (e) => {
      if (zoomMenuRef.current && !zoomMenuRef.current.contains(e.target)) {
        setZoomMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [zoomMenuOpen]);

  const isNarrowToolbar = toolbarWidth < 760;
  const isVeryNarrowToolbar = toolbarWidth < 560;

  const startZoomHold = (dir) => {
    zoomBy(dir);
    const startTime = Date.now();
    const tick = () => {
      const elapsed = Date.now() - startTime;
      const step = elapsed > 600 ? 5 : 1;
      const delay = elapsed > 600 ? 50 : 120;
      zoomBy(dir * step);
      zoomHoldRef.current = setTimeout(tick, delay);
    };
    zoomHoldRef.current = setTimeout(tick, 300);
  };

  const stopZoomHold = () => {
    if (zoomHoldRef.current) {
      clearTimeout(zoomHoldRef.current);
      zoomHoldRef.current = null;
    }
  };

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === '\\') {
        e.preventDefault();
        toggleFocusMode();
      } else if (e.key === 'Escape') {
        if (focusMode) {
          exitFocusMode();
        } else if ((openSectionId || openDesignTopic) && !isPersonalDrawerOpen && blocker.state !== 'blocked') {
          closeMiddlePanel();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [focusMode, openSectionId, openDesignTopic, isPersonalDrawerOpen, toggleFocusMode, exitFocusMode, closeMiddlePanel]);

  const scrollToPage = (page) => {
    const target = Math.max(1, Math.min(pageCount, page));
    setCurrentPage(target);
    const el = previewScrollRef.current;
    if (el) {
      el.scrollTo({ top: (target - 1) * 1123, behavior: 'smooth' });
    }
  };

  const {
    resume,
    activeTab,
    isDirty,
    setResume,
    setTitle,
    setActiveTab,
    markSaved,
    discardChanges,
  } = useEditorStore();

  const { data, isLoading } = useQuery({
    queryKey: ['resume-full', id],
    queryFn: () => resumeApi.getFull(id),
  });

  useEffect(() => {
    if (data?.resume) {
      setResume(data.resume);
    }
  }, [data, setResume]);

  useEffect(() => {
    if (resume?.title) {
      document.title = `${isDirty ? '* ' : ''}${resume.title} - ResumeLego`;
    }
    return () => {
      document.title = 'ResumeLego';
    };
  }, [resume?.title, isDirty]);

  const saveMutation = useMutation({
    mutationFn: (payload) => resumeApi.update(id, payload),
    onSuccess: (updated) => {
      markSaved(updated);
      queryClient.invalidateQueries({ queryKey: ['resumes'] });
      toast.success('Resume saved');
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to save'),
  });

  const hasUnsavedChanges =
    isDirty || saveMutation.isPending || saveMutation.isError;

  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      hasUnsavedChanges && currentLocation.pathname !== nextLocation.pathname
  );

  useEffect(() => {
    if (!hasUnsavedChanges) return;
    const handleBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedChanges]);

  useEffect(() => {
    if (blocker.state === 'blocked' && saveAndLeaveRef.current) {
      saveAndLeaveRef.current.focus();
    }
  }, [blocker.state]);

  const handleSaveAndLeave = async () => {
    if (!resume) return;
    try {
      await saveMutation.mutateAsync({
        title: resume.title,
        templateId: resume.templateId,
        sections: resume.sections,
        theme: resume.theme,
      });
      blocker.proceed();
    } catch {
      // error toast handled by mutation onError; stay on page
    }
  };

  const handleSave = () => {
    if (!resume || !isDirty || saveMutation.isPending) return;
    saveMutation.mutate({
      title: resume.title,
      templateId: resume.templateId,
      sections: resume.sections,
      theme: resume.theme,
    });
  };

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleSave();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const startEditingTitle = () => {
    setTitleDraft(resume?.title || '');
    setIsEditingTitle(true);
  };

  const commitTitle = () => {
    const trimmed = titleDraft.trim() || 'Untitled resume';
    if (trimmed !== resume?.title) {
      setTitle(trimmed);
    }
    setIsEditingTitle(false);
  };

  const cancelTitle = () => {
    setIsEditingTitle(false);
  };

  const handleDownloadPdf = async () => {
    const previewEl = document.getElementById('resume-preview-sheet');
    if (!previewEl || !resume) return;

    setIsExporting(true);
    try {
      const html = buildResumePdfHtml(previewEl);
      const blob = await resumeApi.exportPdf(id, html);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${(resume.title || 'resume').trim()}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success('PDF downloaded');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to generate PDF');
    } finally {
      setIsExporting(false);
    }
  };

  const scrollToPreviewSection = (sectionId) => {
    const el = document.getElementById(`preview-section-${sectionId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };

  if (isLoading || !resume) {
    return (
      <div className="h-screen flex items-center justify-center bg-slate-100 text-sm text-slate-500">
        Loading editor...
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-slate-100 overflow-hidden">
      {/* Single Editor Header (56px) */}
      <header className="h-14 bg-white border-b border-slate-200 px-3 sm:px-4 flex items-center justify-between gap-2 sm:gap-4 shrink-0">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          {!focusMode && (
            <button
              type="button"
              onClick={toggleSidebar}
              aria-label="Toggle editor sidebar"
              className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 lg:hidden cursor-pointer shrink-0"
            >
              <Menu className="h-5 w-5" />
            </button>
          )}
          <div className="h-8 w-8 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
            <Layers className="h-4 w-4" />
          </div>

          {isEditingTitle ? (
            <input
              value={titleDraft}
              onChange={(e) => setTitleDraft(e.target.value)}
              onBlur={commitTitle}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitTitle();
                if (e.key === 'Escape') cancelTitle();
              }}
              autoFocus
              onFocus={(e) => e.target.select()}
              className="text-base font-bold text-slate-900 bg-white border border-slate-300 rounded-md px-2 py-0.5 focus:border-slate-900 focus:outline-none min-w-0 w-40 sm:w-64"
            />
          ) : (
            <button
              type="button"
              onClick={startEditingTitle}
              title={resume.title}
              aria-label="Rename resume"
              className="group flex items-center gap-1.5 min-w-0 text-left cursor-text rounded-md px-1.5 py-0.5 hover:bg-slate-100"
            >
              <span className="text-sm sm:text-base font-bold text-slate-900 truncate max-w-[140px] sm:max-w-xs group-hover:underline underline-offset-2">
                {resume.title}
              </span>
              <Pencil className="h-3.5 w-3.5 text-slate-400 group-hover:text-slate-600 transition-colors shrink-0" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button size="sm" onClick={handleDownloadPdf} disabled={isExporting}>
            {isExporting ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Preparing PDF...
              </>
            ) : (
              <>
                <Download className="h-3.5 w-3.5" />
                Download PDF
              </>
            )}
          </Button>
        </div>
      </header>

      {/* 3-Panel Editor */}
      <div className="flex-1 flex overflow-hidden relative">
        {!focusMode && (
          <aside
            id="editor-sidebar"
            className={`fixed lg:static inset-y-0 left-0 top-14 z-30 bg-white border-r border-slate-200 shrink-0 transition-all duration-200 ease-out motion-reduce:transition-none ${
              sidebarOpen
                ? 'w-[260px] translate-x-0'
                : 'w-[260px] -translate-x-full lg:translate-x-0 lg:w-[52px] overflow-hidden'
            }`}
          >
            <SectionListPanel
              onSelectSection={scrollToPreviewSection}
              collections={data?.libraries?.collections || []}
              libraries={data?.libraries}
              collapsed={!sidebarOpen}
            />
          </aside>
        )}

        {!focusMode && sidebarOpen && (
          <div
            onClick={toggleSidebar}
            className="fixed inset-0 top-14 z-20 bg-black/30 lg:hidden"
          />
        )}

        {!focusMode && (
          <section
            id="editor-settings"
            className={`bg-slate-50 border-r border-slate-200 flex flex-col shrink-0 overflow-hidden transition-all duration-200 ease-out motion-reduce:transition-none ${
              openSectionId || openDesignTopic
                ? 'fixed inset-0 top-14 z-40 w-full sm:w-80 lg:static lg:z-auto lg:w-80'
                : 'w-0 border-r-0 pointer-events-none lg:pointer-events-auto'
            }`}
          >
          <div className="flex-1 overflow-y-auto p-4">
            {openDesignTopic ? (
              <DesignPanel topic={openDesignTopic} onClose={closeMiddlePanel} />
            ) : (
              <SectionConfigPanel
                libraries={data?.libraries}
                onOpenPersonalDetails={() => setIsPersonalDrawerOpen(true)}
              />
            )}
          </div>
        </section>
        )}

        <main className="flex-1 min-w-0 h-full flex flex-col overflow-hidden bg-slate-200/70 relative">
          {focusMode && (
            <button
              type="button"
              onClick={exitFocusMode}
              className="fixed top-16 left-4 z-30 inline-flex items-center gap-1.5 rounded-lg bg-white/95 backdrop-blur border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 shadow-sm hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-900 cursor-pointer"
            >
              <Minimize2 className="h-3.5 w-3.5" />
              Exit focus (Esc)
            </button>
          )}

          {/* Fixed Toolbar above Preview ScrollArea */}
          <div
            ref={toolbarRef}
            className="shrink-0 z-20 bg-white border-b border-slate-200 px-2.5 sm:px-4 h-11 flex items-center justify-between gap-2"
          >
            <div className="flex items-center gap-2 text-xs min-w-0">
              {saveMutation.isPending ? (
                <span className="inline-flex items-center gap-1.5 text-slate-500">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Saving...
                </span>
              ) : saveMutation.isError ? (
                <span className="inline-flex items-center gap-2 text-red-600 font-medium">
                  Couldn&apos;t save
                  <button
                    type="button"
                    onClick={handleSave}
                    className="underline hover:text-red-700 cursor-pointer"
                  >
                    Retry
                  </button>
                </span>
              ) : isDirty ? (
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-6 items-center gap-1.5 rounded-full bg-amber-50 border border-amber-200 px-2.5 text-[11px] font-medium text-amber-800">
                    <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                    Unsaved changes
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm('Discard all unsaved changes?')) {
                        discardChanges();
                      }
                    }}
                    className="text-xs text-slate-500 hover:text-slate-900 underline underline-offset-2 cursor-pointer"
                  >
                    Discard
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-6 items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 text-[11px] font-medium text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    All changes saved
                  </span>
                  {resume.updatedAt && (
                    <span className="text-[11px] text-slate-400 hidden md:inline">
                      {formatLastEdited(resume.updatedAt, 'Saved')}
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {/* Page indicator */}
              <div className="hidden sm:flex items-center gap-1 text-xs text-slate-600 border-r border-slate-200 pr-2">
                <button
                  type="button"
                  onClick={() => scrollToPage(currentPage - 1)}
                  disabled={currentPage <= 1}
                  aria-label="Previous page"
                  className="p-1 rounded hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <span className="tabular-nums">
                  Page {currentPage} of {pageCount}
                </span>
                <button
                  type="button"
                  onClick={() => scrollToPage(currentPage + 1)}
                  disabled={currentPage >= pageCount}
                  aria-label="Next page"
                  className="p-1 rounded hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
                {pageCount > 2 && (
                  <span className="ml-1 text-[11px] font-medium text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded">
                    Your resume is {pageCount} pages
                  </span>
                )}
              </div>

              {/* Zoom controls */}
              <div className="hidden md:flex items-center gap-0.5 text-xs text-slate-600 border-r border-slate-200 pr-2">
                <button
                  type="button"
                  onPointerDown={() => startZoomHold(-1)}
                  onPointerUp={stopZoomHold}
                  onPointerLeave={stopZoomHold}
                  onPointerCancel={stopZoomHold}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      zoomBy(-1);
                    }
                  }}
                  aria-label="Zoom out 1%"
                  className="p-1 rounded hover:bg-slate-100 cursor-pointer select-none"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <div ref={zoomMenuRef} className="relative">
                  <button
                    ref={zoomBtnRef}
                    type="button"
                    aria-haspopup="menu"
                    aria-expanded={zoomMenuOpen}
                    onClick={() => setZoomMenuOpen((o) => !o)}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') {
                        setZoomMenuOpen(false);
                        zoomBtnRef.current?.focus();
                      }
                    }}
                    className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium tabular-nums text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    <span>{displayZoom}%</span>
                    <ChevronDown className="h-3 w-3 text-slate-400" />
                  </button>
                  {zoomMenuOpen && (
                    <div
                      role="menu"
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') {
                          e.stopPropagation();
                          setZoomMenuOpen(false);
                          zoomBtnRef.current?.focus();
                        }
                      }}
                      className="absolute right-0 mt-1 w-32 rounded-lg border border-slate-200 bg-white py-1 shadow-lg z-30"
                    >
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setFitMode('width');
                          setZoomMenuOpen(false);
                          zoomBtnRef.current?.focus();
                        }}
                        className="w-full flex items-center justify-between px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        <span>Fit width</span>
                        {fitMode === 'width' && <Check className="h-3.5 w-3.5 text-slate-900" />}
                      </button>
                      {[50, 75, 100, 125, 150, 200].map((pct) => (
                        <button
                          key={pct}
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setZoom(pct);
                            setZoomMenuOpen(false);
                            zoomBtnRef.current?.focus();
                          }}
                          className="w-full flex items-center justify-between px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          <span>{pct}%</span>
                          {fitMode === 'manual' && displayZoom === pct && (
                            <Check className="h-3.5 w-3.5 text-slate-900" />
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onPointerDown={() => startZoomHold(1)}
                  onPointerUp={stopZoomHold}
                  onPointerLeave={stopZoomHold}
                  onPointerCancel={stopZoomHold}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      zoomBy(1);
                    }
                  }}
                  aria-label="Zoom in 1%"
                  className="p-1 rounded hover:bg-slate-100 cursor-pointer select-none"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>

              <Button
                variant="ghost"
                size="sm"
                onClick={toggleFocusMode}
                title="Focus mode (Ctrl+\)"
              >
                <Maximize2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Focus</span>
              </Button>

              <Button
                variant={isDirty ? 'primary' : 'secondary'}
                size="sm"
                title="Save (Ctrl+S)"
                onClick={handleSave}
                disabled={!isDirty || saveMutation.isPending}
              >
                {saveMutation.isPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Save className="h-3.5 w-3.5" />
                )}
                <span className="hidden sm:inline">
                  {saveMutation.isPending ? 'Saving...' : 'Save'}
                </span>
              </Button>
            </div>
          </div>

          <div ref={previewScrollRef} className="flex-1 min-h-0 overflow-auto p-6">
            <ResumePreview
              libraries={data?.libraries}
              onPageCountChange={setPageCount}
              scrollContainerRef={previewScrollRef}
            />
          </div>
          {fitMode === 'manual' && !focusMode && 794 * computedScale > toolbarWidth - 48 && (
            <div className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 z-20">
              <div className="pointer-events-auto inline-flex items-center gap-2 rounded-full bg-slate-900/90 text-white px-3 py-1.5 text-xs shadow-lg">
                <span>Page is wider than the view</span>
                <span className="text-slate-400">·</span>
                <button
                  type="button"
                  onClick={() => setFitMode('width')}
                  className="font-semibold underline hover:text-slate-200 cursor-pointer"
                >
                  Fit width
                </button>
              </div>
            </div>
          )}
        </main>
      </div>

      <ConfirmDialog
        isOpen={blocker.state === 'blocked'}
        onClose={() => blocker.reset()}
        onConfirm={() => {
          discardChanges();
          blocker.proceed();
        }}
        title="Discard changes?"
        message={`You have unsaved changes in ${resume.title}. If you leave now, they will be lost.`}
        confirmLabel="Discard changes"
        variant="danger"
        defaultFocus="cancel"
      />

      <PersonalDetailsDrawer
        isOpen={isPersonalDrawerOpen}
        onClose={() => setIsPersonalDrawerOpen(false)}
        resumeId={id}
      />
    </div>
  );
}
