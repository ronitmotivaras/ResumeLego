import { useState, useId } from 'react';
import CenteredDialog from '../../components/CenteredDialog';
import ChipInput from '../../components/ChipInput';
import FormFooter from '../../components/FormFooter';
import ConfirmDialog from '../../components/ConfirmDialog';

/**
 * Centered dialog form for creating a resume-only skill group.
 */
export default function SkillGroupDialogForm({
  open,
  onSubmit,
  onClose,
}) {
  const formId = useId();
  const [name, setName] = useState('');
  const [skills, setSkills] = useState([]);
  const [input, setInput] = useState('');
  const [error, setError] = useState('');
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  const isDirty = () => Boolean(name.trim() || skills.length > 0 || input.trim());

  const requestClose = () => {
    if (isDirty()) {
      setConfirmDiscard(true);
    } else {
      onClose?.();
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmedName = name.trim().slice(0, 60);
    if (!trimmedName) {
      setError('Enter a group name');
      return;
    }
    const pending = input.trim();
    const finalSkills = pending ? [...skills, pending] : skills;
    onSubmit?.({ name: trimmedName, skills: finalSkills });
  };

  return (
    <>
      <CenteredDialog
        open={open}
        title="New skill group"
        subtitle="Add a skill group to this resume."
        size="sm"
        onClose={requestClose}
        footer={
          <FormFooter
            showSaveToLibrary={false}
            onCancel={requestClose}
            primaryLabel="Add group"
            formId={formId}
          />
        }
      >
        <form id={formId} onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-800 mb-1">
              Group name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              maxLength={60}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError('');
              }}
              placeholder="Cloud and DevOps"
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
            />
            {error && <p className="mt-1 text-[11px] text-red-600">{error}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-800 mb-1">
              Skills
            </label>
            <ChipInput
              chips={skills}
              onChange={setSkills}
              inputValue={input}
              onInputChange={setInput}
              placeholder="Type a skill, press Enter"
              hint={`${skills.length} ${skills.length === 1 ? 'skill' : 'skills'}. You can also paste a list: Docker, AWS, Git`}
            />
          </div>
        </form>
      </CenteredDialog>

      <ConfirmDialog
        isOpen={confirmDiscard}
        onClose={() => setConfirmDiscard(false)}
        title="Discard changes?"
        message="You have unsaved text in this form. Are you sure you want to close?"
        confirmLabel="Discard"
        onConfirm={() => {
          setConfirmDiscard(false);
          onClose?.();
        }}
      />
    </>
  );
}
