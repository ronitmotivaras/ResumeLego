import { Link } from 'react-router-dom';
import { Plus, X, ExternalLink } from 'lucide-react';
import { useEditorStore } from '../../store/useEditorStore';
import { useEditorUIStore } from '../../store/useEditorUIStore';
import Button from '../../components/Button';
import Switch from '../../components/Switch';
import SortableList from '../../components/SortableList';
import DragHandle from '../../components/DragHandle';
import {
  resolveSectionType,
  resolveSectionTitle,
} from '../../utils/sectionResolver';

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
          <SortableList
            items={selectedIds.map((id) => itemMap.get(id)).filter(Boolean)}
            getId={(item) => item._id}
            onReorder={(reordered) => onChangeIds(reordered.map((item) => item._id))}
            itemLabel="item"
            className="space-y-2"
            renderItem={(item, { dragHandleProps }) => {
              const id = item._id;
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
                  {showDetailsToggle && (
                    <label className="flex items-center gap-1.5 text-xs text-slate-500 cursor-pointer pl-6">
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
            }}
          />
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
  const {
    resume,
    selectedSectionId,
    updateSectionConfig,
    renameSection,
  } = useEditorStore();
  const { openSectionId, closeSection } = useEditorUIStore();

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

    const findLinkValue = (key, label) => {
      if (profile[key]?.trim()) return profile[key].trim();
      const custom = (profile.customFields || []).find(
        (cf) => cf.label?.trim().toLowerCase() === label.toLowerCase() && cf.value?.trim()
      );
      return custom ? custom.value.trim() : '';
    };

    const contactFields = [
      { key: 'email', label: 'Email', value: profile.email?.trim() || '', defaultOn: true },
      { key: 'phone', label: 'Phone', value: profile.phone?.trim() || '', defaultOn: true },
      { key: 'location', label: 'Location', value: profile.location?.trim() || '', defaultOn: true },
    ];

    const linkFields = [
      { key: 'linkedin', label: 'LinkedIn', value: findLinkValue('linkedin', 'LinkedIn'), defaultOn: true },
      { key: 'github', label: 'GitHub', value: findLinkValue('github', 'GitHub'), defaultOn: true },
      { key: 'portfolio', label: 'Portfolio', value: findLinkValue('portfolio', 'Portfolio'), defaultOn: false },
      { key: 'leetcode', label: 'LeetCode', value: findLinkValue('leetcode', 'LeetCode'), defaultOn: false },
      { key: 'hackerrank', label: 'HackerRank', value: findLinkValue('hackerrank', 'HackerRank'), defaultOn: false },
    ];

    const isFieldOn = (f) => {
      if (!f.value) return false;
      if (visibleFields[f.key] !== undefined) return visibleFields[f.key];
      return f.defaultOn;
    };

    const allStandard = [...contactFields, ...linkFields];
    const shownCount = allStandard.filter(isFieldOn).length;

    const renderFieldRow = (f) => {
      const hasValue = Boolean(f.value);
      const checked = isFieldOn(f);
      return (
        <div key={f.key} className="flex items-center gap-2.5 py-1.5">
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
          <div className="flex-1 min-w-0">
            <div className="text-xs font-medium text-slate-800 leading-tight">{f.label}</div>
            {hasValue ? (
              <div className="text-[11px] text-slate-500 truncate leading-tight mt-0.5">
                {f.value}
              </div>
            ) : (
              <div className="flex items-center gap-1.5 text-[11px] text-slate-400 leading-tight mt-0.5">
                <span>Not filled yet</span>
                <button
                  type="button"
                  onClick={onOpenPersonalDetails}
                  className="text-slate-600 hover:text-slate-900 underline underline-offset-2 cursor-pointer"
                >
                  Add
                </button>
              </div>
            )}
          </div>
        </div>
      );
    };

    return (
      <div className="space-y-4">
        <div className="flex items-center justify-end">
          <button
            type="button"
            onClick={onOpenPersonalDetails}
            className="text-xs font-medium text-slate-600 hover:text-slate-900 underline underline-offset-2 cursor-pointer"
          >
            Edit personal details
          </button>
        </div>

        {/* Name & Headline switches */}
        <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-800">Show name</span>
            <Switch
              size="sm"
              checked={cfg.showName !== false}
              ariaLabel="Show name"
              onChange={(showName) => updateSectionConfig(section.id, { showName })}
            />
          </div>
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-xs font-medium text-slate-800">Show headline</div>
              {profile.headline?.trim() && (
                <div className="text-[11px] text-slate-500 truncate">
                  {profile.headline.trim()}
                </div>
              )}
            </div>
            <Switch
              size="sm"
              checked={cfg.showHeadline !== false}
              ariaLabel="Show headline"
              onChange={(showHeadline) => updateSectionConfig(section.id, { showHeadline })}
            />
          </div>
        </div>

        {/* Contact & Links */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-slate-500">Fields</span>
            <span className="text-[11px] text-slate-400 tabular-nums">
              {shownCount} of {allStandard.length} shown
            </span>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-3">
            <div>
              <div className="text-[11px] font-medium text-slate-400 mb-1">Contact</div>
              <div className="divide-y divide-slate-100">
                {contactFields.map(renderFieldRow)}
              </div>
            </div>

            <div className="border-t border-slate-100 pt-2.5">
              <div className="text-[11px] font-medium text-slate-400 mb-1">Links</div>
              <div className="divide-y divide-slate-100">
                {linkFields.map(renderFieldRow)}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (effectiveType === 'summary') {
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

  if (effectiveType === 'skills') {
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

  if (effectiveType === 'projects') {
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

  if (effectiveType === 'experience') {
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

  if (effectiveType === 'education') {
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

  if (effectiveType === 'collection') {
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
          <input
            type="text"
            value={section.title ?? ''}
            onChange={(e) => renameSection(section.id, e.target.value)}
            onBlur={(e) => {
              if (!e.target.value.trim()) {
                renameSection(section.id, displayTitle);
              }
            }}
            placeholder={displayTitle}
            className="w-full text-base font-bold text-slate-900 bg-transparent border border-transparent hover:border-slate-300 focus:border-slate-900 focus:bg-white rounded-md px-2 py-1 -mx-2 focus:outline-none transition-colors"
          />
        </div>
      )}

      {renderSectionContent()}
    </div>
  );
}
