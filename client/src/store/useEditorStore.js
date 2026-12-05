import { create } from 'zustand';
import { moveItem } from '../utils/reorder';

function pickComparable(r) {
  if (!r) return null;
  return {
    title: r.title,
    templateId: r.templateId,
    sections: r.sections,
    theme: r.theme,
  };
}

function isSameResume(a, b) {
  if (!a || !b) return true;
  return JSON.stringify(pickComparable(a)) === JSON.stringify(pickComparable(b));
}

function withDirty(state, nextResume) {
  return {
    resume: nextResume,
    isDirty: !isSameResume(state.savedResume, nextResume),
  };
}

export const useEditorStore = create((set) => ({
  savedResume: null,
  resume: null,
  selectedSectionId: null,
  activeTab: 'content',
  isDirty: false,

  setResume: (resume) =>
    set({
      savedResume: resume ? structuredClone(resume) : null,
      resume: resume ? structuredClone(resume) : null,
      selectedSectionId: resume?.sections?.[0]?.id || null,
      isDirty: false,
    }),

  setActiveTab: (activeTab) => set({ activeTab }),
  selectSection: (selectedSectionId) => set({ selectedSectionId }),

  markSaved: (updated) =>
    set((state) => {
      const next = updated ? structuredClone(updated) : structuredClone(state.resume);
      return {
        savedResume: next,
        resume: next ? structuredClone(next) : null,
        isDirty: false,
      };
    }),

  discardChanges: () =>
    set((state) => ({
      resume: state.savedResume ? structuredClone(state.savedResume) : null,
      isDirty: false,
    })),

  setTitle: (title) =>
    set((state) => {
      if (!state.resume) return state;
      return withDirty(state, { ...state.resume, title });
    }),

  setTemplateId: (templateId) =>
    set((state) => {
      if (!state.resume) return state;
      return withDirty(state, { ...state.resume, templateId });
    }),

  moveSection: (index, direction) =>
    set((state) => {
      if (!state.resume) return state;
      const sorted = [...state.resume.sections].sort((a, b) => a.order - b.order);
      const moved = moveItem(sorted, index, direction).map((sec, idx) => ({
        ...sec,
        order: idx,
      }));
      return withDirty(state, { ...state.resume, sections: moved });
    }),

  reorderSections: (newSections) =>
    set((state) => {
      if (!state.resume) return state;
      const reordered = newSections.map((sec, idx) => ({
        ...sec,
        order: idx,
      }));
      return withDirty(state, { ...state.resume, sections: reordered });
    }),

  restoreSection: (section, index) =>
    set((state) => {
      if (!state.resume || !section) return state;
      const sorted = [...state.resume.sections].sort((a, b) => a.order - b.order);
      const insertAt = Math.max(0, Math.min(index ?? sorted.length, sorted.length));
      sorted.splice(insertAt, 0, section);
      const normalized = sorted.map((sec, idx) => ({ ...sec, order: idx }));
      return withDirty(state, { ...state.resume, sections: normalized });
    }),

  toggleSectionVisibility: (id) =>
    set((state) => {
      if (!state.resume) return state;
      const sections = state.resume.sections.map((s) =>
        s.id === id ? { ...s, visible: !s.visible } : s
      );
      return withDirty(state, { ...state.resume, sections });
    }),

  renameSection: (id, title) =>
    set((state) => {
      if (!state.resume) return state;
      const sections = state.resume.sections.map((s) =>
        s.id === id ? { ...s, title } : s
      );
      return withDirty(state, { ...state.resume, sections });
    }),

  addSection: (type) =>
    set((state) => {
      if (!state.resume) return state;
      const defaults = {
        header: { title: 'Header', config: {} },
        summary: { title: 'Summary', config: {} },
        skills: { title: 'Technical Skills', config: { skillGroupIds: [] } },
        projects: { title: 'Projects', config: { projectIds: [] } },
        experience: { title: 'Experience', config: { experienceIds: [] } },
        education: { title: 'Education', config: { educationIds: [] } },
        custom: { title: 'Custom Section', config: { content: '' } },
      };
      const def = defaults[type] || defaults.custom;
      const id = crypto.randomUUID();
      const newSec = {
        id,
        type,
        title: def.title,
        visible: true,
        order: state.resume.sections.length,
        config: def.config,
      };
      return {
        ...withDirty(state, {
          ...state.resume,
          sections: [...state.resume.sections, newSec],
        }),
        selectedSectionId: id,
      };
    }),

  addCollectionSection: (collection) =>
    set((state) => {
      if (!state.resume) return state;
      const id = crypto.randomUUID();
      const newSec = {
        id,
        type: 'collection',
        collectionId: collection._id,
        title: collection.name,
        visible: true,
        order: state.resume.sections.length,
        config: { itemIds: [] },
      };
      return {
        ...withDirty(state, {
          ...state.resume,
          sections: [...state.resume.sections, newSec],
        }),
        selectedSectionId: id,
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
        ...withDirty(state, {
          ...state.resume,
          sections: [...state.resume.sections, newSec],
        }),
        selectedSectionId: id,
      };
    }),

  addCollectionSection: (collection) =>
    set((state) => {
      if (!state.resume) return state;
      const id = crypto.randomUUID();
      const newSec = {
        id,
        type: 'collection',
        collectionId: collection._id,
        title: collection.name,
        visible: true,
        order: state.resume.sections.length,
        config: { itemIds: [] },
      };
      return {
        ...withDirty(state, {
          ...state.resume,
          sections: [...state.resume.sections, newSec],
        }),
        selectedSectionId: id,
      };
    }),

  deleteSection: (id) =>
    set((state) => {
      if (!state.resume) return state;
      const sections = state.resume.sections
        .filter((s) => s.id !== id)
        .map((s, idx) => ({ ...s, order: idx }));
      return {
        ...withDirty(state, { ...state.resume, sections }),
        selectedSectionId:
          state.selectedSectionId === id
            ? sections[0]?.id || null
            : state.selectedSectionId,
      };
    }),

  updateSectionConfig: (id, configPatch) =>
    set((state) => {
      if (!state.resume) return state;
      const sections = state.resume.sections.map((s) =>
        s.id === id ? { ...s, config: { ...s.config, ...configPatch } } : s
      );
      return withDirty(state, { ...state.resume, sections });
    }),

  updateTheme: (themePatch) =>
    set((state) => {
      if (!state.resume) return state;
      return withDirty(state, {
        ...state.resume,
        theme: { ...state.resume.theme, ...themePatch },
      });
    }),
}));
