import { create } from 'zustand';
import { moveItem } from '../utils/reorder';

export const useEditorStore = create((set) => ({
  resume: null,
  selectedSectionId: null,
  activeTab: 'content',
  isDirty: false,

  setResume: (resume) =>
    set({
      resume,
      selectedSectionId: resume?.sections?.[0]?.id || null,
      isDirty: false,
    }),

  setActiveTab: (activeTab) => set({ activeTab }),
  selectSection: (selectedSectionId) => set({ selectedSectionId }),
  markSaved: () => set({ isDirty: false }),

  setTitle: (title) =>
    set((state) => ({
      resume: state.resume ? { ...state.resume, title } : null,
      isDirty: true,
    })),

  setTemplateId: (templateId) =>
    set((state) => ({
      resume: state.resume ? { ...state.resume, templateId } : null,
      isDirty: true,
    })),

  moveSection: (index, direction) =>
    set((state) => {
      if (!state.resume) return state;
      const sorted = [...state.resume.sections].sort((a, b) => a.order - b.order);
      const moved = moveItem(sorted, index, direction).map((sec, idx) => ({
        ...sec,
        order: idx,
      }));
      return {
        resume: { ...state.resume, sections: moved },
        isDirty: true,
      };
    }),

  toggleSectionVisibility: (id) =>
    set((state) => {
      if (!state.resume) return state;
      const sections = state.resume.sections.map((s) =>
        s.id === id ? { ...s, visible: !s.visible } : s
      );
      return {
        resume: { ...state.resume, sections },
        isDirty: true,
      };
    }),

  renameSection: (id, title) =>
    set((state) => {
      if (!state.resume) return state;
      const sections = state.resume.sections.map((s) =>
        s.id === id ? { ...s, title } : s
      );
      return {
        resume: { ...state.resume, sections },
        isDirty: true,
      };
    }),

  addCustomSection: (title = 'Custom Section') =>
    set((state) => {
      if (!state.resume) return state;
      const id = crypto.randomUUID();
      const newSec = {
        id,
        type: 'custom',
        title,
        visible: true,
        order: state.resume.sections.length,
        config: { content: '' },
      };
      return {
        resume: {
          ...state.resume,
          sections: [...state.resume.sections, newSec],
        },
        selectedSectionId: id,
        isDirty: true,
      };
    }),

  deleteSection: (id) =>
    set((state) => {
      if (!state.resume) return state;
      const sections = state.resume.sections
        .filter((s) => s.id !== id)
        .map((s, idx) => ({ ...s, order: idx }));
      return {
        resume: { ...state.resume, sections },
        selectedSectionId:
          state.selectedSectionId === id
            ? sections[0]?.id || null
            : state.selectedSectionId,
        isDirty: true,
      };
    }),

  updateSectionConfig: (id, configPatch) =>
    set((state) => {
      if (!state.resume) return state;
      const sections = state.resume.sections.map((s) =>
        s.id === id ? { ...s, config: { ...s.config, ...configPatch } } : s
      );
      return {
        resume: { ...state.resume, sections },
        isDirty: true,
      };
    }),

  updateTheme: (themePatch) =>
    set((state) => {
      if (!state.resume) return state;
      return {
        resume: {
          ...state.resume,
          theme: { ...state.resume.theme, ...themePatch },
        },
        isDirty: true,
      };
    }),
}));
