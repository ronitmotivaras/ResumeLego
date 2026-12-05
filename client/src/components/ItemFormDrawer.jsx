import ItemForm from './ItemForm';
import CenteredDialog from './CenteredDialog';
import SectionItemDialogForm from '../features/resumes/SectionItemDialogForm';
import SummaryDialogForm from '../features/resumes/SummaryDialogForm';

const DIALOG_TYPES = new Set(['experience', 'projects', 'education', 'certifications']);

/**
 * Centered dialog host for all add/edit item forms.
 * Replaces the old right-side drawer.
 */
export default function ItemFormDrawer({
  open,
  title,
  subtitle,
  onClose,
  ...formProps
}) {
  if (!open) return null;

  if (DIALOG_TYPES.has(formProps.sectionType)) {
    if (formProps.sectionType === 'summary') {
    return (
      <SummaryDialogForm
        open={open}
        onClose={onClose}
        {...formProps}
      />
    );
  }

  return (
      <SectionItemDialogForm
        open={open}
        title={title}
        onClose={onClose}
        {...formProps}
      />
    );
  }

  if (formProps.sectionType === 'summary') {
    return (
      <SummaryDialogForm
        open={open}
        onClose={onClose}
        {...formProps}
      />
    );
  }

  return (
    <CenteredDialog
      open={open}
      title={title}
      subtitle={subtitle}
      size="md"
      onClose={onClose}
    >
      <ItemForm {...formProps} onCancel={onClose} />
    </CenteredDialog>
  );
}
