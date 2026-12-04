import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Save, Download, Palette, Layers } from 'lucide-react';
import toast from 'react-hot-toast';
import { resumeApi } from '../api/resumeApi';
import { useEditorStore } from '../store/useEditorStore';
import TopBar from '../components/TopBar';
import SectionListPanel from '../features/resumes/SectionListPanel';
import SectionConfigPanel from '../features/resumes/SectionConfigPanel';
import DesignPanel from '../features/resumes/DesignPanel';
import ResumePreview from '../features/resumes/ResumePreview';
import Button from '../components/Button';

export default function ResumeEditorPage() {
  const { id } = useParams();
  const queryClient = useQueryClient();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const {
    resume,
    activeTab,
    isDirty,
    setResume,
    setTitle,
    setActiveTab,
    markSaved,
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

  const saveMutation = useMutation({
    mutationFn: (payload) => resumeApi.update(id, payload),
    onSuccess: () => {
      markSaved();
      queryClient.invalidateQueries({ queryKey: ['resumes'] });
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to save'),
  });

  const handleSave = () => {
    if (!resume) return;
    saveMutation.mutate({
      title: resume.title,
      templateId: resume.templateId,
      sections: resume.sections,
      theme: resume.theme,
    });
    toast.success('Resume saved');
  };

  useEffect(() => {
    if (!isDirty || !resume) return;
    const timer = setTimeout(() => {
      saveMutation.mutate({
        title: resume.title,
        templateId: resume.templateId,
        sections: resume.sections,
        theme: resume.theme,
      });
    }, 1500);
    return () => clearTimeout(timer);
  }, [isDirty, resume]);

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
      <div className="min-h-screen pt-14 flex items-center justify-center bg-slate-100 text-sm text-slate-500">
        <TopBar />
        Loading editor...
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-slate-100 pt-14 overflow-hidden">
      <TopBar onToggleSidebar={() => setSidebarOpen((prev) => !prev)} />

      {/* Editor Sub-header */}
      <div className="no-print h-12 bg-white border-b border-slate-200 px-4 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <input
            value={resume.title}
            onChange={(e) => setTitle(e.target.value)}
            className="text-sm font-semibold text-slate-900 bg-transparent border-b border-transparent hover:border-slate-300 focus:border-slate-900 focus:outline-none px-1 py-0.5 truncate"
          />
          <span className="text-xs text-slate-400 shrink-0">
            {saveMutation.isPending
              ? 'Saving...'
              : isDirty
              ? 'Unsaved'
              : 'Saved'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant={activeTab === 'design' ? 'primary' : 'secondary'}
            size="sm"
            onClick={() =>
              setActiveTab(activeTab === 'design' ? 'content' : 'design')
            }
          >
            {activeTab === 'design' ? (
              <>
                <Layers className="h-3.5 w-3.5" />
                Sections
              </>
            ) : (
              <>
                <Palette className="h-3.5 w-3.5" />
                Design
              </>
            )}
          </Button>
          <Button variant="secondary" size="sm" onClick={handleSave}>
            <Save className="h-3.5 w-3.5" />
            Save
          </Button>
          <Button size="sm" onClick={() => window.print()}>
            <Download className="h-3.5 w-3.5" />
            Download PDF
          </Button>
        </div>
      </div>

      {/* 3-Panel Editor */}
      <div className="flex-1 flex overflow-hidden relative">
        <aside
          className={`no-print fixed lg:static inset-y-0 left-0 top-[6.5rem] z-30 w-[260px] bg-white border-r border-slate-200 p-3 shrink-0 transition-transform lg:translate-x-0 ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <SectionListPanel onSelectSection={scrollToPreviewSection} />
        </aside>

        <section className="no-print w-80 bg-slate-50 border-r border-slate-200 overflow-y-auto p-4 shrink-0">
          {activeTab === 'design' ? (
            <DesignPanel />
          ) : (
            <SectionConfigPanel libraries={data?.libraries} />
          )}
        </section>

        <main className="flex-1 overflow-y-auto p-6 bg-slate-200/70">
          <ResumePreview libraries={data?.libraries} />
        </main>
      </div>
    </div>
  );
}
