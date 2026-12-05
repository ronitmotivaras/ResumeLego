import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Plus, X, ExternalLink, Pencil, RotateCcw, BookmarkPlus, Briefcase, FolderGit2, GraduationCap, AlignLeft } from 'lucide-react';
import { AddedItemCard, LibraryItemCard } from './SectionCardParts';
import SkillGroupDialogForm from './SkillGroupDialogForm';
import SummaryDialogForm from './SummaryDialogForm';
import { profileApi } from '../../api/libraryApi';
import ItemFormDrawer from '../../components/ItemFormDrawer';
import {
  isLocalItemId,
  generateLocalId,
  createLibraryItemForSection,
} from './itemMergeUtils';
import { useEditorStore } from '../../store/useEditorStore';
import { useEditorUIStore } from '../../store/useEditorUIStore';
import Button from '../../components/Button';
import Switch from '../../components/Switch';
import SortableChips from '../../components/SortableChips';
import { normalizeLink } from '../../utils/linkUtils';
import SortableList from '../../components/SortableList';
import DragHandle from '../../components/DragHandle';
import {
  resolveSectionType,
  resolveSectionTitle,
} from '../../utils/sectionResolver';

function AddableSectionPanel({
  title,
  itemNoun = 'item',
  items,
  selectedIds,
  localItems = [],
  overrides = {},
  onChangeIds,
  getLabel,
  hiddenDetailsIds = [],
  onToggleDetails,
  showDetailsToggle = false,
  emptyText,
  onOpenCreate,
  onOpenOverride,
  onOpenEditLocal,
  onResetOverride,
  onSaveLocalToLibrary,
}) {
  const itemMap = new Map(items.map((item) => [item._id, item]));
  const localMap = new Map(localItems.map((item) => [item.id, item]));
  const available = items.filter((item) => !selectedIds.includes(item._id));

  const resolveAddedItem = (id) => {
    const base = localMap.get(id) || itemMap.get(id);
    if (!base) return null;
    const ov = overrides[id];
    const merged = ov ? { ...base, ...ov } : base;
    return { ...merged, _resolvedId: id };
  };

  const addItem = (id) => onChangeIds([...selectedIds, id]);
  const removeItem = (id) => onChangeIds(selectedIds.filter((x) => x !== id));

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
        <p className="text-xs text-slate-500 mt-0.5">
          Add items from your library and reorder them.
        </p>
      </div>

      {selectedIds.length > 0 && (
        <div className="space-y-2">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Added ({selectedIds.length})
          </div>
          <SortableList
            items={selectedIds.map(resolveAddedItem).filter(Boolean)}
            getId={(item) => item._resolvedId}
            onReorder={(reordered) => onChangeIds(reordered.map((item) => item._resolvedId))}
            itemLabel={itemNoun}
            className="space-y-2"
            renderItem={(item, { dragHandleProps }) => {
              const id = item._resolvedId;
              const isLocal = isLocalItemId(id);
              const hasOverride = !isLocal && Boolean(overrides[id]);
              const isHidden = hiddenDetailsIds.includes(id);
              return (
                <div className="rounded-lg border border-slate-200 bg-white p-2.5 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <DragHandle {...dragHandleProps} aria-label={`Reorder ${getLabel(item)}`} />
                      <span className="text-sm font-medium text-slate-800 truncate">
                        {getLabel(item)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(id)}
                      className="p-1 text-slate-400 hover:text-red-600 cursor-pointer shrink-0"
                      aria-label={`Remove ${getLabel(item)}`}
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {(isLocal || hasOverride) && (
                    <div className="flex flex-wrap items-center gap-1.5 pl-6">
                      {hasOverride && (
                        <span className="inline-flex items-center rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-medium text-indigo-700 border border-indigo-200">
                          Edited for this resume
                        </span>
                      )}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-3 pl-6 pt-0.5">
                    {isLocal ? (
                      <>
                        <button
                          type="button"
                          onClick={() => onOpenEditLocal?.(item)}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 hover:text-indigo-600 cursor-pointer"
                        >
                          <Pencil className="h-3 w-3" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => onSaveLocalToLibrary?.(item)}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-600 hover:text-indigo-700 cursor-pointer"
                        >
                          <BookmarkPlus className="h-3 w-3" />
                          Save to Library
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => onOpenOverride?.(item)}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 hover:text-indigo-600 cursor-pointer"
                        >
                          <Pencil className="h-3 w-3" />
                          Edit for this resume
                        </button>
                        {hasOverride && (
                          <button
                            type="button"
                            onClick={() => onResetOverride?.(id)}
                            className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-rose-600 cursor-pointer"
                          >
                            <RotateCcw className="h-3 w-3" />
                            Reset to Library version
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              );
            }}
          />
        </div>
      )}

      {onOpenCreate && (
        <button
          type="button"
          onClick={onOpenCreate}
          className="w-full flex items-center justify-center gap-1.5 rounded-lg border border-dashed border-slate-300 bg-slate-50/70 px-3 py-2 text-xs font-medium text-slate-700 hover:border-indigo-400 hover:bg-indigo-50/50 hover:text-indigo-700 cursor-pointer transition-colors"
        >
          <Plus className="h-3.5 w-3.5" />
          New {itemNoun} for this resume
        </button>
      )}

      <div className="space-y-2">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Library
        </div>
        {items.length === 0 ? (
          <p className="text-xs text-slate-500">{emptyText}</p>
        ) : available.length === 0 ? (
          <p className="text-xs text-slate-400">All items added.</p>
        ) : (
          <div className="space-y-1.5">
            {available.map((item) => (
              <div
                key={item._id}
                className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2"
              >
                <span className="text-xs font-medium text-slate-700 truncate">
                  {getLabel(item)}
                </span>
                <Button size="sm" variant="secondary" onClick={() => addItem(item._id)}>
                  <Plus className="h-3 w-3" />
                  Add
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function SectionConfigPanel({ libraries, onOpenPersonalDetails }) {
  const {
    resume,
    selectedSectionId,
    updateSectionConfig,
    renameSection,
  } = useEditorStore();
  const queryClient = useQueryClient();
  const { openSectionId, closeSection } = useEditorUIStore();
  const [headerEdit, setHeaderEdit] = useState(null);
  const [newLink, setNewLink] = useState(null);
  const [newSkillGroupOpen, setNewSkillGroupOpen] = useState(false);
  const [addingSkillToGroup, setAddingSkillToGroup] = useState(null);
  const [summaryDialog, setSummaryDialog] = useState(null);
  const [isSavingSummary, setIsSavingSummary] = useState(false);
  const [itemDrawer, setItemDrawer] = useState(null);
  const [isSavingDrawer, setIsSavingDrawer] = useState(false);

  if (!resume) return null;
  const activeId = openSectionId || selectedSectionId;
  const section = resume.sections.find((s) => s.id === activeId);
  if (!section) {
    return (
      <div className="text-sm text-slate-500">
        Select a section on the left to configure it.
      </div>
    );
  }

  const cfg = section.config || {};
  const effectiveType = resolveSectionType(section, libraries?.collections || []);
  const displayTitle = resolveSectionTitle(section, libraries?.collections || []);

  const renderSectionContent = () => {

  if (effectiveType === 'header') {
    const profile = libraries?.profile || {};
    const visibleFields = cfg.visibleFields || {};

    const defaultContactOrder = ['email', 'phone', 'location'];
    const contactOrder = Array.isArray(cfg.contactOrder) && cfg.contactOrder.length === 3
      ? cfg.contactOrder
      : defaultContactOrder;

    const defaultLinksOrder = ['linkedin', 'github', 'portfolio'];
    const linksOrder = Array.isArray(cfg.linksOrder) && cfg.linksOrder.length === 3
      ? cfg.linksOrder
      : defaultLinksOrder;

    const rv = cfg.resumeValues || {};
    const getVal = (k, libVal) => (rv[k] !== undefined ? rv[k] : libVal || '');

    const contactMap = {
      email: { key: 'email', label: 'Email', libValue: profile.email?.trim() || '', value: getVal('email', profile.email).trim(), defaultOn: true },
      phone: { key: 'phone', label: 'Phone', libValue: profile.phone?.trim() || '', value: getVal('phone', profile.phone).trim(), defaultOn: true },
      location: { key: 'location', label: 'Location', libValue: profile.location?.trim() || '', value: getVal('location', profile.location).trim(), defaultOn: true },
    };

    const linksMap = {
      linkedin: {
        key: 'linkedin',
        label: 'LinkedIn',
        isLink: true,
        libValue: profile.linkedin?.trim() || '',
        raw: getVal('linkedin', profile.linkedin).trim(),
        value: normalizeLink('linkedin', getVal('linkedin', profile.linkedin)).display,
        defaultOn: true,
      },
      github: {
        key: 'github',
        label: 'GitHub',
        isLink: true,
        libValue: profile.github?.trim() || '',
        raw: getVal('github', profile.github).trim(),
        value: normalizeLink('github', getVal('github', profile.github)).display,
        defaultOn: true,
      },
      portfolio: {
        key: 'portfolio',
        label: 'Portfolio',
        isLink: true,
        libValue: profile.portfolio?.trim() || '',
        raw: getVal('portfolio', profile.portfolio).trim(),
        value: normalizeLink('portfolio', getVal('portfolio', profile.portfolio)).display,
        defaultOn: false,
      },
    };

    const contactItems = contactOrder.map((k) => contactMap[k]).filter(Boolean);
    const linkItems = linksOrder.map((k) => linksMap[k]).filter(Boolean);

    const allCustomFields = [
      ...(profile.customFields || []),
      ...(Array.isArray(cfg.resumeCustomLinks) ? cfg.resumeCustomLinks : []),
    ];
    const rawCustom = allCustomFields.map((cf, idx) => {
      const key = `custom_${cf._id || idx}`;
      const norm = normalizeLink('custom', cf.value);
      return {
        key,
        label: cf.label?.trim() || 'Link',
        value: norm.display || cf.value?.trim() || '',
        hasValue: Boolean(cf.value?.trim() && norm.valid),
        defaultOn: false,
      };
    });

    const savedOtherOrder = Array.isArray(cfg.otherLinksOrder) ? cfg.otherLinksOrder : [];
    const customByKey = new Map(rawCustom.map((c) => [c.key, c]));
    const orderedCustom = [
      ...savedOtherOrder.map((k) => customByKey.get(k)).filter(Boolean),
      ...rawCustom.filter((c) => !savedOtherOrder.includes(c.key)),
    ];

    const isFieldOn = (f) => {
      const hasVal = f.hasValue !== undefined ? f.hasValue : Boolean(f.value);
      if (!hasVal) return false;
      if (visibleFields[f.key] !== undefined) return visibleFields[f.key];
      return f.defaultOn;
    };

    const saveHeaderField = async () => {
      if (!headerEdit) return;
      const { key, value, scope, isLink } = headerEdit;
      const trimmed = key === 'headline' ? value.trim().slice(0, 100) : value.trim();
      if (!trimmed) {
        updateSectionConfig(section.id, {
          resumeValues: { ...rv, [key]: '' },
        });
        setHeaderEdit(null);
        return;
      }
      if (isLink) {
        const check = normalizeLink(key, trimmed);
        if (!check.valid) return;
      }
      if (scope === 'library') {
        try {
          await profileApi.update({ [key]: trimmed });
          await queryClient.invalidateQueries({ queryKey: ['resume'] });
          const nextRv = { ...rv };
          delete nextRv[key];
          updateSectionConfig(section.id, {
            resumeValues: nextRv,
            ...(key === 'headline' ? {} : { visibleFields: { ...visibleFields, [key]: true } }),
          });
          toast.success(`${headerEdit.label} saved to Library`);
        } catch {
          toast.error('Failed to save to Library');
          return;
        }
      } else {
        updateSectionConfig(section.id, {
          resumeValues: { ...rv, [key]: trimmed },
          ...(key === 'headline' ? {} : { visibleFields: { ...visibleFields, [key]: true } }),
        });
      }
      setHeaderEdit(null);
    };

    const promoteToLibrary = async (f) => {
      const val = rv[f.key];
      if (!val) return;
      try {
        await profileApi.update({ [f.key]: val });
        await queryClient.invalidateQueries({ queryKey: ['resume'] });
        const nextRv = { ...rv };
        delete nextRv[f.key];
        updateSectionConfig(section.id, { resumeValues: nextRv });
        toast.success(`${f.label} saved to Library`);
      } catch {
        toast.error('Failed to save to Library');
      }
    };

    const renderInlineEdit = () => (
      <div className="mt-1.5 space-y-1.5">
        <input
          type="text"
          autoFocus
          maxLength={headerEdit.key === 'headline' ? 100 : undefined}
          value={headerEdit.value}
          onChange={(e) => setHeaderEdit({ ...headerEdit, value: e.target.value })}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              saveHeaderField();
            } else if (e.key === 'Escape') {
              e.preventDefault();
              setHeaderEdit(null);
            }
          }}
          placeholder={
            headerEdit.isLink ? 'Username or full link' : `Enter ${headerEdit.label.toLowerCase()}`
          }
          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
        />
        {headerEdit.isLink &&
          headerEdit.value.trim() &&
          normalizeLink(headerEdit.key, headerEdit.value).error && (
            <p className="text-[11px] text-red-600">
              {normalizeLink(headerEdit.key, headerEdit.value).error}
            </p>
          )}
        <div className="flex justify-end gap-1.5">
          <Button size="sm" variant="secondary" onClick={() => setHeaderEdit(null)}>
            Cancel
          </Button>
          <Button size="sm" onClick={saveHeaderField}>
            Save
          </Button>
        </div>
      </div>
    );

    const renderSortableRow = (f, { dragHandleProps }) => {
      const hasValue = f.hasValue !== undefined ? f.hasValue : Boolean(f.value);
      const checked = isFieldOn(f);
      const isResumeOnly = rv[f.key] !== undefined;
      const isEditing = headerEdit?.key === f.key;
      return (
        <div
          className={`flex items-center gap-2 min-h-[36px] py-1.5 ${
            hasValue || isEditing ? '' : 'opacity-65'
          }`}
        >
          <DragHandle {...dragHandleProps} aria-label={`Reorder ${f.label}`} />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-medium text-slate-800 leading-tight">{f.label}</span>
            </div>
            {isEditing ? (
              renderInlineEdit()
            ) : hasValue ? (
              <div className="text-[11px] text-slate-500 truncate leading-tight mt-0.5">
                {f.value}
              </div>
            ) : (
              <div className="flex items-center gap-1.5 text-[11px] text-slate-400 leading-tight mt-0.5">
                <span>Not added yet</span>
                <button
                  type="button"
                  onClick={() =>
                    setHeaderEdit({
                      key: f.key,
                      label: f.label,
                      value: '',
                      scope: f.key === 'headline' ? 'resume' : 'library',
                      isLink: Boolean(f.isLink),
                    })
                  }
                  className="text-blue-600 hover:text-blue-700 underline underline-offset-2 cursor-pointer"
                >
                  Add
                </button>
              </div>
            )}
          </div>
          {!f.key.startsWith('custom_') && (
            <button
              type="button"
              onClick={() =>
                setHeaderEdit({
                  key: f.key,
                  label: f.label,
                  value: f.raw ?? f.value ?? '',
                  scope: 'resume',
                  isLink: Boolean(f.isLink),
                })
              }
              aria-label={`Edit ${f.label} for this resume`}
              className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <Pencil className="h-3 w-3" />
            </button>
          )}
          <Switch
            size="sm"
            checked={checked}
            disabled={!hasValue}
            ariaLabel={`Show ${f.label}`}
            onChange={(next) =>
              updateSectionConfig(section.id, {
                visibleFields: { ...visibleFields, [f.key]: next },
              })
            }
          />
        </div>
      );
    };

    const contactShown = contactItems.filter(isFieldOn).length;
    const linksShown = linkItems.filter(isFieldOn).length;
    const otherShown = orderedCustom.filter(isFieldOn).length;
    const headlineVal = (rv.headline || '').trim();
    const hasHeadline = Boolean(headlineVal);
    const isHeadlineResumeOnly = rv.headline !== undefined && rv.headline.trim() !== '';

    return (
      <div className="space-y-4">
        {/* Name & Headline switches */}
        <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-2">
          <div className="flex items-center justify-between gap-2 min-h-[36px]">
            <div className="flex-1 min-w-0">
              <div className="text-xs font-medium text-slate-800">Name</div>
              {headerEdit?.key === 'fullName' ? (
                renderInlineEdit()
              ) : getVal('fullName', profile.fullName).trim() ? (
                <div className="text-[11px] text-slate-500 truncate">
                  {getVal('fullName', profile.fullName).trim()}
                </div>
              ) : (
                <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                  <span>Not added yet</span>
                  <button
                    type="button"
                    onClick={() =>
                      setHeaderEdit({
                        key: 'fullName',
                        label: 'Name',
                        value: '',
                        scope: 'resume',
                        isLink: false,
                      })
                    }
                    className="text-blue-600 hover:text-blue-700 underline underline-offset-2 cursor-pointer"
                  >
                    Add
                  </button>
                </div>
              )}
            </div>
            {headerEdit?.key !== 'fullName' && (
              <button
                type="button"
                onClick={() =>
                  setHeaderEdit({
                    key: 'fullName',
                    label: 'Name',
                    value: getVal('fullName', profile.fullName).trim(),
                    scope: 'resume',
                    isLink: false,
                  })
                }
                aria-label="Edit Name for this resume"
                className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <Pencil className="h-3 w-3" />
              </button>
            )}
          </div>
          <div
            className={`flex items-center justify-between gap-2 min-h-[36px] ${
              hasHeadline || headerEdit?.key === 'headline' ? '' : 'opacity-65'
            }`}
          >
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-medium text-slate-800">Show headline</span>
              </div>
              {headerEdit?.key === 'headline' ? (
                renderInlineEdit()
              ) : hasHeadline ? (
                <div className="space-y-0.5">
                  <div className="text-[11px] text-slate-500 truncate">
                    {headlineVal}
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                  <span>Not added yet</span>
                  <button
                    type="button"
                    onClick={() =>
                      setHeaderEdit({
                        key: 'headline',
                        label: 'Headline',
                        value: headlineVal,
                        scope: 'resume',
                        isLink: false,
                      })
                    }
                    className="text-blue-600 hover:text-blue-700 underline underline-offset-2 cursor-pointer"
                  >
                    Add
                  </button>
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() =>
                setHeaderEdit({
                  key: 'headline',
                  label: 'Headline',
                  value: headlineVal,
                  scope: 'resume',
                  isLink: false,
                })
              }
              aria-label="Edit Headline for this resume"
              className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <Pencil className="h-3 w-3" />
            </button>
            <Switch
              size="sm"
              checked={hasHeadline && cfg.showHeadline === true}
              disabled={!hasHeadline}
              ariaLabel="Show headline"
              onChange={(showHeadline) => updateSectionConfig(section.id, { showHeadline })}
            />
          </div>
        </div>

        {/* Contact */}
        <div className="rounded-xl border border-slate-200 bg-white p-3">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-medium text-slate-500">
              Contact
            </span>
          </div>
          <div className="divide-y divide-slate-100">
            <SortableList
              items={contactItems}
              getId={(f) => f.key}
              onReorder={(next) =>
                updateSectionConfig(section.id, { contactOrder: next.map((f) => f.key) })
              }
              renderItem={renderSortableRow}
            />
          </div>
        </div>

        {/* Links */}
        <div className="rounded-xl border border-slate-200 bg-white p-3">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-medium text-slate-500">
              Links
            </span>
          </div>
          <div className="divide-y divide-slate-100">
            <SortableList
              items={linkItems}
              getId={(f) => f.key}
              onReorder={(next) =>
                updateSectionConfig(section.id, { linksOrder: next.map((f) => f.key) })
              }
              renderItem={renderSortableRow}
            />
          </div>
        </div>

        {/* Other links */}
        {orderedCustom.length > 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-3">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-medium text-slate-500">
                Other links
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setNewLink({ label: '', value: '' })}
                  className="text-[11px] font-medium text-blue-600 hover:text-blue-700 cursor-pointer"
                >
                  + Add link
                </button>
              </div>
            </div>
            {newLink && (
              <div className="mb-2 space-y-1.5 rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
                <input
                  type="text"
                  autoFocus
                  value={newLink.label}
                  onChange={(e) => setNewLink({ ...newLink, label: e.target.value })}
                  placeholder="Enter link name"
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                />
                <input
                  type="text"
                  value={newLink.value}
                  onChange={(e) => setNewLink({ ...newLink, value: e.target.value })}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      const label = newLink.label.trim();
                      const value = newLink.value.trim();
                      if (!label || !value) return;
                      const id = `rc_${Date.now()}`;
                      const existing = Array.isArray(cfg.resumeCustomLinks) ? cfg.resumeCustomLinks : [];
                      updateSectionConfig(section.id, {
                        resumeCustomLinks: [...existing, { _id: id, label, value }],
                        visibleFields: { ...visibleFields, [`custom_${id}`]: true },
                      });
                      setNewLink(null);
                    } else if (e.key === 'Escape') {
                      e.preventDefault();
                      setNewLink(null);
                    }
                  }}
                  placeholder="URL or username"
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                />
                <div className="flex justify-end gap-1.5">
                  <Button size="sm" variant="secondary" onClick={() => setNewLink(null)}>
                    Cancel
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => {
                      const label = newLink.label.trim();
                      const value = newLink.value.trim();
                      if (!label || !value) return;
                      const id = `rc_${Date.now()}`;
                      const existing = Array.isArray(cfg.resumeCustomLinks) ? cfg.resumeCustomLinks : [];
                      updateSectionConfig(section.id, {
                        resumeCustomLinks: [...existing, { _id: id, label, value }],
                        visibleFields: { ...visibleFields, [`custom_${id}`]: true },
                      });
                      setNewLink(null);
                    }}
                  >
                    Add
                  </Button>
                </div>
              </div>
            )}
            <div className="divide-y divide-slate-100">
              <SortableList
                items={orderedCustom}
                getId={(f) => f.key}
                onReorder={(next) =>
                  updateSectionConfig(section.id, { otherLinksOrder: next.map((f) => f.key) })
                }
                renderItem={renderSortableRow}
              />
            </div>
          </div>
        ) : (
          <div className="space-y-2 px-1">
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-slate-400">Other links</span>
              <button
                type="button"
                onClick={() => setNewLink({ label: '', value: '' })}
                className="text-xs font-medium text-blue-600 hover:text-blue-700 cursor-pointer"
              >
                + Add link
              </button>
            </div>
            {newLink && (
              <div className="space-y-1.5 rounded-lg border border-slate-200 bg-white p-2.5">
                <input
                  type="text"
                  autoFocus
                  value={newLink.label}
                  onChange={(e) => setNewLink({ ...newLink, label: e.target.value })}
                  placeholder="Enter link name"
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                />
                <input
                  type="text"
                  value={newLink.value}
                  onChange={(e) => setNewLink({ ...newLink, value: e.target.value })}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      const label = newLink.label.trim();
                      const value = newLink.value.trim();
                      if (!label || !value) return;
                      const id = `rc_${Date.now()}`;
                      const existing = Array.isArray(cfg.resumeCustomLinks) ? cfg.resumeCustomLinks : [];
                      updateSectionConfig(section.id, {
                        resumeCustomLinks: [...existing, { _id: id, label, value }],
                        visibleFields: { ...visibleFields, [`custom_${id}`]: true },
                      });
                      setNewLink(null);
                    } else if (e.key === 'Escape') {
                      e.preventDefault();
                      setNewLink(null);
                    }
                  }}
                  placeholder="URL or username"
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                />
                <div className="flex justify-end gap-1.5">
                  <Button size="sm" variant="secondary" onClick={() => setNewLink(null)}>
                    Cancel
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => {
                      const label = newLink.label.trim();
                      const value = newLink.value.trim();
                      if (!label || !value) return;
                      const id = `rc_${Date.now()}`;
                      const existing = Array.isArray(cfg.resumeCustomLinks) ? cfg.resumeCustomLinks : [];
                      updateSectionConfig(section.id, {
                        resumeCustomLinks: [...existing, { _id: id, label, value }],
                        visibleFields: { ...visibleFields, [`custom_${id}`]: true },
                      });
                      setNewLink(null);
                    }}
                  >
                    Add
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  if (effectiveType === 'summary') {
    const summaries = libraries?.summaries || [];
    const localItems = cfg.localItems || [];
    const selectedLocal = localItems[0] || null;
    const selectedLib = !selectedLocal ? summaries.find((s) => s._id === cfg.summaryId) : null;
    const activeSummary = selectedLocal || selectedLib;
    const notAddedSummaries = summaries.filter(
      (s) => !(!selectedLocal && cfg.summaryId === s._id)
    );

    const activeText = activeSummary
      ? cfg.overrides?.[activeSummary._id]?.text ||
        cfg.summaryOverride?.trim() ||
        activeSummary.text ||
        activeSummary.content ||
        ''
      : '';
    const activeTitle = activeSummary
      ? activeSummary.label?.trim() || activeText.split(/\s+/).slice(0, 6).join(' ') || 'Summary'
      : '';

    const selectSummary = (summaryId) => {
      const prevId = cfg.summaryId || null;
      const prevLocal = cfg.localItems || [];
      updateSectionConfig(section.id, { summaryId, localItems: [], summaryOverride: '' });
      if ((prevId && prevId !== summaryId) || prevLocal.length > 0) {
        toast((t) => (
          <div className="flex items-center gap-3 text-sm">
            <span>Summary replaced</span>
            <button
              type="button"
              onClick={() => {
                updateSectionConfig(section.id, { summaryId: prevId, localItems: prevLocal });
                toast.dismiss(t.id);
              }}
              className="font-semibold text-blue-600 hover:underline cursor-pointer"
            >
              Undo
            </button>
          </div>
        ), { position: 'bottom-center' });
      }
    };

    const removeSummary = () => {
      const prevId = cfg.summaryId || null;
      const prevLocal = cfg.localItems || [];
      const prevOverride = cfg.summaryOverride || '';
      updateSectionConfig(section.id, {
        summaryId: null,
        localItems: [],
        summaryOverride: '',
      });
      toast((t) => (
        <div className="flex items-center gap-3 text-sm">
          <span>Removed from this resume</span>
          <button
            type="button"
            onClick={() => {
              updateSectionConfig(section.id, {
                summaryId: prevId,
                localItems: prevLocal,
                summaryOverride: prevOverride,
              });
              toast.dismiss(t.id);
            }}
            className="font-semibold text-blue-600 hover:underline cursor-pointer"
          >
            Undo
          </button>
        </div>
      ), { position: 'bottom-center' });
    };

    const handleSummarySubmit = async ({ label, text, saveToLibrary }) => {
      if (summaryDialog?.mode === 'edit' && activeSummary) {
        if (selectedLocal) {
          updateSectionConfig(section.id, {
            localItems: [{ ...selectedLocal, label: label || 'Summary', content: text }],
          });
          setSummaryDialog(null);
        } else {
          setIsSavingSummary(true);
          try {
            await profileApi.updateSummary(activeSummary._id, { label, text });
            await queryClient.invalidateQueries({ queryKey: ['libraries'] });
            setSummaryDialog(null);
          } catch {
            toast.error('Failed to update summary');
          } finally {
            setIsSavingSummary(false);
          }
        }
        return;
      }

      if (saveToLibrary) {
        setIsSavingSummary(true);
        try {
          const created = await createLibraryItemForSection(
            'summary',
            { label: label || 'Summary', text },
            queryClient
          );
          if (created?._id) {
            updateSectionConfig(section.id, {
              summaryId: created._id,
              localItems: [],
              summaryOverride: '',
            });
          }
          setSummaryDialog(null);
        } catch {
          toast.error('Failed to save summary');
        } finally {
          setIsSavingSummary(false);
        }
      } else {
        updateSectionConfig(section.id, {
          summaryId: null,
          localItems: [
            {
              _id: generateLocalId('sum'),
              label: label || 'Summary',
              content: text,
            },
          ],
          summaryOverride: '',
        });
        setSummaryDialog(null);
      }
    };

    return (
      <div className="space-y-4">
        <div className="space-y-2">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
            IN THIS RESUME · {activeSummary ? 1 : 0}
          </div>

          {activeSummary && (
            <AddedItemCard
              icon={AlignLeft}
              title={activeTitle}
              subtitle={activeText}
              onEdit={() =>
                setSummaryDialog({
                  mode: 'edit',
                  initialValues: {
                    label: activeSummary.label || '',
                    text: activeText,
                  },
                  isLibraryItem: !selectedLocal,
                })
              }
              onRemove={removeSummary}
            />
          )}

          <button
            type="button"
            onClick={() => setSummaryDialog({ mode: 'create', initialValues: {}, isLibraryItem: false })}
            className="w-full flex items-center justify-center gap-1.5 rounded-lg border border-dashed border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:border-slate-400 hover:bg-slate-50 cursor-pointer transition-colors"
          >
            <Plus className="h-3.5 w-3.5" />
            New summary
          </button>
        </div>

        <div className="space-y-2">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
            YOUR LIBRARY · {notAddedSummaries.length} NOT ADDED
          </div>
          {summaries.length === 0 ? (
            <p className="text-xs text-slate-400">Your library has no summaries yet.</p>
          ) : notAddedSummaries.length === 0 ? (
            <p className="text-xs text-slate-400">All library items are added.</p>
          ) : (
            <div className="space-y-2">
              {notAddedSummaries.map((s) => (
                <LibraryItemCard
                  key={s._id}
                  icon={AlignLeft}
                  title={s.label?.trim() || (s.text || '').split(/\s+/).slice(0, 6).join(' ') || 'Summary'}
                  subtitle={s.text}
                  actionLabel="Use this summary"
                  onAdd={() => selectSummary(s._id)}
                />
              ))}
            </div>
          )}
        </div>

        {summaryDialog && (
          <SummaryDialogForm
            open={Boolean(summaryDialog)}
            mode={summaryDialog.mode}
            initialValues={summaryDialog.initialValues}
            showSaveToLibrary={summaryDialog.mode === 'create'}
            defaultSaveToLibrary={true}
            isLibraryItem={summaryDialog.isLibraryItem}
            isSubmitting={isSavingSummary}
            onSubmit={handleSummarySubmit}
            onClose={() => setSummaryDialog(null)}
          />
        )}
      </div>
    );
  }

  if (effectiveType === 'skills') {
    const groups = [...(libraries?.skillGroups || []), ...(cfg.localItems || [])];
    const selectedIds = cfg.skillGroupIds || [];
    const hiddenSkillIds = cfg.hiddenSkillIds || [];
    const displayMode = cfg.skillDisplayMode || 'grouped';
    const groupMap = new Map(groups.map((g) => [g._id, g]));
    const available = groups.filter((g) => !selectedIds.includes(g._id));

    const toggleHiddenSkill = (skillId) => {
      const next = hiddenSkillIds.includes(skillId)
        ? hiddenSkillIds.filter((id) => id !== skillId)
        : [...hiddenSkillIds, skillId];
      updateSectionConfig(section.id, { hiddenSkillIds: next });
    };

    return (
      <div className="space-y-4">
        {groups.length === 0 ? (
          <div className="rounded-lg border border-slate-200 bg-white p-4 text-center space-y-2">
            <p className="text-xs text-slate-500">
              You have no skill groups yet.
            </p>
            <Link to="/library/skill-groups">
              <Button size="sm">Create skill group</Button>
            </Link>
          </div>
        ) : (
          <>
            {selectedIds.length > 0 && displayMode === 'single' && (() => {
              const allAddedSkills = [];
              const seenIds = new Set();
              for (const gid of selectedIds) {
                const g = groupMap.get(gid);
                if (!g) continue;
                for (const sk of g.skillIds || []) {
                  if (!seenIds.has(sk._id)) {
                    seenIds.add(sk._id);
                    allAddedSkills.push({ id: sk._id, label: sk.name });
                  }
                }
              }
              const savedSingle = cfg.singleListOrder || [];
              const skillById = new Map(allAddedSkills.map((s) => [s.id, s]));
              const orderedSingle = [
                ...savedSingle.map((id) => skillById.get(id)).filter(Boolean),
                ...allAddedSkills.filter((s) => !savedSingle.includes(s.id)),
              ];
              const visibleSingle = orderedSingle.filter((s) => !hiddenSkillIds.includes(s.id));
              const hiddenSingleCount = orderedSingle.length - visibleSingle.length;

              return (
                <div className="space-y-2 rounded-lg border border-slate-200 bg-white p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-medium text-slate-500">
                      All skills
                    </span>
                    {hiddenSingleCount > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          updateSectionConfig(section.id, {
                            hiddenSkillIds: hiddenSkillIds.filter(
                              (id) => !orderedSingle.some((s) => s.id === id)
                            ),
                          })
                        }
                        className="text-[11px] text-blue-600 hover:underline cursor-pointer"
                      >
                        {hiddenSingleCount} hidden · Show
                      </button>
                    )}
                  </div>
                  <SortableChips
                    items={visibleSingle}
                    onReorder={(nextIds) =>
                      updateSectionConfig(section.id, { singleListOrder: nextIds })
                    }
                    onHide={toggleHiddenSkill}
                  />
                </div>
              );
            })()}

            {selectedIds.length > 0 && (
              <div className="space-y-2">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Added Groups
                </div>
                <SortableList
                  items={selectedIds.map((id) => groupMap.get(id)).filter(Boolean)}
                  getId={(g) => g._id}
                  onReorder={(next) =>
                    updateSectionConfig(section.id, { skillGroupIds: next.map((g) => g._id) })
                  }
                  renderItem={(g, { dragHandleProps }) => {
                    const id = g._id;
                    const extraSkills = cfg.extraSkillsByGroup?.[id] || [];
                    const rawSkills = [...(g.skillIds || []), ...extraSkills].map((s) => ({
                      id: s._id,
                      label: s.name,
                    }));
                    const savedOrder = cfg.skillOrder?.[id] || [];
                    const skMap = new Map(rawSkills.map((s) => [s.id, s]));
                    const orderedSkills = [
                      ...savedOrder.map((sid) => skMap.get(sid)).filter(Boolean),
                      ...rawSkills.filter((s) => !savedOrder.includes(s.id)),
                    ];
                    const visibleSkills = orderedSkills.filter(
                      (s) => !hiddenSkillIds.includes(s.id)
                    );
                    const hiddenCount = orderedSkills.length - visibleSkills.length;
                    const hasCustomOrder = savedOrder.length > 0 || hiddenCount > 0;

                    return (
                      <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <DragHandle {...dragHandleProps} aria-label={`Reorder ${g.name}`} />
                            <span className="text-sm font-semibold text-slate-900 truncate">
                              {g.name}
                            </span>
                          </div>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setAddingSkillToGroup({ groupId: id, value: '' })}
                              aria-label={`Add skill to ${g.name}`}
                              className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const nextPatch = {
                                  skillGroupIds: selectedIds.filter((x) => x !== id),
                                };
                                if (id.startsWith('local_sg_')) {
                                  nextPatch.localItems = (cfg.localItems || []).filter(
                                    (item) => item._id !== id
                                  );
                                }
                                updateSectionConfig(section.id, nextPatch);
                              }}
                              aria-label={`Remove ${g.name}`}
                              className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        {displayMode === 'grouped' && (
                          <>
                            <SortableChips
                              items={visibleSkills}
                              onReorder={(nextIds) =>
                                updateSectionConfig(section.id, {
                                  skillOrder: { ...(cfg.skillOrder || {}), [id]: nextIds },
                                })
                              }
                              onHide={toggleHiddenSkill}
                            />
                            {(hiddenCount > 0 || hasCustomOrder) && (
                              <div className="flex items-center justify-between pt-1 text-[11px]">
                                {hiddenCount > 0 ? (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateSectionConfig(section.id, {
                                        hiddenSkillIds: hiddenSkillIds.filter(
                                          (hid) => !orderedSkills.some((s) => s.id === hid)
                                        ),
                                      })
                                    }
                                    className="text-blue-600 hover:underline cursor-pointer"
                                  >
                                    {hiddenCount} hidden · Show
                                  </button>
                                ) : (
                                  <span />
                                )}
                                {hasCustomOrder && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const nextOrder = { ...(cfg.skillOrder || {}) };
                                      delete nextOrder[id];
                                      updateSectionConfig(section.id, {
                                        skillOrder: nextOrder,
                                        hiddenSkillIds: hiddenSkillIds.filter(
                                          (hid) => !orderedSkills.some((s) => s.id === hid)
                                        ),
                                      });
                                    }}
                                    className="text-slate-500 hover:text-slate-900 underline underline-offset-2 cursor-pointer"
                                  >
                                    Reset to Library order
                                  </button>
                                )}
                              </div>
                            )}
                            {addingSkillToGroup?.groupId === id && (
                              <div className="mt-2 flex items-center gap-1.5">
                                <input
                                  type="text"
                                  autoFocus
                                  value={addingSkillToGroup.value}
                                  onChange={(e) =>
                                    setAddingSkillToGroup({ ...addingSkillToGroup, value: e.target.value })
                                  }
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault();
                                      const val = addingSkillToGroup.value.trim();
                                      if (!val) return;
                                      const newSkill = { _id: `ls_${Date.now()}`, name: val };
                                      if (id.startsWith('local_sg_')) {
                                        updateSectionConfig(section.id, {
                                          localItems: (cfg.localItems || []).map((item) =>
                                            item._id === id
                                              ? { ...item, skillIds: [...(item.skillIds || []), newSkill] }
                                              : item
                                          ),
                                        });
                                      } else {
                                        const prevExtra = cfg.extraSkillsByGroup?.[id] || [];
                                        updateSectionConfig(section.id, {
                                          extraSkillsByGroup: {
                                            ...(cfg.extraSkillsByGroup || {}),
                                            [id]: [...prevExtra, newSkill],
                                          },
                                        });
                                      }
                                      setAddingSkillToGroup(null);
                                    } else if (e.key === 'Escape') {
                                      e.preventDefault();
                                      setAddingSkillToGroup(null);
                                    }
                                  }}
                                  placeholder="Add skill..."
                                  className="flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                                />
                                <Button
                                  size="sm"
                                  onClick={() => {
                                    const val = addingSkillToGroup.value.trim();
                                    if (!val) return;
                                    const newSkill = { _id: `ls_${Date.now()}`, name: val };
                                    if (id.startsWith('local_sg_')) {
                                      updateSectionConfig(section.id, {
                                        localItems: (cfg.localItems || []).map((item) =>
                                          item._id === id
                                            ? { ...item, skillIds: [...(item.skillIds || []), newSkill] }
                                            : item
                                        ),
                                      });
                                    } else {
                                      const prevExtra = cfg.extraSkillsByGroup?.[id] || [];
                                      updateSectionConfig(section.id, {
                                        extraSkillsByGroup: {
                                          ...(cfg.extraSkillsByGroup || {}),
                                          [id]: [...prevExtra, newSkill],
                                        },
                                      });
                                    }
                                    setAddingSkillToGroup(null);
                                  }}
                                >
                                  Add
                                </Button>
                                <Button
                                  size="sm"
                                  variant="secondary"
                                  onClick={() => setAddingSkillToGroup(null)}
                                >
                                  Cancel
                                </Button>
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    );
                  }}
                />
              </div>
            )}

            <button
              type="button"
              onClick={() => setNewSkillGroupOpen(true)}
              className="w-full flex items-center justify-center gap-1.5 rounded-lg border border-dashed border-slate-300 bg-slate-50/70 px-3 py-2 text-xs font-medium text-slate-700 hover:border-slate-400 hover:bg-slate-100 cursor-pointer transition-colors"
            >
              <Plus className="h-3.5 w-3.5" />
              New skill group for this resume
            </button>
            <SkillGroupDialogForm
              open={newSkillGroupOpen}
              onClose={() => setNewSkillGroupOpen(false)}
              onSubmit={({ name, skills }) => {
                const id = `local_sg_${Date.now()}`;
                const newItem = {
                  _id: id,
                  name,
                  skillIds: skills.map((s, idx) => ({
                    _id: `ls_${Date.now()}_${idx}`,
                    name: s,
                  })),
                };
                updateSectionConfig(section.id, {
                  localItems: [...(cfg.localItems || []), newItem],
                  skillGroupIds: [...selectedIds, id],
                });
                setNewSkillGroupOpen(false);
              }}
            />

            {renderItemDrawer()}

            <div className="space-y-2">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Available Skill Groups
              </div>
              {available.length === 0 ? (
                <p className="text-xs text-slate-400">All groups added.</p>
              ) : (
                <div className="space-y-1.5">
                  {available.map((g) => (
                    <div
                      key={g._id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-slate-800 truncate">
                          {g.name}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {g.skillIds?.length || 0} skills
                        </div>
                      </div>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() =>
                          updateSectionConfig(section.id, {
                            skillGroupIds: [...selectedIds, g._id],
                          })
                        }
                      >
                        <Plus className="h-3 w-3" />
                        Add
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    );
  }

  const toggleDetails = (itemId) => {
    const current = cfg.hiddenDetailsIds || [];
    const next = current.includes(itemId)
      ? current.filter((x) => x !== itemId)
      : [...current, itemId];
    updateSectionConfig(section.id, { hiddenDetailsIds: next });
  };

  const getIdsKeyForSection = (type) => {
    if (type === 'projects') return 'projectIds';
    if (type === 'experience') return 'experienceIds';
    if (type === 'education') return 'educationIds';
    if (type === 'skills') return 'skillGroupIds';
    if (type === 'collection') return 'itemIds';
    return null;
  };

  const collectionObj =
    effectiveType === 'collection'
      ? (libraries?.collections || []).find(
          (c) => String(c._id) === String(section.collectionId)
        )
      : null;
  const collectionItemType = collectionObj?.itemType || 'entries';

  const openCreateDrawer = (targetType = effectiveType, defaultSave = true, titleLabel = 'item') => {
    setItemDrawer({
      open: true,
      mode: 'create',
      sectionType: targetType,
      collectionItemType,
      title: `New ${titleLabel} for this resume`,
      initialValues: {},
      defaultSaveToLibrary: defaultSave,
    });
  };

  const openOverrideDrawer = (item, targetType = effectiveType) => {
    const id = item._id || item.id;
    const merged = cfg.overrides?.[id] ? { ...item, ...cfg.overrides[id] } : item;
    setItemDrawer({
      open: true,
      mode: 'override',
      sectionType: targetType,
      collectionItemType,
      itemId: id,
      title: 'Edit for this resume',
      subtitle: 'Changes apply only to this resume. Your Library item stays untouched.',
      initialValues: merged,
      defaultSaveToLibrary: false,
    });
  };

  const openEditLocalDrawer = (item, targetType = effectiveType) => {
    setItemDrawer({
      open: true,
      mode: 'edit',
      sectionType: targetType,
      collectionItemType,
      itemId: item.id,
      title: 'Edit resume-only item',
      initialValues: item,
      defaultSaveToLibrary: false,
    });
  };

  const handleResetOverride = (itemId) => {
    if (!window.confirm('Reset this item to the Library version? Your per-resume edits will be removed.')) {
      return;
    }
    const nextOverrides = { ...(cfg.overrides || {}) };
    delete nextOverrides[itemId];
    updateSectionConfig(section.id, { overrides: nextOverrides });
    toast.success('Reset to Library version');
  };

  const handleSaveLocalToLibrary = async (localItem, targetType = effectiveType) => {
    try {
      const { id: localId, _resolvedId, ...payload } = localItem;
      const created = await createLibraryItemForSection(
        { ...section, type: targetType },
        payload
      );
      await queryClient.invalidateQueries({ queryKey: ['library'] });
      await queryClient.invalidateQueries({ queryKey: ['resume'] });

      const nextLocalItems = (cfg.localItems || []).filter((it) => it.id !== localId);
      const idsKey = getIdsKeyForSection(targetType);
      if (targetType === 'summary') {
        updateSectionConfig(section.id, {
          summaryId: created._id,
          localItems: nextLocalItems,
        });
      } else if (idsKey) {
        const currentIds = cfg[idsKey] || [];
        updateSectionConfig(section.id, {
          [idsKey]: currentIds.map((x) => (x === localId ? created._id : x)),
          localItems: nextLocalItems,
        });
      }
      toast.success('Saved to Library');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to save to Library');
    }
  };

  async function handleDrawerSubmit(data, { saveToLibrary }) {
    if (!itemDrawer) return;
    setIsSavingDrawer(true);
    try {
      const targetType = itemDrawer.sectionType;
      const idsKey = getIdsKeyForSection(targetType);

      if (itemDrawer.mode === 'override') {
        const nextOverrides = { ...(cfg.overrides || {}) };
        if (Object.keys(data).length === 0) {
          delete nextOverrides[itemDrawer.itemId];
        } else {
          nextOverrides[itemDrawer.itemId] = {
            ...(nextOverrides[itemDrawer.itemId] || {}),
            ...data,
          };
        }
        updateSectionConfig(section.id, { overrides: nextOverrides });
        toast.success('Updated for this resume');
      } else if (itemDrawer.mode === 'edit') {
        const nextLocalItems = (cfg.localItems || []).map((it) =>
          it.id === itemDrawer.itemId ? { ...it, ...data } : it
        );
        updateSectionConfig(section.id, { localItems: nextLocalItems });
        toast.success('Updated item');
      } else if (itemDrawer.mode === 'create') {
        if (saveToLibrary) {
          const created = await createLibraryItemForSection(
            { ...section, type: targetType },
            data
          );
          await queryClient.invalidateQueries({ queryKey: ['library'] });
          await queryClient.invalidateQueries({ queryKey: ['resume'] });
          if (targetType === 'summary') {
            updateSectionConfig(section.id, { summaryId: created._id });
          } else if (idsKey) {
            updateSectionConfig(section.id, {
              [idsKey]: [...(cfg[idsKey] || []), created._id],
            });
          }
          toast.success('Added and saved to Library');
        } else {
          const localId = generateLocalId();
          const newLocal = { id: localId, ...data };
          const nextLocalItems = [...(cfg.localItems || []), newLocal];
          if (targetType === 'summary') {
            updateSectionConfig(section.id, {
              summaryId: localId,
              localItems: nextLocalItems,
            });
          } else if (idsKey) {
            updateSectionConfig(section.id, {
              [idsKey]: [...(cfg[idsKey] || []), localId],
              localItems: nextLocalItems,
            });
          }
          toast.success('Added to this resume');
        }
      }
      setItemDrawer(null);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to save item');
    } finally {
      setIsSavingDrawer(false);
    }
  };

  function renderItemDrawer() {
    return (
    <ItemFormDrawer
      open={Boolean(itemDrawer?.open)}
      title={itemDrawer?.title || ''}
      subtitle={itemDrawer?.subtitle}
      mode={itemDrawer?.mode || 'create'}
      sectionType={itemDrawer?.sectionType || effectiveType}
      collectionItemType={itemDrawer?.collectionItemType || (effectiveType === 'collections' ? collectionItemType : 'entries')}
      initialValues={itemDrawer?.initialValues || {}}
      showSaveToLibrary={itemDrawer?.mode === 'create'}
      defaultSaveToLibrary={itemDrawer?.defaultSaveToLibrary ?? true}
      isLibraryItem={itemDrawer?.mode === 'edit' && !isLocalItemId(itemDrawer?.itemId)}
      isSubmitting={isSavingDrawer}
      onSubmit={handleDrawerSubmit}
      onClose={() => setItemDrawer(null)}
    />
    );
  }

  if (effectiveType === 'projects') {
    const libItems = libraries?.projects || [];
    const selectedIds = cfg.projectIds || [];
    const localItems = cfg.localItems || [];
    const overrides = cfg.overrides || {};

    const libMap = new Map(libItems.map((i) => [i._id, i]));
    const localMap = new Map(localItems.map((i) => [i._id, i]));

    const selectedItems = selectedIds
      .map((id) => {
        const local = localMap.get(id);
        if (local) return { item: local, isLocal: true };
        const lib = libMap.get(id);
        if (!lib) return null;
        const ov = overrides[id];
        return { item: ov ? { ...lib, ...ov } : lib, isLocal: false };
      })
      .filter(Boolean);

    const unselectedLibItems = libItems.filter((i) => !selectedIds.includes(i._id));

    const formatProjMeta = (p) => {
      const bullets = Array.isArray(p.bullets) ? p.bullets.filter((b) => b?.trim()) : [];
      const bulletLabel = `${bullets.length} ${bullets.length === 1 ? 'bullet' : 'bullets'}`;
      const tech = Array.isArray(p.techStack) ? p.techStack.filter(Boolean).slice(0, 3).join(', ') : '';
      return tech ? `${tech} · ${bulletLabel}` : bulletLabel;
    };

    const removeProject = (id) => {
      const prevIds = [...selectedIds];
      updateSectionConfig(section.id, { projectIds: selectedIds.filter((x) => x !== id) });
      toast(
        (t) => (
          <div className="flex items-center gap-3 text-sm">
            <span>Removed from this resume</span>
            <button
              type="button"
              onClick={() => {
                updateSectionConfig(section.id, { projectIds: prevIds });
                toast.dismiss(t.id);
              }}
              className="font-semibold text-blue-600 hover:underline cursor-pointer"
            >
              Undo
            </button>
          </div>
        ),
        { position: 'bottom-center' }
      );
    };

    return (
      <div className="space-y-4">
        <div className="space-y-2">
          <div className="text-[11px] font-medium text-slate-500">
            In this resume · {selectedItems.length}
          </div>
          {selectedItems.length > 0 && (
            <SortableList
              items={selectedItems.map((x) => x.item)}
              getId={(item) => item._id}
              onReorder={(next) =>
                updateSectionConfig(section.id, { projectIds: next.map((item) => item._id) })
              }
              renderItem={(item, { dragHandleProps }) => {
                const isLocal = localMap.has(item._id);
                return (
                  <div className="mb-2 last:mb-0">
                    <AddedItemCard
                      dragHandleProps={dragHandleProps}
                      icon={FolderGit2}
                      iconBg="bg-orange-50"
                      iconColor="text-orange-600"
                      title={item.title || 'Untitled project'}
                      subtitle={item.subtitle || ''}
                      meta={formatProjMeta(item)}
                      editLabel={`Edit ${item.title || 'project'}`}
                      removeLabel={`Remove ${item.title || 'project'} from this resume`}
                      onEdit={() =>
                        isLocal
                          ? openEditLocalDrawer(item, 'projects')
                          : openOverrideDrawer(item, 'projects')
                      }
                      onRemove={() => removeProject(item._id)}
                    />
                  </div>
                );
              }}
            />
          )}
        </div>

        <button
          type="button"
          onClick={() => openCreateDrawer('projects', true, 'project')}
          className="w-full flex items-center justify-center gap-1.5 rounded-lg border border-dashed border-slate-300 bg-slate-50/70 px-3 py-2 text-xs font-medium text-slate-700 hover:border-indigo-400 hover:bg-indigo-50/50 hover:text-indigo-700 cursor-pointer transition-colors"
        >
          <Plus className="h-3.5 w-3.5" />
          New project
        </button>

        <div className="space-y-2">
          <div className="text-[11px] font-medium text-slate-500">
            Your library · {unselectedLibItems.length} not added
          </div>
          {libItems.length === 0 ? (
            <p className="text-xs text-slate-400">Your library has no projects yet.</p>
          ) : unselectedLibItems.length === 0 ? (
            <p className="text-xs text-slate-400">All library items are added.</p>
          ) : (
            <div className="space-y-2">
              {unselectedLibItems.map((item) => {
                const firstBullet = (item.bullets || []).find((b) => b?.trim()) || '';
                return (
                  <LibraryItemCard
                    key={item._id}
                    icon={FolderGit2}
                    iconBg="bg-orange-50"
                    iconColor="text-orange-600"
                    title={item.title || 'Untitled project'}
                    subtitle={item.subtitle || ''}
                    meta={formatProjMeta(item)}
                    previewText={firstBullet}
                    addLabel="Add to resume"
                    onAdd={() =>
                      updateSectionConfig(section.id, {
                        projectIds: [...selectedIds, item._id],
                      })
                    }
                  />
                );
              })}
            </div>
          )}
        </div>

        {renderItemDrawer()}
      </div>
    );
  }

  if (effectiveType === 'experience') {
    const libItems = libraries?.experience || [];
    const selectedIds = cfg.experienceIds || [];
    const localItems = cfg.localItems || [];
    const overrides = cfg.overrides || {};

    const libMap = new Map(libItems.map((i) => [i._id, i]));
    const localMap = new Map(localItems.map((i) => [i._id, i]));

    const selectedItems = selectedIds
      .map((id) => {
        const local = localMap.get(id);
        if (local) return { item: local, isLocal: true };
        const lib = libMap.get(id);
        if (!lib) return null;
        const ov = overrides[id];
        return { item: ov ? { ...lib, ...ov } : lib, isLocal: false };
      })
      .filter(Boolean);

    const unselectedLibItems = libItems.filter((i) => !selectedIds.includes(i._id));

    const formatExpDates = (e) => {
      const start = (e.startDate || '').trim();
      const end = e.isCurrent ? 'Present' : (e.endDate || '').trim();
      if (start && end) return `${start} – ${end}`;
      return start || end || '';
    };

    const formatExpMeta = (e) => {
      const dates = formatExpDates(e);
      const bullets = Array.isArray(e.bullets) ? e.bullets.filter((b) => b?.trim()) : [];
      const bulletLabel = `${bullets.length} ${bullets.length === 1 ? 'bullet' : 'bullets'}`;
      return dates ? `${dates} · ${bulletLabel}` : bulletLabel;
    };

    const formatExpSubtitle = (e) => {
      const company = (e.company || '').trim();
      const location = (e.location || '').trim();
      if (company && location) return `${company} · ${location}`;
      return company || location || '';
    };

    const removeExperience = (id) => {
      const prevIds = [...selectedIds];
      const nextIds = selectedIds.filter((x) => x !== id);
      updateSectionConfig(section.id, { experienceIds: nextIds });
      toast(
        (t) => (
          <div className="flex items-center gap-3 text-sm">
            <span>Removed from this resume</span>
            <button
              type="button"
              onClick={() => {
                updateSectionConfig(section.id, { experienceIds: prevIds });
                toast.dismiss(t.id);
              }}
              className="font-semibold text-blue-600 hover:underline cursor-pointer"
            >
              Undo
            </button>
          </div>
        ),
        { position: 'bottom-center' }
      );
    };

    return (
      <div className="space-y-4">
        {/* A. In this resume */}
        <div className="space-y-2">
          <div className="text-[11px] font-medium text-slate-500">
            In this resume · {selectedItems.length}
          </div>
          {selectedItems.length > 0 && (
            <SortableList
              items={selectedItems.map((x) => x.item)}
              getId={(item) => item._id}
              onReorder={(next) =>
                updateSectionConfig(section.id, {
                  experienceIds: next.map((item) => item._id),
                })
              }
              renderItem={(item, { dragHandleProps }) => {
                const isLocal = localMap.has(item._id);
                return (
                  <div className="mb-2 last:mb-0">
                    <AddedItemCard
                      dragHandleProps={dragHandleProps}
                      icon={Briefcase}
                      iconBg="bg-pink-50"
                      iconColor="text-pink-600"
                      title={item.role || 'Untitled role'}
                      subtitle={formatExpSubtitle(item)}
                      meta={formatExpMeta(item)}
                      editLabel={`Edit ${item.role || 'experience'}`}
                      removeLabel={`Remove ${item.role || 'experience'} from this resume`}
                      onEdit={() =>
                        isLocal
                          ? openEditLocalDrawer(item, 'experience')
                          : openOverrideDrawer(item, 'experience')
                      }
                      onRemove={() => removeExperience(item._id)}
                    />
                  </div>
                );
              }}
            />
          )}
        </div>

        {/* B. + New experience */}
        <button
          type="button"
          onClick={() => openCreateDrawer('experience', true, 'experience')}
          className="w-full flex items-center justify-center gap-1.5 rounded-lg border border-dashed border-slate-300 bg-slate-50/70 px-3 py-2 text-xs font-medium text-slate-700 hover:border-indigo-400 hover:bg-indigo-50/50 hover:text-indigo-700 cursor-pointer transition-colors"
        >
          <Plus className="h-3.5 w-3.5" />
          New experience
        </button>

        {/* C. Your library */}
        <div className="space-y-2">
          <div className="text-[11px] font-medium text-slate-500">
            Your library · {unselectedLibItems.length} not added
          </div>
          {libItems.length === 0 ? (
            <p className="text-xs text-slate-400">Your library has no experience yet.</p>
          ) : unselectedLibItems.length === 0 ? (
            <p className="text-xs text-slate-400">All library items are added.</p>
          ) : (
            <div className="space-y-2">
              {unselectedLibItems.map((item) => {
                const firstBullet = (item.bullets || []).find((b) => b?.trim()) || '';
                return (
                  <LibraryItemCard
                    key={item._id}
                    icon={Briefcase}
                    iconBg="bg-pink-50"
                    iconColor="text-pink-600"
                    title={item.role || 'Untitled role'}
                    subtitle={formatExpSubtitle(item)}
                    meta={formatExpDates(item)}
                    previewText={firstBullet}
                    addLabel="Add to resume"
                    onAdd={() =>
                      updateSectionConfig(section.id, {
                        experienceIds: [...selectedIds, item._id],
                      })
                    }
                  />
                );
              })}
            </div>
          )}
        </div>

        {renderItemDrawer()}
      </div>
    );
  }

  if (effectiveType === 'education') {
    const libItems = libraries?.education || [];
    const selectedIds = cfg.educationIds || [];
    const localItems = cfg.localItems || [];
    const overrides = cfg.overrides || {};

    const libMap = new Map(libItems.map((i) => [i._id, i]));
    const localMap = new Map(localItems.map((i) => [i._id, i]));

    const selectedItems = selectedIds
      .map((id) => {
        const local = localMap.get(id);
        if (local) return { item: local, isLocal: true };
        const lib = libMap.get(id);
        if (!lib) return null;
        const ov = overrides[id];
        return { item: ov ? { ...lib, ...ov } : lib, isLocal: false };
      })
      .filter(Boolean);

    const unselectedLibItems = libItems.filter((i) => !selectedIds.includes(i._id));

    const formatEduDates = (ed) => {
      const start = (ed.startDate || '').trim();
      const end = ed.isCurrent ? 'Present' : (ed.endDate || '').trim();
      if (start && end) return `${start} – ${end}`;
      return start || end || '';
    };

    const formatEduSubtitle = (ed) => {
      const inst = (ed.institution || '').trim();
      const dates = formatEduDates(ed);
      if (inst && dates) return `${inst} · ${dates}`;
      return inst || dates || '';
    };

    const removeEducation = (id) => {
      const prevIds = [...selectedIds];
      updateSectionConfig(section.id, { educationIds: selectedIds.filter((x) => x !== id) });
      toast(
        (t) => (
          <div className="flex items-center gap-3 text-sm">
            <span>Removed from this resume</span>
            <button
              type="button"
              onClick={() => {
                updateSectionConfig(section.id, { educationIds: prevIds });
                toast.dismiss(t.id);
              }}
              className="font-semibold text-blue-600 hover:underline cursor-pointer"
            >
              Undo
            </button>
          </div>
        ),
        { position: 'bottom-center' }
      );
    };

    return (
      <div className="space-y-4">
        <div className="space-y-2">
          <div className="text-[11px] font-medium text-slate-500">
            In this resume · {selectedItems.length}
          </div>
          {selectedItems.length > 0 && (
            <SortableList
              items={selectedItems.map((x) => x.item)}
              getId={(item) => item._id}
              onReorder={(next) =>
                updateSectionConfig(section.id, { educationIds: next.map((item) => item._id) })
              }
              renderItem={(item, { dragHandleProps }) => {
                const isLocal = localMap.has(item._id);
                return (
                  <div className="mb-2 last:mb-0">
                    <AddedItemCard
                      dragHandleProps={dragHandleProps}
                      icon={GraduationCap}
                      iconBg="bg-blue-50"
                      iconColor="text-blue-600"
                      title={item.degree || 'Untitled degree'}
                      subtitle={formatEduSubtitle(item)}
                      meta={item.gpa ? `GPA: ${item.gpa}` : ''}
                      editLabel={`Edit ${item.degree || 'education'}`}
                      removeLabel={`Remove ${item.degree || 'education'} from this resume`}
                      onEdit={() =>
                        isLocal
                          ? openEditLocalDrawer(item, 'education')
                          : openOverrideDrawer(item, 'education')
                      }
                      onRemove={() => removeEducation(item._id)}
                    />
                  </div>
                );
              }}
            />
          )}
        </div>

        <button
          type="button"
          onClick={() => openCreateDrawer('education', true, 'education')}
          className="w-full flex items-center justify-center gap-1.5 rounded-lg border border-dashed border-slate-300 bg-slate-50/70 px-3 py-2 text-xs font-medium text-slate-700 hover:border-indigo-400 hover:bg-indigo-50/50 hover:text-indigo-700 cursor-pointer transition-colors"
        >
          <Plus className="h-3.5 w-3.5" />
          New education
        </button>

        <div className="space-y-2">
          <div className="text-[11px] font-medium text-slate-500">
            Your library · {unselectedLibItems.length} not added
          </div>
          {libItems.length === 0 ? (
            <p className="text-xs text-slate-400">Your library has no education yet.</p>
          ) : unselectedLibItems.length === 0 ? (
            <p className="text-xs text-slate-400">All library items are added.</p>
          ) : (
            <div className="space-y-2">
              {unselectedLibItems.map((item) => (
                <LibraryItemCard
                  key={item._id}
                  icon={GraduationCap}
                  iconBg="bg-blue-50"
                  iconColor="text-blue-600"
                  title={item.degree || 'Untitled degree'}
                  subtitle={formatEduSubtitle(item)}
                  meta={item.gpa ? `GPA: ${item.gpa}` : ''}
                  addLabel="Add to resume"
                  onAdd={() =>
                    updateSectionConfig(section.id, {
                      educationIds: [...selectedIds, item._id],
                    })
                  }
                />
              ))}
            </div>
          )}
        </div>

        {renderItemDrawer()}
      </div>
    );
  }

  if (effectiveType === 'collection') {
    const colItems = (libraries?.collectionItems || []).filter(
      (item) => String(item.collectionId) === String(section.collectionId)
    );
    return (
      <>
        <AddableSectionPanel
          title={section.title}
          itemNoun="entry"
          items={colItems}
          selectedIds={cfg.itemIds || []}
          localItems={cfg.localItems || []}
          overrides={cfg.overrides || {}}
          onChangeIds={(ids) => updateSectionConfig(section.id, { itemIds: ids })}
          getLabel={(item) => item.title || item.text || 'Untitled'}
          emptyText="No items in this collection yet."
          onOpenCreate={() => openCreateDrawer('collection', true, 'entry')}
          onOpenOverride={(item) => openOverrideDrawer(item, 'collection')}
          onOpenEditLocal={(item) => openEditLocalDrawer(item, 'collection')}
          onResetOverride={handleResetOverride}
          onSaveLocalToLibrary={(item) => handleSaveLocalToLibrary(item, 'collection')}
        />
        {renderItemDrawer()}
      </>
    );
  }

  if (effectiveType === 'custom') {
    return (
      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-slate-900">{section.title}</h3>
        <textarea
          rows={8}
          value={cfg.content || ''}
          onChange={(e) =>
            updateSectionConfig(section.id, { content: e.target.value })
          }
          placeholder="Write custom content (certifications, awards, publications, etc.)..."
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
        />
      </div>
    );
  }

  return null;
  };

  return (
    <div className="space-y-5">
      {/* Panel Header */}
      {effectiveType === 'header' ? (
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200">
          <h3 className="text-base font-bold text-slate-900">Header</h3>
          <button
            type="button"
            onClick={closeSection}
            aria-label="Close settings"
            className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <div className="space-y-1 pb-3 border-b border-slate-200">
          <div className="flex items-center justify-between gap-2">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Section name
            </label>
            <button
              type="button"
              onClick={closeSection}
              aria-label="Close settings"
              className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="relative">
            <input
              type="text"
              value={section.title ?? ''}
              onChange={(e) => renameSection(section.id, e.target.value)}
              onBlur={(e) => {
                if (!e.target.value.trim()) {
                  renameSection(section.id, displayTitle);
                }
              }}
              aria-label="Section name"
              className="w-full rounded-lg border border-slate-200 bg-white pl-2.5 pr-8 py-1.5 text-sm font-semibold text-slate-900 hover:border-slate-300 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
            />
            <Pencil className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
          </div>
        </div>
      )}

      {renderSectionContent()}
    </div>
  );
}
