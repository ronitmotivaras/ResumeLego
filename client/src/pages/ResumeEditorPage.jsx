import { useEffect, useRef, useState } from 'react';
import { useBlocker, useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Save,
  Download,
  Palette,
  Layers,
  Loader2,
  Menu,
  Pencil,
  CheckCircle2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { resumeApi } from '../api/resumeApi';
import { buildResumePdfHtml } from '../utils/exportPdfHtml';
import { formatLastEdited } from '../utils/formatLastEdited';
import { useEditorStore } from '../store/useEditorStore';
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
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState('');
  const [isPersonalDrawerOpen, setIsPersonalDrawerOpen] = useState(false);
  const saveAndLeaveRef = useRef(null);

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
    setActiveTab('content');
    setSidebarOpen(false);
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
      <header className="h-14 bg-white border-b border-slate-200 px-4 flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setSidebarOpen((prev) => !prev)}
            className="lg:hidden p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
            aria-label="Toggle sections sidebar"
          >
            <Menu className="h-5 w-5" />
          </button>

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
              className="text-base font-bold text-slate-900 bg-white border border-slate-300 rounded-md px-2 py-0.5 focus:border-slate-900 focus:outline-none min-w-[160px] max-w-xs"
            />
          ) : (
            <button
              type="button"
              onClick={startEditingTitle}
              title={resume.title}
              className="group flex items-center gap-1.5 min-w-0 text-left cursor-pointer rounded-md px-1.5 py-0.5 hover:bg-slate-100"
            >
              <span className="text-base font-bold text-slate-900 truncate max-w-[180px] sm:max-w-xs">
                {resume.title}
              </span>
              <Pencil className="h-3.5 w-3.5 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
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
        <aside
          className={`fixed lg:static inset-y-0 left-0 top-14 z-30 w-[260px] bg-white border-r border-slate-200 p-3 shrink-0 transition-transform lg:translate-x-0 ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <SectionListPanel
            onSelectSection={scrollToPreviewSection}
            collections={data?.libraries?.collections || []}
          />
        </aside>

        <section className="w-80 bg-slate-50 border-r border-slate-200 flex flex-col shrink-0 overflow-hidden">
          <div className="p-2 border-b border-slate-200 grid grid-cols-2 gap-1 bg-white shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('content')}
              className={`flex items-center justify-center gap-1.5 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                activeTab === 'content'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              Content
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('design')}
              className={`flex items-center justify-center gap-1.5 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                activeTab === 'design'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Palette className="h-3.5 w-3.5" />
              Design
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-4">
            {activeTab === 'design' ? (
              <DesignPanel />
            ) : (
              <SectionConfigPanel
                libraries={data?.libraries}
                onOpenPersonalDetails={() => setIsPersonalDrawerOpen(true)}
              />
            )}
          </div>
        </section>

        <main className="flex-1 overflow-y-auto bg-slate-200/70">
          {/* Sticky Status Bar above Preview */}
          <div className="sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-slate-200 px-4 py-2 flex items-center justify-between gap-3">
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
                <span className="inline-flex items-center gap-1.5 text-slate-800 font-medium">
                  <span className="h-2 w-2 rounded-full bg-amber-500" />
                  Unsaved changes
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  All changes saved
                  {resume.updatedAt && (
                    <span className="text-slate-400 hidden md:inline">
                      · {formatLastEdited(resume.updatedAt, 'Saved')}
                    </span>
                  )}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Button
                variant="secondary"
                size="sm"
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

          <div className="p-6">
            <ResumePreview libraries={data?.libraries} />
          </div>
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
