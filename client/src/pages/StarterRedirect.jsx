import { Navigate, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { collectionsApi } from '../api/libraryApi';
import LibraryBreadcrumb from '../components/LibraryBreadcrumb';
import Button from '../components/Button';

export default function StarterRedirect({ templateType, label, starterKey }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: collections = [], isLoading } = useQuery({
    queryKey: ['collections'],
    queryFn: collectionsApi.getAll,
  });

  const addBackMutation = useMutation({
    mutationFn: () => collectionsApi.create({ starterKey: starterKey || templateType }),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ['collections'] });
      queryClient.invalidateQueries({ queryKey: ['library-summary'] });
      queryClient.invalidateQueries({ queryKey: ['collection-starters'] });
      toast.success(`${label} added back`);
      navigate(`/library/c/${created._id}`, { replace: true });
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to add'),
  });

  if (isLoading) {
    return <div className="text-sm text-slate-500">Loading...</div>;
  }

  const match = collections.find((c) => c.templateType === templateType);
  if (match) {
    return <Navigate to={`/library/c/${match._id}`} replace />;
  }

  return (
    <div className="max-w-3xl mx-auto">
      <LibraryBreadcrumb current={label} />
      <div className="bg-white rounded-xl border border-slate-200 p-8 text-center space-y-3">
        <p className="text-sm font-medium text-slate-800">
          This collection was deleted
        </p>
        <Button onClick={() => addBackMutation.mutate()} disabled={addBackMutation.isPending}>
          {addBackMutation.isPending ? 'Adding...' : 'Add it back'}
        </Button>
      </div>
    </div>
  );
}
