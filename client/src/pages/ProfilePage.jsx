import PersonalDetailsForm from '../components/PersonalDetailsForm';
import PageContainer from '../components/PageContainer';
import PageHeader from '../components/PageHeader';

export default function ProfilePage() {
  return (
    <PageContainer>
      <PageHeader
        backLink={{ to: '/library', label: 'Back to library' }}
        title="Personal details"
        subtitle="Used in all your resumes. You choose what to show in each resume."
      />

      <div className="max-w-[720px] bg-white rounded-xl border border-slate-200 p-6">
        <PersonalDetailsForm submitLabel="Save changes" />
      </div>
    </PageContainer>
  );
}
