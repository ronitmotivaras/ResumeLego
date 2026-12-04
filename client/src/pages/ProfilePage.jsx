import PersonalDetailsForm from '../components/PersonalDetailsForm';
import LibraryBreadcrumb from '../components/LibraryBreadcrumb';

export default function ProfilePage() {
  return (
    <div className="max-w-3xl mx-auto">
      <LibraryBreadcrumb current="Personal Details" />
      <h1 className="text-2xl font-bold text-slate-900">Personal Details</h1>
      <p className="mt-1 text-sm text-slate-600">
        Your personal details used across all resumes.
      </p>

      <div className="mt-6 bg-white rounded-xl border border-slate-200 p-6">
        <PersonalDetailsForm submitLabel="Save Personal Details" />
      </div>
    </div>
  );
}
