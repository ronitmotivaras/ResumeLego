import { Link } from 'react-router-dom';
import { ArrowUp, ArrowDown, Plus, X, ExternalLink } from 'lucide-react';
import { useEditorStore } from '../../store/useEditorStore';
import { moveItem } from '../../utils/reorder';
import Button from '../../components/Button';

function AddableSectionPanel({
  title,
  items,
  selectedIds,
  onChangeIds,
  getLabel,
  hiddenDetailsIds = [],
  onToggleDetails,
  showDetailsToggle = false,
  emptyText,
}) {
  const itemMap = new Map(items.map((item) => [item._id, item]));
  const available = items.filter((item) => !selectedIds.includes(item._id));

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
          {selectedIds.map((id, idx) => {
            const item = itemMap.get(id);
            if (!item) return null;
            const isHidden = hiddenDetailsIds.includes(id);
            return (
              <div
                key={id}
                className="rounded-lg border border-slate-200 bg-white p-2.5 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-slate-800 truncate">
                    {getLabel(item)}
                  </span>
                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => onChangeIds(moveItem(selectedIds, idx, -1))}
                      className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === selectedIds.length - 1}
                      onClick={() => onChangeIds(moveItem(selectedIds, idx, 1))}
                      className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeItem(id)}
                      className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                {showDetailsToggle && (
                  <label className="flex items-center gap-1.5 text-xs text-slate-500 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={!isHidden}
                      onChange={() => onToggleDetails(id)}
                    />
                    Show bullets / description
                  </label>
                )}
              </div>
            );
          })}
        </div>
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
  const { resume, selectedSectionId, updateSectionConfig } = useEditorStore();

  if (!resume) return null;
  const section = resume.sections.find((s) => s.id === selectedSectionId);
  if (!section) {
    return (
      <div className="text-sm text-slate-500">
        Select a section on the left to configure it.
      </div>
    );
  }

  const cfg = section.config || {};

  if (section.type === 'header') {
    const fields = [
      { key: 'email', label: 'Email' },
      { key: 'phone', label: 'Phone' },
      { key: 'location', label: 'Location' },
      { key: 'linkedin', label: 'LinkedIn' },
      { key: 'github', label: 'GitHub' },
      { key: 'portfolio', label: 'Portfolio' },
    ];
    const visibleFields = cfg.visibleFields || {};

    return (
      <div className="space-y-4">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">{section.title}</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Choose which fields to show on this resume.
          </p>
          <Button
            size="sm"
            variant="secondary"
            className="mt-2"
            onClick={onOpenPersonalDetails}
          >
            Edit personal details
          </Button>
        </div>
        <div className="space-y-1.5 bg-white border border-slate-200 rounded-lg p-3">
          {fields.map(({ key, label }) => (
            <label
              key={key}
              className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer"
            >
              <input
                type="checkbox"
                checked={visibleFields[key] !== false}
                onChange={(e) =>
                  updateSectionConfig(section.id, {
                    visibleFields: { ...visibleFields, [key]: e.target.checked },
                  })
                }
              />
              {label}
            </label>
          ))}
        </div>
      </div>
    );
  }

  if (section.type === 'summary') {
    const summaries = libraries?.summaries || [];
    const selectedSummary = summaries.find((s) => s._id === cfg.summaryId);

    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900">{section.title}</h3>
          <Link
            to="/library/summary"
            className="text-xs font-medium text-slate-600 hover:text-slate-900 underline"
          >
            Manage summaries
          </Link>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-slate-700">
            Select saved summary
          </label>
          <select
            value={cfg.summaryId || ''}
            onChange={(e) =>
              updateSectionConfig(section.id, {
                summaryId: e.target.value || null,
              })
            }
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
          >
            <option value="">— No summary selected —</option>
            {summaries.map((s) => (
              <option key={s._id} value={s._id}>
                {s.label}
              </option>
            ))}
          </select>
        </div>

        {selectedSummary ? (
          <div className="rounded-lg border border-slate-200 bg-white p-3 text-xs text-slate-600">
            {selectedSummary.text}
          </div>
        ) : (
          !cfg.summaryOverride?.trim() && (
            <p className="text-xs text-slate-400">No summary selected</p>
          )
        )}

        <div className="space-y-1">
          <label className="block text-xs font-medium text-slate-700">
            Edit text for this resume only (optional)
          </label>
          <textarea
            rows={4}
            value={cfg.summaryOverride || ''}
            onChange={(e) =>
              updateSectionConfig(section.id, { summaryOverride: e.target.value })
            }
            placeholder="Leave blank to use the selected summary..."
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
          />
        </div>
      </div>
    );
  }

  if (section.type === 'skills') {
    const groups = libraries?.skillGroups || [];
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
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900">Skills</h3>
          <Link
            to="/library/skill-groups"
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
          >
            Create new group
            <ExternalLink className="h-3 w-3" />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-1.5 bg-white p-1 rounded-lg border border-slate-200">
          {['grouped', 'single'].map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() =>
                updateSectionConfig(section.id, { skillDisplayMode: mode })
              }
              className={`py-1 rounded text-xs font-medium cursor-pointer ${
                displayMode === mode
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {mode === 'grouped' ? 'Grouped' : 'Single list'}
            </button>
          ))}
        </div>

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
            {selectedIds.length > 0 && (
              <div className="space-y-2">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Added Groups
                </div>
                {selectedIds.map((id, idx) => {
                  const g = groupMap.get(id);
                  if (!g) return null;
                  return (
                    <div
                      key={id}
                      className="rounded-lg border border-slate-200 bg-white p-3 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-slate-900 truncate">
                          {g.name}
                        </span>
                        <div className="flex items-center gap-0.5 shrink-0">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() =>
                              updateSectionConfig(section.id, {
                                skillGroupIds: moveItem(selectedIds, idx, -1),
                              })
                            }
                            className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === selectedIds.length - 1}
                            onClick={() =>
                              updateSectionConfig(section.id, {
                                skillGroupIds: moveItem(selectedIds, idx, 1),
                              })
                            }
                            className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateSectionConfig(section.id, {
                                skillGroupIds: selectedIds.filter((x) => x !== id),
                              })
                            }
                            className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {(g.skillIds || []).map((skill) => {
                          const hidden = hiddenSkillIds.includes(skill._id);
                          return (
                            <button
                              key={skill._id}
                              type="button"
                              onClick={() => toggleHiddenSkill(skill._id)}
                              title={hidden ? 'Click to show' : 'Click to hide'}
                              className={`px-2 py-0.5 rounded text-[11px] font-medium cursor-pointer transition-colors ${
                                hidden
                                  ? 'bg-slate-100 text-slate-400 line-through'
                                  : 'bg-slate-900/10 text-slate-800 hover:bg-slate-900/20'
                              }`}
                            >
                              {skill.name}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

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

  if (section.type === 'projects') {
    return (
      <AddableSectionPanel
        title="Projects"
        items={libraries?.projects || []}
        selectedIds={cfg.projectIds || []}
        onChangeIds={(ids) => updateSectionConfig(section.id, { projectIds: ids })}
        getLabel={(p) => p.title}
        hiddenDetailsIds={cfg.hiddenDetailsIds || []}
        onToggleDetails={toggleDetails}
        showDetailsToggle
        emptyText="No projects in your library yet."
      />
    );
  }

  if (section.type === 'experience') {
    return (
      <AddableSectionPanel
        title="Experience"
        items={libraries?.experience || []}
        selectedIds={cfg.experienceIds || []}
        onChangeIds={(ids) =>
          updateSectionConfig(section.id, { experienceIds: ids })
        }
        getLabel={(e) => `${e.role} @ ${e.company}`}
        hiddenDetailsIds={cfg.hiddenDetailsIds || []}
        onToggleDetails={toggleDetails}
        showDetailsToggle
        emptyText="No experience entries in your library yet."
      />
    );
  }

  if (section.type === 'education') {
    return (
      <AddableSectionPanel
        title="Education"
        items={libraries?.education || []}
        selectedIds={cfg.educationIds || []}
        onChangeIds={(ids) =>
          updateSectionConfig(section.id, { educationIds: ids })
        }
        getLabel={(ed) => `${ed.degree} — ${ed.institution}`}
        emptyText="No education entries in your library yet."
      />
    );
  }

  if (section.type === 'collection') {
    const colItems = (libraries?.collectionItems || []).filter(
      (item) => String(item.collectionId) === String(section.collectionId)
    );
    return (
      <AddableSectionPanel
        title={section.title}
        items={colItems}
        selectedIds={cfg.itemIds || []}
        onChangeIds={(ids) => updateSectionConfig(section.id, { itemIds: ids })}
        getLabel={(item) => item.title || item.text || 'Untitled'}
        emptyText="No items in this collection yet."
      />
    );
  }

  if (section.type === 'custom') {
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
}
